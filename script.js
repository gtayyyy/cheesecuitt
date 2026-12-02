document.addEventListener("DOMContentLoaded", () => {
    // Pastikan elemen reveal langsung terlihat jika IntersectionObserver lambat
    const revealElements = document.querySelectorAll(".reveal");
    const showAllReveals = () => {
        revealElements.forEach(el => el.classList.add("visible"));
    };

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry, idx) => {
                if (entry.isIntersecting) {
                    entry.target.style.transitionDelay = `${(idx % 4) * 65}ms`;
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.06 });

        revealElements.forEach(el => observer.observe(el));
        // Fallback safety timer agar tidak pernah blank
        setTimeout(showAllReveals, 900);
    } else {
        showAllReveals();
    }

    // 1. iOS Welcome Pop-Up Modal
    const welcomeModal = document.getElementById("welcomeModal");
    const closeWelcomeBtn = document.getElementById("closeWelcomeBtn");
    const exploreVarianBtn = document.getElementById("exploreVarianBtn");

    function openWelcomeModal() {
        if (!welcomeModal) return;
        requestAnimationFrame(() => {
            welcomeModal.classList.add("is-open");
        });
    }

    function closeWelcomeModal() {
        if (!welcomeModal) return;
        welcomeModal.classList.remove("is-open");
    }

    // Tampilkan pop-up selamat datang setelah halaman siap
    setTimeout(openWelcomeModal, 320);

    if (closeWelcomeBtn) {
        closeWelcomeBtn.addEventListener("click", closeWelcomeModal);
    }
    if (exploreVarianBtn) {
        exploreVarianBtn.addEventListener("click", closeWelcomeModal);
    }
    if (welcomeModal) {
        welcomeModal.addEventListener("click", (e) => {
            if (e.target === welcomeModal) {
                closeWelcomeModal();
            }
        });
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && welcomeModal && welcomeModal.classList.contains("is-open")) {
            closeWelcomeModal();
        }
    });

    // 2. State Pemesanan Multi-Varian
    const quantities = {
        original: 1,
        choco: 0,
        strawberry: 0,
        matcha: 0
    };
    let previewVariantId = "original";

    // Elemen DOM
    const variantItems = document.querySelectorAll(".variant-qty-item");
    const selectVariantCards = document.querySelectorAll(".btn-select-variant");
    const pkgBtns = document.querySelectorAll(".btn-pkg");
    const resetOrderBtn = document.getElementById("resetOrderBtn");
    const summaryBreakdownEl = document.getElementById("summaryBreakdown");
    const totalCupsDisplayEl = document.getElementById("totalCupsDisplay");
    const totalPriceEl = document.getElementById("totalPrice");
    const savingsBadgeEl = document.getElementById("savingsBadge");
    const waOrderBtn = document.getElementById("waOrderBtn");
    const heroProductImg = document.getElementById("heroProductImg");
    const activeVariantBadge = document.getElementById("activeVariantBadge");
    const navCartBadge = document.getElementById("navCartBadge");
    const floatingDock = document.getElementById("floatingDock");
    const dockCups = document.getElementById("dockCups");
    const dockPrice = document.getElementById("dockPrice");

    // Metadata tiap varian dari DOM
    const variantMeta = {};
    variantItems.forEach(item => {
        const id = item.dataset.id;
        variantMeta[id] = {
            id,
            name: item.dataset.name,
            color: item.dataset.color,
            bg: item.dataset.bg,
            img: item.dataset.img,
            el: item
        };
        item.style.setProperty("--var-accent", item.dataset.color);
    });

    // Format Rupiah
    function formatRupiah(angka) {
        return "Rp" + angka.toLocaleString("id-ID");
    }

    // Kalkulasi Harga Paket Otomatis (Bebas Campur Varian: Paket 5 & Paket 3 Cup)
    function calculatePrice(totalQty) {
        if (totalQty <= 0) return { total: 0, savings: 0 };
        let remaining = totalQty;
        let total = 0;

        const pack5 = Math.floor(remaining / 5);
        total += pack5 * 55000;
        remaining %= 5;

        const pack3 = Math.floor(remaining / 3);
        total += pack3 * 34000;
        remaining %= 3;

        total += remaining * 12000;

        const normalPrice = totalQty * 12000;
        const savings = normalPrice - total;

        return { total, savings };
    }

    // Ganti Preview Gambar & Tema Warna Hero
    function setPreviewVariant(id) {
        const meta = variantMeta[id];
        if (!meta) return;
        previewVariantId = id;

        variantItems.forEach(el => {
            el.classList.toggle("is-selected", el.dataset.id === id);
        });

        document.documentElement.style.setProperty("--active-accent", meta.color);
        document.documentElement.style.setProperty("--active-soft", meta.bg);

        if (heroProductImg && !heroProductImg.src.endsWith(meta.img)) {
            heroProductImg.style.opacity = "0.3";
            setTimeout(() => {
                heroProductImg.src = meta.img;
                heroProductImg.style.opacity = "1";
            }, 160);
        }

        if (activeVariantBadge) {
            activeVariantBadge.textContent = `Varian: ${meta.name}`;
        }
    }

    // Perbarui Tampilan Rincian, Harga & Link WhatsApp
    function updateOrderUI(animateBadge = false) {
        let totalQty = 0;
        const selectedLines = [];
        const chipHTML = [];

        Object.keys(quantities).forEach(id => {
            const qty = quantities[id] || 0;
            const meta = variantMeta[id];
            const valEl = document.getElementById(`qty-${id}`);
            if (valEl) valEl.textContent = qty;
            if (meta && meta.el) {
                meta.el.classList.toggle("has-qty", qty > 0);
            }

            if (qty > 0 && meta) {
                totalQty += qty;
                selectedLines.push(`  - ${meta.name}: *${qty} cup*`);
                chipHTML.push(`<span class="summary-chip"><span class="variant-dot" style="background:${meta.color}"></span>${qty}× ${meta.name}</span>`);
            }
        });

        if (totalCupsDisplayEl) totalCupsDisplayEl.textContent = `${totalQty} cup`;
        if (dockCups) dockCups.textContent = `${totalQty} cup`;

        if (navCartBadge) {
            navCartBadge.textContent = totalQty;
            if (animateBadge) {
                navCartBadge.classList.add("pop");
                setTimeout(() => navCartBadge.classList.remove("pop"), 260);
            }
        }

        if (summaryBreakdownEl) {
            if (chipHTML.length > 0) {
                summaryBreakdownEl.innerHTML = chipHTML.join("");
            } else {
                summaryBreakdownEl.innerHTML = `<span class="summary-empty">Belum ada varian dipilih. Tekan tombol + untuk menambah cup.</span>`;
            }
        }

        const { total, savings } = calculatePrice(totalQty);
        const formattedTotal = formatRupiah(total);
        if (totalPriceEl) totalPriceEl.textContent = formattedTotal;
        if (dockPrice) dockPrice.textContent = formattedTotal;

        if (!savingsBadgeEl || !waOrderBtn) return;

        if (totalQty === 0) {
            savingsBadgeEl.textContent = "Pilih minimal 1 cup";
            savingsBadgeEl.style.background = "rgba(254, 226, 226, 0.9)";
            savingsBadgeEl.style.color = "#B91C1C";
            waOrderBtn.classList.add("disabled");
            waOrderBtn.removeAttribute("href");
            return;
        }

        waOrderBtn.classList.remove("disabled");

        if (savings > 0) {
            savingsBadgeEl.textContent = `🎉 Hemat ${formatRupiah(savings)} (Harga Paket Campur)`;
            savingsBadgeEl.style.background = "rgba(220, 252, 231, 0.9)";
            savingsBadgeEl.style.color = "#15803D";
        } else {
            savingsBadgeEl.textContent = "Harga satuan Rp12.000/cup";
            savingsBadgeEl.style.background = "rgba(254, 243, 199, 0.9)";
            savingsBadgeEl.style.color = "#B45309";
        }

        // Susun Pesan WhatsApp Otomatis dengan Rincian Tiap Varian
        const message = [
            "Halo admin Cheesecuit! Saya mau pre-order:",
            "• Rincian Varian:",
            ...selectedLines,
            `• Total Jumlah: *${totalQty} cup*`,
            `• Total Harga: *${formattedTotal}*`,
            "",
            "Mohon konfirmasi jadwal dan pembayarannya ya. Terima kasih!"
        ].join("\n");

        waOrderBtn.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
    }

    // Event Listener Tombol + dan - per Varian
    document.querySelectorAll(".btn-var-plus").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const id = btn.dataset.id;
            quantities[id] = (quantities[id] || 0) + 1;
            setPreviewVariant(id);
            updateOrderUI(true);
        });
    });

    document.querySelectorAll(".btn-var-minus").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const id = btn.dataset.id;
            if ((quantities[id] || 0) > 0) {
                quantities[id]--;
                if (quantities[id] > 0) {
                    setPreviewVariant(id);
                }
                updateOrderUI(true);
            }
        });
    });

    // Klik nama varian untuk melihat preview foto produknya
    document.querySelectorAll(".variant-qty-info").forEach(infoEl => {
        infoEl.addEventListener("click", () => {
            const parent = infoEl.closest(".variant-qty-item");
            if (parent) setPreviewVariant(parent.dataset.id);
        });
    });

    // Tombol Reset
    if (resetOrderBtn) {
        resetOrderBtn.addEventListener("click", () => {
            Object.keys(quantities).forEach(k => quantities[k] = 0);
            quantities.original = 1;
            setPreviewVariant("original");
            updateOrderUI(true);
        });
    }

    // Event Listener Tombol "+ Tambah rasa ini" di Kartu Varian
    selectVariantCards.forEach(cardBtn => {
        cardBtn.addEventListener("click", () => {
            const targetId = cardBtn.dataset.selectId;
            if (variantMeta[targetId]) {
                quantities[targetId] = (quantities[targetId] || 0) + 1;
                setPreviewVariant(targetId);
                updateOrderUI(true);
                const pesanEl = document.getElementById("pesan");
                if (pesanEl) pesanEl.scrollIntoView({ behavior: "smooth" });
            }
        });
    });

    // Event Listener Tombol Pilih Paket
    pkgBtns.forEach(pkgBtn => {
        pkgBtn.addEventListener("click", () => {
            const targetQty = parseInt(pkgBtn.dataset.qty, 10) || 1;
            const currentTotal = Object.values(quantities).reduce((a, b) => a + b, 0);
            if (currentTotal < targetQty) {
                quantities[previewVariantId] = (quantities[previewVariantId] || 0) + (targetQty - currentTotal);
            } else {
                Object.keys(quantities).forEach(k => quantities[k] = 0);
                quantities[previewVariantId] = targetQty;
            }
            updateOrderUI(true);
        });
    });

    // 3. Dark Mode Otomatis mengikuti Perangkat + Toggle Manual
    const themeToggle = document.getElementById("themeToggle");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (prefersDark) {
        document.body.classList.add("dark-mode");
        if (themeToggle) themeToggle.textContent = "☀️";
    }

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            document.body.classList.toggle("dark-mode");
            const isDark = document.body.classList.contains("dark-mode");
            themeToggle.textContent = isDark ? "☀️" : "🌙";
        });
    }

    // 4. Menu Hamburger Mobile & iOS Segmented Pill Navbar
    const navbar = document.getElementById("navbar");
    const hamburgerBtn = document.getElementById("hamburgerBtn");
    const navLinks = document.getElementById("navLinks");
    const navItems = document.querySelectorAll(".nav-links .nav-item");
    const navPillIndicator = document.getElementById("navPillIndicator");
    const orderBoxEl = document.getElementById("orderBox");

    function moveNavPill(targetEl) {
        if (!navPillIndicator || !targetEl || !navLinks || window.innerWidth <= 768) return;
        const containerRect = navLinks.getBoundingClientRect();
        const itemRect = targetEl.getBoundingClientRect();
        const offsetLeft = itemRect.left - containerRect.left - 5;
        navPillIndicator.style.width = `${itemRect.width}px`;
        navPillIndicator.style.transform = `translateX(${offsetLeft}px)`;
    }

    function setActiveNav(sectionId) {
        let activeEl = null;
        navItems.forEach(item => {
            if (item.dataset.section === sectionId) {
                item.classList.add("active");
                activeEl = item;
            } else {
                item.classList.remove("active");
            }
        });
        if (activeEl) moveNavPill(activeEl);
    }

    navItems.forEach(item => {
        item.addEventListener("mouseenter", () => moveNavPill(item));
        item.addEventListener("click", () => {
            setActiveNav(item.dataset.section);
            if (navLinks) navLinks.classList.remove("open");
            if (hamburgerBtn) hamburgerBtn.classList.remove("is-active");
        });
    });

    if (navLinks) {
        navLinks.addEventListener("mouseleave", () => {
            const currentActive = document.querySelector(".nav-links .nav-item.active") || navItems[0];
            moveNavPill(currentActive);
        });
    }

    if (hamburgerBtn && navLinks) {
        hamburgerBtn.addEventListener("click", () => {
            navLinks.classList.toggle("open");
            hamburgerBtn.classList.toggle("is-active");
        });
    }

    // Scroll spy, navbar elevation & floating order dock
    const sections = ["varian", "harga", "cara-pesan", "keunggulan"]
        .map(id => document.getElementById(id))
        .filter(Boolean);

    window.addEventListener("scroll", () => {
        if (navbar) {
            if (window.scrollY > 16) {
                navbar.classList.add("scrolled");
            } else {
                navbar.classList.remove("scrolled");
            }
        }

        if (floatingDock && orderBoxEl) {
            const boxBottom = orderBoxEl.getBoundingClientRect().bottom;
            if (boxBottom < 0) {
                floatingDock.classList.add("visible");
            } else {
                floatingDock.classList.remove("visible");
            }
        }

        const scrollPos = window.scrollY + 160;
        for (let i = sections.length - 1; i >= 0; i--) {
            if (scrollPos >= sections[i].offsetTop) {
                setActiveNav(sections[i].id);
                break;
            }
        }
    }, { passive: true });

    window.addEventListener("resize", () => {
        const currentActive = document.querySelector(".nav-links .nav-item.active") || navItems[0];
        moveNavPill(currentActive);
    });

    requestAnimationFrame(() => {
        const initialActive = document.querySelector(".nav-links .nav-item.active") || navItems[0];
        moveNavPill(initialActive);
    });
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            const initialActive = document.querySelector(".nav-links .nav-item.active") || navItems[0];
            moveNavPill(initialActive);
        });
    }

    // Inisialisasi Awal
    updateOrderUI(false);
});
