/* ==========================================================================
   js/app.js — Interactive Orchestration for Happy New Year 2027
   ========================================================================== */

(function () {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isReducedMotion = () => reducedMotionQuery.matches;
  const isMobile = () => window.innerWidth < 768;

  const BALLOON_THEMES = ["wb-gold", "wb-champagne", "wb-navy", "wb-violet", "wb-rose", "wb-teal"];
  const AMBIENT_CHARMS = ["✦", "✧", "♥", "❤", "⋆", "✨"];

  document.addEventListener("DOMContentLoaded", () => {
    const starsCanvas = document.getElementById("stars-canvas");
    const celebrationCanvas = document.getElementById("celebration-canvas");
    const balloonLayer = document.getElementById("balloon-layer");
    const ambientFloatLayer = document.getElementById("ambient-float-layer");
    const revealFlash = document.getElementById("reveal-flash");
    const welcomeScreen = document.getElementById("welcome-screen");
    const mainCelebration = document.getElementById("main-celebration");
    const grandTitle = document.getElementById("grand-title");
    const toastEl = document.getElementById("toast");

    // Buttons
    const openSurpriseBtn = document.getElementById("open-surprise-btn");
    const finalToastBtn = document.getElementById("final-toast-btn");

    // Gift elements
    const giftCard = document.querySelector(".gift-card");
    const giftBoxBtn = document.getElementById("gift-box-btn");
    const giftActionBtn = document.getElementById("gift-action-btn");
    const giftActionLabel = document.getElementById("gift-action-label");
    const giftMessagePanel = document.getElementById("gift-message-panel");

    // Engines
    const starsLayer = starsCanvas ? new window.StarsLayer(starsCanvas) : null;
    const celebrationEngine = celebrationCanvas ? new window.CelebrationEngine(celebrationCanvas) : null;
    const audio = window.CelebrationAudio;

    // State
    let hasEnteredCelebration = false;
    let toastTimer = null;
    let ambientTimer = null;

    /* ---------- Toast Helper ---------- */
    function showToast(message) {
      if (!toastEl) return;
      toastEl.textContent = message;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastEl.classList.remove("show");
      }, 2800);
    }

    /* ---------- Sparkle Burst Helper ---------- */
    function sparkleFromElement(el, count = 24, palette = null) {
      if (!celebrationEngine || !el) return;
      const rect = el.getBoundingClientRect();
      celebrationEngine.burstSparklesAt(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        count,
        palette
      );
    }

    /* ---------- Release Balloons ---------- */
    function releaseBalloonWave(count = null) {
      if (!balloonLayer) return;
      const total = count || (isMobile() ? 14 : 22);
      const batch = isReducedMotion() ? Math.min(total, 7) : total;

      for (let i = 0; i < batch; i++) {
        const delayMs = i * (isReducedMotion() ? 140 : 120 + Math.random() * 110);
        setTimeout(() => {
          const balloon = document.createElement("div");
          const theme = BALLOON_THEMES[Math.floor(Math.random() * BALLOON_THEMES.length)];
          const size = Math.round(isMobile() ? 42 + Math.random() * 24 : 50 + Math.random() * 34);
          const leftPct = 4 + Math.random() * 90;
          const duration = isReducedMotion() ? 8.5 : 7.5 + Math.random() * 4.5;
          const sway1 = Math.round((Math.random() - 0.5) * 80);
          const sway2 = Math.round((Math.random() - 0.5) * 90);
          const sway3 = Math.round((Math.random() - 0.5) * 70);

          balloon.className = `released-balloon ${theme}`;
          balloon.style.left = `${leftPct}%`;
          balloon.style.setProperty("--b-size", `${size}px`);
          balloon.style.setProperty("--b-string", `${Math.round(size * 1.35)}px`);
          balloon.style.setProperty("--b-duration", `${duration.toFixed(2)}s`);
          balloon.style.setProperty("--b-sway-1", `${sway1}px`);
          balloon.style.setProperty("--b-sway-2", `${sway2}px`);
          balloon.style.setProperty("--b-sway-3", `${sway3}px`);

          balloon.innerHTML =
            '<span class="balloon-body"><span class="balloon-gloss"></span></span>' +
            '<span class="balloon-knot"></span>' +
            '<span class="balloon-string"></span>';

          // Tap/click any floating balloon to pop it into golden sparkles
          balloon.addEventListener("pointerdown", (ev) => {
            ev.stopPropagation();
            if (balloon.classList.contains("is-popping")) return;
            balloon.classList.add("is-popping");
            if (celebrationEngine) {
              celebrationEngine.burstSparklesAt(ev.clientX, ev.clientY, 18);
            }
            setTimeout(() => balloon.remove(), 300);
          });

          balloonLayer.appendChild(balloon);
          setTimeout(() => {
            if (balloon.parentNode) balloon.remove();
          }, (duration + 0.8) * 1000);
        }, delayMs);
      }
    }

    /* ---------- Occasional Floating Hearts & Stars ---------- */
    function spawnAmbientCharm() {
      if (!ambientFloatLayer || document.hidden || isReducedMotion()) return;
      if (ambientFloatLayer.childElementCount > (isMobile() ? 5 : 9)) return;

      const el = document.createElement("span");
      el.className = "floating-charm";
      const symbol = AMBIENT_CHARMS[Math.floor(Math.random() * AMBIENT_CHARMS.length)];
      const isHeart = symbol === "♥" || symbol === "❤";

      el.textContent = symbol;
      el.style.left = `${6 + Math.random() * 88}%`;
      el.style.fontSize = `${(isHeart ? 0.95 : 0.85) + Math.random() * 0.8}rem`;
      el.style.color = isHeart
        ? (Math.random() < 0.5 ? "#ff9bb5" : "#f5cf60")
        : (Math.random() < 0.7 ? "#fae08b" : "#d9c2ff");
      el.style.setProperty("--c-dur", `${8 + Math.random() * 5}s`);
      el.style.setProperty("--c-drift", `${Math.round((Math.random() - 0.5) * 60)}px`);
      el.style.setProperty("--c-opacity", `${(0.45 + Math.random() * 0.35).toFixed(2)}`);

      ambientFloatLayer.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.remove();
      }, 14000);
    }

    function startAmbientCharms() {
      clearInterval(ambientTimer);
      if (isReducedMotion()) return;
      spawnAmbientCharm();
      setTimeout(spawnAmbientCharm, 900);
      ambientTimer = setInterval(spawnAmbientCharm, isMobile() ? 2400 : 1700);
    }

    /* ---------- Scroll Reveal Observer ---------- */
    function initScrollReveals() {
      const elements = document.querySelectorAll(".scroll-reveal");
      if (!("IntersectionObserver" in window)) {
        elements.forEach((el) => el.classList.add("in-view"));
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
      );

      elements.forEach((el) => observer.observe(el));
    }

    /* ---------- Grand Reveal Flow ---------- */
    function enterMainCelebration() {
      if (hasEnteredCelebration) return;
      hasEnteredCelebration = true;

      // Start cinematic soundtrack on click and loop continuously until exit
      if (audio) {
        audio.start();
      }

      sparkleFromElement(openSurpriseBtn, 38, ["#fff8d6", "#f5cf60", "#ffffff", "#caa2ff"]);

      if (revealFlash && !isReducedMotion()) {
        revealFlash.classList.add("active");
        setTimeout(() => revealFlash.classList.remove("active"), 1300);
      }

      if (mainCelebration) {
        mainCelebration.hidden = false;
      }
      document.body.classList.remove("welcome-active");

      if (welcomeScreen) {
        welcomeScreen.classList.add("is-leaving");
      }

      setTimeout(() => {
        if (mainCelebration) {
          mainCelebration.classList.add("visible");
        }
        if (celebrationEngine) {
          celebrationEngine.startGrandCelebration();
        }
        releaseBalloonWave(isMobile() ? 10 : 16);
        startAmbientCharms();
        initScrollReveals();
        window.scrollTo({ top: 0, behavior: "auto" });
      }, isReducedMotion() ? 120 : 280);

      setTimeout(() => {
        if (welcomeScreen) {
          welcomeScreen.classList.add("is-gone");
          welcomeScreen.setAttribute("aria-hidden", "true");
        }
        if (grandTitle) {
          grandTitle.focus({ preventScroll: true });
        }
      }, isReducedMotion() ? 260 : 1050);
    }

    if (openSurpriseBtn) {
      openSurpriseBtn.addEventListener("click", enterMainCelebration);
    }

    /* ---------- Animated Golden Gift Box ---------- */
    function toggleGiftBox() {
      if (!giftCard || !giftBoxBtn || !giftMessagePanel) return;
      const opening = !giftCard.classList.contains("is-open");

      giftCard.classList.toggle("is-open", opening);
      giftBoxBtn.setAttribute("aria-expanded", opening ? "true" : "false");
      giftMessagePanel.setAttribute("aria-hidden", opening ? "false" : "true");

      if (giftActionLabel) {
        giftActionLabel.textContent = opening ? "Close Gift Box" : "Open Gift Box";
      }

      if (opening) {
        sparkleFromElement(giftBoxBtn, 36, ["#fff7d1", "#f6cf63", "#ff9bb5", "#ffffff"]);
        if (celebrationEngine) {
          celebrationEngine.spawnConfettiShower(isMobile() ? 24 : 45);
        }
        if (audio) audio.playChime();
        showToast("🎁 Surprise unlocked! Happy New Year 2027!");
      }
    }

    if (giftBoxBtn) giftBoxBtn.addEventListener("click", toggleGiftBox);
    if (giftActionBtn) giftActionBtn.addEventListener("click", toggleGiftBox);

    /* ---------- Final Cheers Salute ---------- */
    if (finalToastBtn) {
      finalToastBtn.addEventListener("click", () => {
        sparkleFromElement(finalToastBtn, 34, ["#fff8d6", "#f5cf60", "#ff9bb5", "#ffffff"]);
        if (celebrationEngine) {
          celebrationEngine.startGrandCelebration();
        }
        releaseBalloonWave(isMobile() ? 10 : 14);
        if (audio) audio.playChime();
        showToast("🥂 Cheers to an unforgettable, joyful 2027!");
      });
    }

    /* ---------- Performance: Pause heavy loops when tab hidden ---------- */
    document.addEventListener("visibilitychange", () => {
      const hidden = document.hidden;
      if (starsLayer) starsLayer.setPaused(hidden);
      if (celebrationEngine) celebrationEngine.setPaused(hidden);
    });
  });
})();
