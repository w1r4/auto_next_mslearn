// ==UserScript==
// @name         Auto Scroll & Next Microsoft Learn (Stealth Mode)
// @namespace    http://tampermonkey.net/
// @version      3.0
// @description  Human-like auto scroll & next with full randomization
// @match        https://learn.microsoft.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    // ========== KONFIGURASI RANGE (MIN, MAX) ==========
    const CONFIG = {
        scrollSpeed:      [15, 55],      // Pixel per step (random)
        scrollInterval:   [30, 90],      // ms antar step (random)
        delayBeforeClick: [2000, 5000],  // Delay sebelum klik
        delayBottomPause: [800, 3000],   // Pause di bawah
        delayAfterScroll: [1000, 3500],  // Pause setelah scroll
        delayInitStart:   [2000, 6000],  // Delay awal sebelum mulai
        delayCycleGap:    [1500, 4000],  // Jeda antar cycle
        microPauseChance: 0.15,          // 15% chance micro-pause saat scroll
        microPauseTime:   [300, 1200],   // Durasi micro-pause
        dirChangeChance:  0.08,          // 8% chance scroll mundur sedikit
        dirChangePixel:   [5, 30],       // Pixel scroll mundur
        mouseJitterChance:0.10,          // 10% chance gerak mouse random
        maxRetry:         5,
        // Variasi scroll — kadang tidak sampai paling bawah/atas
        scrollOvershoot:  [0.85, 1.0],   // Scroll 85%-100% halaman
    };

    let clicked = false;
    let scrollCycle = 0;
    let sessionId = Math.random().toString(36).substring(2, 8);

    // ========== RANDOM HELPERS ==========
    function rand(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function randFloat(min, max) {
        return Math.random() * (max - min) + min;
    }

    function randRange(arr) {
        return rand(arr[0], arr[1]);
    }

    function randFloatRange(arr) {
        return randFloat(arr[0], arr[1]);
    }

    function chance(probability) {
        return Math.random() < probability;
    }

    // ========== LOGGING ==========
    function log(icon, msg) {
        console.log(
            `%c[🥷 Stealth ${sessionId}] ${icon} ${msg}`,
            'color: #76ff03; font-weight: bold; font-size: 11px;'
        );
    }

    // ========== DELAY HELPER ==========
    function delay(ms) {
        // Tambah jitter ±20% ke setiap delay
        const jitter = ms * randFloat(-0.2, 0.2);
        const actual = Math.max(100, ms + jitter);
        return new Promise((resolve) => setTimeout(resolve, actual));
    }

    // ========== SIMULASI MOUSE RANDOM ==========
    function fakeMouseMove() {
        if (!chance(CONFIG.mouseJitterChance)) return;

        const x = rand(100, window.innerWidth - 100);
        const y = rand(100, window.innerHeight - 100);

        document.dispatchEvent(new MouseEvent('mousemove', {
            clientX: x,
            clientY: y,
            bubbles: true
        }));

        log('🖱️', `Mouse jitter ke (${x}, ${y})`);
    }

    // ========== CARI TOMBOL NEXT ==========
    function findNextButton() {
        const selectors = [
            'a[data-bi-name="continue"]',
            'a[data-bi-name="next"]',
            'a.button-primary[href]',
            'button[data-bi-name="continue"]',
            'a[aria-label="Next"]',
        ];
        for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (el && el.offsetParent !== null && !el.classList.contains('disabled')) {
                return el;
            }
        }
        return null;
    }

    // ========== SMOOTH SCROLL DENGAN VARIASI MANUSIA ==========
    function humanScroll(direction = 'down') {
        return new Promise((resolve) => {
            const isDown = direction === 'down';
            const scrollTarget = randFloatRange(CONFIG.scrollOvershoot);

            log(isDown ? '⬇️' : '⬆️', `Scroll ${direction} (target: ${(scrollTarget * 100).toFixed(0)}%)...`);

            let currentSpeed = randRange(CONFIG.scrollSpeed);

            const timer = setInterval(async () => {
                const scrollTop = window.scrollY || document.documentElement.scrollTop;
                const scrollHeight = document.documentElement.scrollHeight;
                const clientHeight = window.innerHeight;
                const maxScroll = scrollHeight - clientHeight;

                // Cek apakah sudah sampai target
                if (isDown) {
                    if (scrollTop >= maxScroll * scrollTarget - 10) {
                        clearInterval(timer);
                        log(isDown ? '⬇️' : '⬆️', `Sampai ${direction}!`);
                        resolve();
                        return;
                    }
                } else {
                    const upTarget = maxScroll * (1 - scrollTarget);
                    if (scrollTop <= upTarget + 10) {
                        clearInterval(timer);
                        log(isDown ? '⬇️' : '⬆️', `Sampai ${direction}!`);
                        resolve();
                        return;
                    }
                }

                // Variasi kecepatan scroll (manusia tidak scroll konstan)
                if (chance(0.1)) {
                    currentSpeed = randRange(CONFIG.scrollSpeed);
                }

                // Micro-pause: kadang berhenti sebentar (seperti baca)
                if (chance(CONFIG.microPauseChance)) {
                    clearInterval(timer);
                    const pauseTime = randRange(CONFIG.microPauseTime);
                    log('📖', `Micro-pause ${pauseTime}ms (seperti baca)...`);
                    fakeMouseMove();
                    setTimeout(() => {
                        // Lanjut scroll setelah pause
                        const newTimer = setInterval(() => {
                            const st = window.scrollY || document.documentElement.scrollTop;
                            const sh = document.documentElement.scrollHeight;
                            const ch = window.innerHeight;
                            const ms = sh - ch;

                            if (isDown ? (st >= ms * scrollTarget - 10) : (st <= ms * (1 - scrollTarget) + 10)) {
                                clearInterval(newTimer);
                                resolve();
                                return;
                            }

                            // Kadang scroll mundur sedikit
                            if (chance(CONFIG.dirChangeChance)) {
                                const reverse = randRange(CONFIG.dirChangePixel);
                                window.scrollBy(0, isDown ? -reverse : reverse);
                            } else {
                                window.scrollBy(0, isDown ? currentSpeed : -currentSpeed);
                            }
                        }, randRange(CONFIG.scrollInterval));
                    }, pauseTime);
                    return;
                }

                // Kadang scroll mundur sedikit (human-like)
                if (chance(CONFIG.dirChangeChance)) {
                    const reverse = randRange(CONFIG.dirChangePixel);
                    window.scrollBy(0, isDown ? -reverse : reverse);
                    return;
                }

                // Normal scroll
                window.scrollBy(0, isDown ? currentSpeed : -currentSpeed);

            }, randRange(CONFIG.scrollInterval));
        });
    }

    // ========== SCROLL KE TOMBOL ==========
    function scrollToButton(btn) {
        return new Promise((resolve) => {
            // Random offset agar tidak selalu center sempurna
            const block = chance(0.5) ? 'center' : 'end';
            btn.scrollIntoView({ behavior: 'smooth', block: block });
            setTimeout(resolve, randRange([800, 1500]));
        });
    }

    // ========== KLIK TOMBOL (HUMAN-LIKE) ==========
    async function doClick(btn) {
        try {
            // Scroll ke tombol dulu
            await scrollToButton(btn);

            // Hover dulu sebelum klik (manusia hover → lalu klik)
            btn.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
            await delay(randRange([200, 600]));

            btn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
            await delay(randRange([100, 400]));

            // Klik
            if (btn.href) {
                log('🚀', `Navigasi ke: ${btn.href}`);
                window.location.href = btn.href;
            } else {
                btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
                await delay(randRange([50, 150]));
                btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
                btn.dispatchEvent(new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    view: window
                }));
                log('✅', 'Diklik via event sequence');
            }

            clicked = true;
        } catch (e) {
            log('⚠️', `Gagal klik: ${e.message}`);
        }
    }

    // ========== MAIN CYCLE ==========
    async function mainCycle() {
        if (clicked) return;

        scrollCycle++;
        log('🔄', `=== Cycle #${scrollCycle} ===`);

        // ---- Random mouse move awal ----
        fakeMouseMove();

        // ---- Cek tombol sebelum scroll ----
        let btn = findNextButton();
        if (btn && !clicked) {
            log('🎯', 'Tombol Next terlihat langsung!');
            await delay(randRange(CONFIG.delayBeforeClick));
            btn = findNextButton();
            if (btn && !clicked) { await doClick(btn); return; }
        }

        // ---- 1. SCROLL KE BAWAH (human-like) ----
        await humanScroll('down');
        fakeMouseMove();

        btn = findNextButton();
        if (btn && !clicked) {
            log('🎯', 'Tombol Next di bawah!');
            await delay(randRange(CONFIG.delayBeforeClick));
            btn = findNextButton();
            if (btn && !clicked) { await doClick(btn); return; }
        }

        // ---- Pause di bawah ----
        await delay(randRange(CONFIG.delayBottomPause));

        // ---- 2. SCROLL KE ATAS (human-like) ----
        await humanScroll('up');
        fakeMouseMove();

        btn = findNextButton();
        if (btn && !clicked) {
            log('🎯', 'Tombol Next di atas!');
            await delay(randRange(CONFIG.delayBeforeClick));
            btn = findNextButton();
            if (btn && !clicked) { await doClick(btn); return; }
        }

        // ---- Pause di atas ----
        await delay(randRange(CONFIG.delayAfterScroll));

        // ---- 3. RETRY ----
        if (scrollCycle >= CONFIG.maxRetry) {
            log('👀', 'Reset cycle, tetap listening...');
            scrollCycle = 0;
            // Random longer pause sebelum retry baru
            await delay(randRange([3000, 7000]));
        }

        // ---- Jeda random antar cycle ----
        await delay(randRange(CONFIG.delayCycleGap));

        // Loop
        if (!clicked) mainCycle();
    }

    // ========== OBSERVER: SPA SUPPORT ==========
    function startObserver() {
        let debounce = null;

        const observer = new MutationObserver(() => {
            clearTimeout(debounce);
            debounce = setTimeout(async () => {
                if (!clicked) {
                    const btn = findNextButton();
                    if (btn) {
                        log('🔔', 'DOM berubah, tombol Next terdeteksi!');
                        await delay(randRange(CONFIG.delayBeforeClick));
                        const freshBtn = findNextButton();
                        if (freshBtn && !clicked) await doClick(freshBtn);
                    }
                }
            }, randRange([1500, 3000]));
        });

        observer.observe(document.body, { childList: true, subtree: true });
        log('📡', 'MutationObserver aktif');
    }

    // ========== RANDOMIZE FINGERPRINT ==========
    function patchFingerprint() {
        // Override webdriver flag
        Object.defineProperty(navigator, 'webdriver', {
            get: () => false,
        });

        // Randomize plugin count
        Object.defineProperty(navigator, 'plugins', {
            get: () => new Array(rand(3, 7)),
        });

        // Randomize language
        const langs = [
            ['en-US', 'en'],
            ['en-US', 'en', 'id'],
            ['id-ID', 'id', 'en-US', 'en'],
        ];
        Object.defineProperty(navigator, 'languages', {
            get: () => langs[rand(0, langs.length - 1)],
        });

        log('🛡️', 'Fingerprint patched');
    }

    // ========== START ==========
    function init() {
        console.clear();
        log('🥷', '╔══════════════════════════════════════╗');
        log('🥷', '║  STEALTH AUTO-SCROLL & NEXT v3.0     ║');
        log('🥷', '║  Session: ' + sessionId + '                     ║');
        log('🥷', '╚══════════════════════════════════════╝');

        patchFingerprint();
        startObserver();

        // Random delay awal (tidak selalu mulai di waktu yang sama)
        const initDelay = randRange(CONFIG.delayInitStart);
        log('⏱️', `Mulai dalam ${(initDelay / 1000).toFixed(1)} detik...`);
        setTimeout(mainCycle, initDelay);
    }

    if (document.readyState === 'complete') {
        init();
    } else {
        window.addEventListener('load', init);
    }
})();
