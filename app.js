/* ==========================================================================
   SHŌNEN STORM 2026 - ANIME EVENT PORTAL
   Engine Script: Arena Filtering, Countdown Timer & Pass Export
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // State
    let sfxEnabled = true;
    let audioCtx = null;
    const isMobile = window.innerWidth <= 768;

    // Target Registration Deadline: August 2, 2026 @ 7:00 PM (19:00:00)
    const regDeadlineDate = new Date("August 2, 2026 19:00:00").getTime();

    // DOM Elements
    const sfxToggleBtn = document.getElementById('sfx-toggle-btn');
    const registerModal = document.getElementById('register-modal');
    const ctaJoinBtn = document.getElementById('cta-join-btn');
    const openRegisterNavBtn = document.getElementById('open-register-nav-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const registrationForm = document.getElementById('registration-form');
    const downloadPassBtn = document.getElementById('download-pass-btn');
    const scrollProgressBar = document.getElementById('scroll-progress-bar');
    const logoTopBtn = document.getElementById('logo-top-btn');

    // Parallax Layer Targets
    const bgImageLayer = document.querySelector('.bg-image-layer');
    const heroCenterBox = document.querySelector('.hero-center-box');
    const speedLinesCanvas = document.getElementById('speed-lines-canvas');

    // Countdown Display Elements
    const regDays = document.getElementById('reg-days');
    const regHours = document.getElementById('reg-hours');
    const regMins = document.getElementById('reg-mins');
    const regSecs = document.getElementById('reg-secs');

    // Form & Pass Elements
    const heroNameInput = document.getElementById('hero-name');
    const eventSelect = document.getElementById('event-select');
    const heroRoleInput = document.getElementById('hero-role');
    const cardDisplayName = document.getElementById('card-display-name');
    const cardDisplayEvent = document.getElementById('card-display-event');
    const cardDisplayHero = document.getElementById('card-display-hero');

    // Entry Gate & Fullscreen Cutscene Elements
    const loadingScreen = document.getElementById('loading-screen');
    const enterStormBtn = document.getElementById('enter-storm-btn');
    const btnChargeFill = document.getElementById('btn-charge-fill');
    const btnHoldText = document.getElementById('btn-hold-text');
    const fightCutsceneOverlay = document.getElementById('fight-cutscene-overlay');
    const fightGifImg = document.getElementById('fight-gif-img');
    const cutsceneFlash = document.getElementById('cutscene-flash');

    // Preload Dragon Ball Fight GIF & Nakime Infinity Castle SFX
    const gifPreload = new Image();
    gifPreload.src = "assets/Dragon Ball Fight GIF by BANDAI NAMCO.gif";

    const nakimeAudio = new Audio("assets/nakime_infinity_castle.mp3");
    nakimeAudio.preload = "auto";


    // Lock scroll while gate is open
    document.body.classList.add('gate-active');

    let cutsceneActive = false;
    let cutsceneTimer = null;
    let flashTimer = null;

    /* -------------------------------------------------------------------------- */
    /* PRESS & HOLD ENERGY CHARGING SYSTEM WITH DEVICE VIBRATION                  */
    /* -------------------------------------------------------------------------- */
    const HOLD_DURATION_MS = 1200; // 1.2s required hold duration
    let holdStartTime = 0;
    let holdInterval = null;
    let isHolding = false;
    let holdTriggered = false;

    function startHold(e) {
        if (e && e.type === 'touchstart') e.preventDefault();
        if (cutsceneActive || holdTriggered) return;

        isHolding = true;
        holdStartTime = Date.now();

        if (enterStormBtn) enterStormBtn.classList.add('charging');
        if (btnHoldText) btnHoldText.textContent = 'CHARGING STORM...';

        playSound('powerup');

        // Initial device vibration tick
        if (navigator.vibrate) {
            navigator.vibrate([30, 30, 50]);
        }

        if (holdInterval) clearInterval(holdInterval);
        holdInterval = setInterval(updateHoldProgress, 16);
    }

    function updateHoldProgress() {
        if (!isHolding || holdTriggered) return;

        const elapsed = Date.now() - holdStartTime;
        const progress = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);

        if (btnChargeFill) {
            btnChargeFill.style.width = `${progress}%`;
        }

        // Periodic haptic vibration ticks while charging
        if (navigator.vibrate && Math.floor(progress) % 25 === 0 && Math.floor(progress) > 0) {
            navigator.vibrate(25);
        }

        if (progress >= 100) {
            holdTriggered = true;
            clearInterval(holdInterval);
            isHolding = false;

            if (enterStormBtn) enterStormBtn.classList.remove('charging');
            if (btnHoldText) btnHoldText.textContent = 'STORM UNLEASHED!';

            // Strong device vibration pattern on full hold completion
            if (navigator.vibrate) {
                navigator.vibrate([100, 50, 200, 50, 300]);
            }

            startStormEntry();
        }
    }

    function cancelHold() {
        if (holdTriggered) return;
        isHolding = false;
        if (holdInterval) clearInterval(holdInterval);

        if (enterStormBtn) enterStormBtn.classList.remove('charging');
        if (btnChargeFill) btnChargeFill.style.width = '0%';
        if (btnHoldText) btnHoldText.textContent = 'PRESS & HOLD TO ENTER';
    }

    if (enterStormBtn) {
        enterStormBtn.addEventListener('mousedown', startHold);
        enterStormBtn.addEventListener('touchstart', startHold, { passive: false });

        enterStormBtn.addEventListener('mouseup', cancelHold);
        enterStormBtn.addEventListener('mouseleave', cancelHold);
        enterStormBtn.addEventListener('touchend', cancelHold);
        enterStormBtn.addEventListener('touchcancel', cancelHold);
    }

    function startStormEntry() {
        if (cutsceneActive) return;
        cutsceneActive = true;

        playSound('nakime');
        playSound('explosion');

        // Fade out Loading Screen
        if (loadingScreen) {
            loadingScreen.classList.add('fade-out');
        }


        // Show Dragon Ball Fight Fullscreen Cutscene Overlay
        if (fightCutsceneOverlay) {
            fightCutsceneOverlay.classList.add('active');
        }

        // Restart GIF animation from frame 1
        if (fightGifImg) {
            fightGifImg.src = "assets/Dragon Ball Fight GIF by BANDAI NAMCO.gif?t=" + Date.now();
        }

        // Trigger energy flash burst as the full fight sequence concludes (~4.5s)
        flashTimer = setTimeout(() => {
            if (cutsceneFlash) {
                cutsceneFlash.classList.add('flash-active');
            }
        }, 4500);

        // Upload and reveal Hero Page after full GIF playback (~5.0s)
        cutsceneTimer = setTimeout(() => {
            finishCutsceneAndLoadHero();
        }, 5000);
    }

    function finishCutsceneAndLoadHero() {
        if (cutsceneTimer) clearTimeout(cutsceneTimer);
        if (flashTimer) clearTimeout(flashTimer);

        if (cutsceneFlash) {
            cutsceneFlash.classList.add('flash-active');
        }

        setTimeout(() => {
            if (fightCutsceneOverlay) {
                fightCutsceneOverlay.classList.remove('active');
            }
            if (cutsceneFlash) {
                cutsceneFlash.classList.remove('flash-active');
            }
            
            // Unlock page scrolling & upload Hero section
            document.body.classList.remove('gate-active');
            window.scrollTo({ top: 0, behavior: 'instant' });

            playSound('sparkle');
            showToast('STORM UNLEASHED ⚡', 'Welcome to SHŌNEN STORM 2026!');
        }, 400);
    }



    /* -------------------------------------------------------------------------- */
    /* 1. PARALLAX SCROLL PHYSICS ENGINE                                          */
    /* -------------------------------------------------------------------------- */

    let ticking = false;

    function updateParallax() {
        const scrollY = window.scrollY;

        if (bgImageLayer) {
            bgImageLayer.style.transform = `translate3d(0, ${scrollY * 0.16}px, 0)`;
        }

        if (heroCenterBox && scrollY < window.innerHeight) {
            heroCenterBox.style.transform = `translate3d(0, ${scrollY * 0.12}px, 0)`;
            heroCenterBox.style.opacity = Math.max(0, 1 - (scrollY / (window.innerHeight * 0.85)));
        }

        if (speedLinesCanvas && scrollY < window.innerHeight) {
            speedLinesCanvas.style.transform = `translate3d(0, ${scrollY * 0.18}px, 0) scale(${1 + scrollY * 0.0003})`;
        }

        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = (scrollY / totalHeight) * 100;
        if (scrollProgressBar) {
            scrollProgressBar.style.width = `${progress}%`;
        }

        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateParallax);
            ticking = true;
        }
    });

    /* -------------------------------------------------------------------------- */
    /* 2. ARENA CATEGORY TAB FILTERING                                            */
    /* -------------------------------------------------------------------------- */
    const arenaTabBtns = document.querySelectorAll('.arena-tab-btn');
    const arenaCards = document.querySelectorAll('.events-grid .event-card');

    arenaTabBtns.forEach(tab => {
        tab.addEventListener('click', () => {
            arenaTabBtns.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            playSound('powerup');

            const filter = tab.getAttribute('data-filter');
            arenaCards.forEach(card => {
                if (filter === 'all' || card.classList.contains(`arena-${filter}`)) {
                    card.style.display = 'flex';
                    card.style.opacity = '1';
                    card.style.transform = 'scale(1)';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });

    /* -------------------------------------------------------------------------- */
    /* 3. INTERACTIVE 3D CARD TILT PARALLAX                                      */
    /* -------------------------------------------------------------------------- */
    if (!isMobile) {
        arenaCards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                const rotateX = ((y - centerY) / centerY) * -5;
                const rotateY = ((x - centerX) / centerX) * 5;

                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(-3px, -3px, 8px)`;
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = '';
            });
        });
    }

    /* -------------------------------------------------------------------------- */
    /* 4. INTERSECTION OBSERVER SCROLL REVEAL                                     */
    /* -------------------------------------------------------------------------- */
    const revealCards = document.querySelectorAll('.reveal-card');
    const scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, idx) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.classList.add('revealed');
                }, idx * 70);
                scrollObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    revealCards.forEach(card => scrollObserver.observe(card));

    if (logoTopBtn) {
        logoTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* -------------------------------------------------------------------------- */
    /* 5. SINGLE REGISTRATION COUNTDOWN TIMER                                     */
    /* -------------------------------------------------------------------------- */
    function updateCountdown() {
        const now = new Date().getTime();
        const diff = regDeadlineDate - now;

        if (diff > 0) {
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const secs = Math.floor((diff % (1000 * 60)) / 1000);

            if (regDays) regDays.textContent = String(days).padStart(2, '0');
            if (regHours) regHours.textContent = String(hours).padStart(2, '0');
            if (regMins) regMins.textContent = String(mins).padStart(2, '0');
            if (regSecs) regSecs.textContent = String(secs).padStart(2, '0');
        } else {
            if (regDays) regDays.textContent = '00';
            if (regHours) regHours.textContent = '00';
            if (regMins) regMins.textContent = '00';
            if (regSecs) regSecs.textContent = '00';
        }
    }

    setInterval(updateCountdown, 1000);
    updateCountdown();

    /* -------------------------------------------------------------------------- */
    /* 6. SPEED LINES CANVAS ENGINE                                               */
    /* -------------------------------------------------------------------------- */
    if (speedLinesCanvas) {
        const ctx = speedLinesCanvas.getContext('2d');
        let lines = [];
        const NUM_LINES = isMobile ? 25 : 60;

        function resizeCanvas() {
            speedLinesCanvas.width = window.innerWidth;
            speedLinesCanvas.height = window.innerHeight;
            initLines();
        }

        function initLines() {
            lines = [];
            for (let i = 0; i < NUM_LINES; i++) {
                const angle = (Math.PI * 2 / NUM_LINES) * i + (Math.random() * 0.04);
                lines.push({
                    angle: angle,
                    length: Math.random() * 0.4 + 0.6,
                    width: Math.random() * 2 + 0.5,
                    opacity: Math.random() * 0.7 + 0.3,
                    speed: Math.random() * 0.015 + 0.005
                });
            }
        }

        function drawSpeedLines() {
            ctx.clearRect(0, 0, speedLinesCanvas.width, speedLinesCanvas.height);
            const centerX = speedLinesCanvas.width / 2;
            const centerY = speedLinesCanvas.height / 2;
            const maxRadius = Math.sqrt(centerX * centerX + centerY * centerY);

            lines.forEach(line => {
                line.angle += line.speed * 0.08;
                const innerRadius = maxRadius * 0.28;
                const outerRadius = maxRadius * line.length;

                const startX = centerX + Math.cos(line.angle) * innerRadius;
                const startY = centerY + Math.sin(line.angle) * innerRadius;
                const endX = centerX + Math.cos(line.angle) * outerRadius;
                const endY = centerY + Math.sin(line.angle) * outerRadius;

                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(endX, endY);
                ctx.strokeStyle = `rgba(17, 17, 17, ${line.opacity * 0.1})`;
                ctx.lineWidth = line.width;
                ctx.stroke();
            });

            requestAnimationFrame(drawSpeedLines);
        }

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
        drawSpeedLines();
    }

    /* -------------------------------------------------------------------------- */
    /* 7. WEB AUDIO SYNTHESIZER FOR MANGA SFX                                     */
    /* -------------------------------------------------------------------------- */
    function getAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function playSound(type) {
        if (!sfxEnabled) return;
        try {
            if (nakimeAudio) {
                nakimeAudio.currentTime = 0;
                nakimeAudio.play().catch(e => console.log('Nakime audio play notice:', e));
            }
        } catch (e) {
            console.log('Audio notice:', e);
        }
    }


    if (sfxToggleBtn) {
        sfxToggleBtn.addEventListener('click', () => {
            sfxEnabled = !sfxEnabled;
            const icon = sfxToggleBtn.querySelector('.sfx-icon');
            const label = sfxToggleBtn.querySelector('.sfx-label');
            if (sfxEnabled) {
                if (icon) icon.textContent = '🔊';
                if (label) label.textContent = 'SFX';
                playSound('powerup');
            } else {
                if (icon) icon.textContent = '🔇';
                if (label) label.textContent = 'OFF';
            }
        });
    }

    /* -------------------------------------------------------------------------- */
    /* 8. EVENT REGISTRATION CONNECTIVITY                                          */
    /* -------------------------------------------------------------------------- */
    const eventBtns = document.querySelectorAll('.event-register-btn');
    eventBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const eventName = btn.getAttribute('data-event');
            if (eventName && eventSelect) {
                for (let i = 0; i < eventSelect.options.length; i++) {
                    if (eventSelect.options[i].value.includes(eventName)) {
                        eventSelect.selectedIndex = i;
                        if (cardDisplayEvent) cardDisplayEvent.textContent = eventSelect.options[i].value;
                        break;
                    }
                }
            }
            openModal();
        });
    });

    const openRegTriggers = document.querySelectorAll('.open-reg-trigger');
    openRegTriggers.forEach(btn => btn.addEventListener('click', openModal));

    /* -------------------------------------------------------------------------- */
    /* 9. MODAL & PASS GENERATOR                                                  */
    /* -------------------------------------------------------------------------- */
    function openModal() {
        if (registerModal) registerModal.classList.add('active');
        playSound('powerup');
    }

    function closeModal() {
        if (registerModal) registerModal.classList.remove('active');
        playSound('whoosh');
    }

    if (ctaJoinBtn) ctaJoinBtn.addEventListener('click', openModal);
    if (openRegisterNavBtn) openRegisterNavBtn.addEventListener('click', openModal);
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);

    if (registerModal) {
        registerModal.addEventListener('click', (e) => {
            if (e.target === registerModal) closeModal();
        });
    }

    if (heroNameInput) {
        heroNameInput.addEventListener('input', (e) => {
            if (cardDisplayName) cardDisplayName.textContent = e.target.value.toUpperCase() || 'REN KUROSAWA';
        });
    }

    if (eventSelect) {
        eventSelect.addEventListener('change', (e) => {
            if (cardDisplayEvent) cardDisplayEvent.textContent = e.target.value;
        });
    }

    if (heroRoleInput) {
        heroRoleInput.addEventListener('input', (e) => {
            if (cardDisplayHero) cardDisplayHero.textContent = e.target.value || 'Luffy (One Piece)';
        });
    }

    if (registrationForm) {
        registrationForm.addEventListener('submit', (e) => {
            e.preventDefault();
            playSound('sparkle');
            playSound('drums');
            showToast('EVENT PASS CONFIRMED!', `${heroNameInput.value} registered for SHŌNEN STORM 2026!`);
        });
    }

    if (downloadPassBtn) {
        downloadPassBtn.addEventListener('click', () => {
            playSound('sparkle');

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = 400;
            canvas.height = 250;

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.lineWidth = 6;
            ctx.strokeStyle = '#111111';
            ctx.strokeRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = '#f9c9d4';
            ctx.beginPath();
            ctx.arc(380, 20, 60, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.stroke();

            ctx.fillStyle = '#111111';
            ctx.font = "900 15px 'Bangers', cursive, sans-serif";
            ctx.fillText("SHŌNEN STORM 2026 • AUG 3", 20, 32);

            ctx.fillStyle = '#e63946';
            ctx.font = "bold 12px sans-serif";
            ctx.fillText("VERIFIED PASS", 295, 30);

            ctx.beginPath();
            ctx.moveTo(20, 42);
            ctx.lineTo(380, 42);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#111111';
            ctx.stroke();

            ctx.fillStyle = '#FAF6EE';
            ctx.fillRect(20, 56, 75, 75);
            ctx.strokeRect(20, 56, 75, 75);
            ctx.fillStyle = '#111111';
            ctx.font = "38px sans-serif";
            ctx.fillText("🥷", 35, 110);

            ctx.fillStyle = '#f9c9d4';
            ctx.fillRect(110, 56, 120, 18);
            ctx.strokeRect(110, 56, 120, 18);
            ctx.fillStyle = '#111111';
            ctx.font = "900 10px sans-serif";
            ctx.fillText("VIP EVENT PASS", 115, 69);

            ctx.font = "900 20px 'Bangers', cursive, sans-serif";
            ctx.fillText((cardDisplayName ? cardDisplayName.textContent : 'PARTICIPANT').substring(0, 18), 110, 96);

            ctx.font = "bold 12px sans-serif";
            ctx.fillText(cardDisplayEvent ? cardDisplayEvent.textContent : '', 110, 114);

            ctx.font = "11px sans-serif";
            ctx.fillText("HERO: " + (cardDisplayHero ? cardDisplayHero.textContent : ''), 110, 130);

            ctx.beginPath();
            ctx.moveTo(20, 185);
            ctx.lineTo(380, 185);
            ctx.stroke();

            ctx.font = "900 16px monospace";
            ctx.fillText("||| | |||| || | ||| |||| | |||", 20, 215);
            ctx.font = "10px monospace";
            ctx.fillText("*SHONEN-STORM-AUG3-2026*", 20, 230);

            ctx.fillStyle = '#111111';
            ctx.fillRect(320, 195, 60, 30);
            ctx.fillStyle = '#f9c9d4';
            ctx.font = "bold 16px sans-serif";
            ctx.fillText("少年嵐", 326, 217);

            const link = document.createElement('a');
            link.download = `shonen_storm_pass_${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();

            showToast('PASS DOWNLOADED!', 'Your official event pass has been saved.');
        });
    }

    /* -------------------------------------------------------------------------- */
    /* 10. TOAST NOTIFICATION SYSTEM                                              */
    /* -------------------------------------------------------------------------- */
    const toastNotify = document.getElementById('toast-notify');
    const toastTitle = document.getElementById('toast-title');
    const toastMsg = document.getElementById('toast-msg');
    let toastTimeout = null;

    function showToast(title, message) {
        if (!toastNotify) return;
        toastTitle.textContent = title;
        toastMsg.textContent = message;
        toastNotify.classList.add('active');

        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toastNotify.classList.remove('active');
        }, 3500);
    }
});
