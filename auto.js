// ==UserScript==
// @name         Auto Next Microsoft Learn (Always On)
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Otomatis klik tombol Next/Continue di Microsoft Learn tanpa putus
// @match        https://learn.microsoft.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const DELAY = 4000;         // Delay sebelum klik (ms)
    const CHECK_INTERVAL = 3000; // Interval cek tombol (ms)
    const MAX_RETRY = 3;        // Max retry jika gagal klik

    let retryCount = 0;
    let clicked = false;

    // ========== LOGGING ==========
    function log(icon, msg) {
        console.log(`%c[Auto-Next] ${icon} ${msg}`, 'color: #00bcd4; font-weight: bold;');
    }

    // ========== CARI TOMBOL NEXT ==========
    function findNextButton() {
        // Prioritas selector dari yang paling spesifik
        const selectors = [
            'a[data-bi-name="continue"]',
            'a[data-bi-name="next"]',
            'a.button-primary[href]',
            'button[data-bi-name="continue"]',
            'a[aria-label="Next"]',
        ];

        for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (el && el.offsetParent !== null) return el;
        }
        return null;
    }

    // ========== KLIK TOMBOL ==========
    function doClick(btn) {
        try {
            if (btn.href) {
                log('🚀', `Navigasi ke: ${btn.href}`);
                window.location.href = btn.href;
            } else {
                btn.dispatchEvent(new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    view: window
                }));
                log('✅', 'Tombol diklik via dispatchEvent');
            }
            clicked = true;
            retryCount = 0;
        } catch (e) {
            retryCount++;
            log('⚠️', `Gagal klik (retry ${retryCount}/${MAX_RETRY}): ${e.message}`);
        }
    }

    // ========== MAIN LOOP ==========
    function mainLoop() {
        if (clicked) return; // Sudah diklik, tunggu halaman baru

        const btn = findNextButton();

        if (btn) {
            log('🎯', 'Tombol Next ditemukan! Klik dalam ' + (DELAY / 1000) + ' detik...');
            setTimeout(() => {
                // Cek ulang apakah tombol masih ada (DOM bisa berubah)
                const freshBtn = findNextButton();
                if (freshBtn && !clicked) {
                    doClick(freshBtn);
                }
            }, DELAY);
        } else {
            log('👀', 'Menunggu tombol Next...');

            if (retryCount >= MAX_RETRY) {
                log('🛑', 'Modul kemungkinan selesai. Tetap listening...');
                retryCount = 0;
            }
        }
    }

    // ========== OBSERVER: PANTAU PERUBAHAN DOM ==========
    function startObserver() {
        const observer = new MutationObserver(() => {
            if (!clicked) {
                const btn = findNextButton();
                if (btn) {
                    log('🔔', 'DOM berubah, tombol Next terdeteksi!');
                    setTimeout(() => {
                        const freshBtn = findNextButton();
                        if (freshBtn && !clicked) {
                            doClick(freshBtn);
                        }
                    }, DELAY);
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
        });

        log('📡', 'MutationObserver aktif. Memantau perubahan DOM...');
    }

    // ========== START ==========
    function init() {
        log('🟢', '=== Auto-Next Microsoft Learn AKTIF ===');
        log('⏱️', `Delay: ${DELAY / 1000}s | Check: ${CHECK_INTERVAL / 1000}s`);

        // 1. Jalankan loop berkala
        setInterval(mainLoop, CHECK_INTERVAL);

        // 2. Jalankan observer untuk deteksi perubahan DOM
        startObserver();

        // 3. Cek pertama kali setelah halaman load
        setTimeout(mainLoop, DELAY);
    }

    // Tunggu halaman benar-benar siap
    if (document.readyState === 'complete') {
        init();
    } else {
        window.addEventListener('load', init);
    }
})();
