/* ==========================================================================
   js/particles.js — Stars, Fireworks, Golden Confetti & Ribbons Engine
   Smooth, DPR-aware Canvas animations optimized for mobile & desktop.
   ========================================================================== */

(function () {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isReducedMotion = () => reducedMotionQuery.matches;
  const isMobile = () => window.innerWidth < 768;

  const FIREWORK_PALETTES = [
    ["#fff6d1", "#f6cf63", "#dca028", "#ffdf85"], // Royal Gold
    ["#ffffff", "#ffe99e", "#87c4ff", "#4886ff"], // Gold & Sapphire
    ["#fff2e5", "#f6b0a2", "#e87898", "#ffd479"], // Rose Gold & Champagne
    ["#f2eaff", "#c29cff", "#8b5cf6", "#ffe9a8"], // Amethyst & Gold
    ["#e6fffc", "#64f4e4", "#ffe28a", "#9fb8ff"], // Starlight Teal & Gold
    ["#fff4cc", "#ffbe55", "#ff7755", "#ffe8a3"]  // Warm Sunset Spark
  ];

  const CONFETTI_COLORS = [
    "#fff4c2",
    "#f5cf60",
    "#d89e28",
    "#e9c2ff",
    "#f5b5aa",
    "#b8d4ff",
    "#ffffff"
  ];

  const RIBBON_COLORS = [
    "#f6cf63",
    "#ffe8a3",
    "#a882ff",
    "#f0a49a",
    "#6da4ff"
  ];

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* ==========================================================================
     1. Twinkling Starfield & Occasional Shooting Stars
     ========================================================================== */
  class StarsLayer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.stars = [];
      this.shootingStars = [];
      this.lastShootTime = 0;
      this.rafId = null;
      this.running = true;

      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);

      this.resize();
      window.addEventListener("resize", this.resize, { passive: true });
      this.rafId = requestAnimationFrame(this.tick);
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = this.width + "px";
      this.canvas.style.height = this.height + "px";

      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.seedStars();
    }

    seedStars() {
      const target = isReducedMotion()
        ? (isMobile() ? 38 : 68)
        : (isMobile() ? 65 : 135);

      this.stars = Array.from({ length: target }, () => {
        const tintRoll = Math.random();
        let color = "#fff9eb";
        if (tintRoll > 0.72) color = "#f8d87d";
        else if (tintRoll > 0.56) color = "#cbe0ff";
        else if (tintRoll > 0.48) color = "#dfd0ff";

        return {
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: Math.random() < 0.14 ? rand(1.5, 2.3) : rand(0.55, 1.35),
          color,
          baseAlpha: rand(0.28, 0.92),
          twinkleSpeed: rand(0.0008, 0.0032),
          phase: rand(0, Math.PI * 2),
          cross: Math.random() < 0.16
        };
      });
    }

    spawnShootingStar() {
      if (isReducedMotion()) return;
      this.shootingStars.push({
        x: rand(this.width * 0.12, this.width * 0.85),
        y: rand(0, this.height * 0.35),
        vx: rand(-9, -5.5),
        vy: rand(3.5, 6),
        len: rand(70, 130),
        life: 1,
        decay: rand(0.018, 0.028)
      });
    }

    drawStar(star, time) {
      const alpha = isReducedMotion()
        ? star.baseAlpha
        : star.baseAlpha * (0.5 + 0.5 * Math.sin(time * star.twinkleSpeed + star.phase));

      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = star.color;

      this.ctx.beginPath();
      this.ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      this.ctx.fill();

      // Tiny 4-point sparkle flare on brighter stars
      if (star.cross && alpha > 0.55) {
        const arm = star.r * 3.4;
        this.ctx.strokeStyle = star.color;
        this.ctx.lineWidth = 0.7;
        this.ctx.beginPath();
        this.ctx.moveTo(star.x - arm, star.y);
        this.ctx.lineTo(star.x + arm, star.y);
        this.ctx.moveTo(star.x, star.y - arm);
        this.ctx.lineTo(star.x, star.y + arm);
        this.ctx.stroke();
      }
      this.ctx.restore();
    }

    tick(time) {
      if (!this.running) return;

      this.ctx.clearRect(0, 0, this.width, this.height);

      for (let i = 0; i < this.stars.length; i++) {
        this.drawStar(this.stars[i], time);
      }

      if (!isReducedMotion() && time - this.lastShootTime > rand(5200, 9500)) {
        this.lastShootTime = time;
        if (this.shootingStars.length < 2) {
          this.spawnShootingStar();
        }
      }

      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const s = this.shootingStars[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.decay;

        if (s.life <= 0) {
          this.shootingStars.splice(i, 1);
          continue;
        }

        const norm = Math.hypot(s.vx, s.vy);
        const tailX = s.x - (s.vx / norm) * s.len;
        const tailY = s.y - (s.vy / norm) * s.len;

        const grad = this.ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 248, 214, ${s.life})`);
        grad.addColorStop(0.4, `rgba(246, 207, 99, ${s.life * 0.45})`);
        grad.addColorStop(1, "rgba(246, 207, 99, 0)");

        this.ctx.save();
        this.ctx.strokeStyle = grad;
        this.ctx.lineWidth = 1.6;
        this.ctx.lineCap = "round";
        this.ctx.beginPath();
        this.ctx.moveTo(s.x, s.y);
        this.ctx.lineTo(tailX, tailY);
        this.ctx.stroke();
        this.ctx.restore();
      }

      this.rafId = requestAnimationFrame(this.tick);
    }

    setPaused(paused) {
      if (paused) {
        this.running = false;
        cancelAnimationFrame(this.rafId);
      } else if (!this.running) {
        this.running = true;
        this.rafId = requestAnimationFrame(this.tick);
      }
    }
  }

  /* ==========================================================================
     2. Fireworks, Golden Confetti & Ribbons Engine
     ========================================================================== */
  class CelebrationEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 0;
      this.height = 0;
      this.dpr = 1;

      this.rockets = [];
      this.sparks = [];
      this.confetti = [];
      this.ribbons = [];
      this.flashes = [];

      this.isCelebrating = false;
      this.autoLaunchTimer = null;
      this.salvoTimers = [];
      this.rafId = null;
      this.lastFrame = 0;
      this.running = true;

      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);

      this.resize();
      window.addEventListener("resize", this.resize, { passive: true });
      this.rafId = requestAnimationFrame(this.tick);
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = this.width + "px";
      this.canvas.style.height = this.height + "px";

      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    clearSalvoTimers() {
      this.salvoTimers.forEach((id) => clearTimeout(id));
      this.salvoTimers = [];
    }

    startGrandCelebration() {
      this.isCelebrating = true;
      this.clearSalvoTimers();

      if (isReducedMotion()) {
        // Gentle stationary sparkling salute & light confetti
        this.explodeAt(this.width * 0.25, this.height * 0.28, "chrysanthemum", 0.55);
        this.explodeAt(this.width * 0.75, this.height * 0.26, "ring", 0.55);
        this.spawnConfettiShower(isMobile() ? 22 : 42);
        return;
      }

      // Opening choreographed barrage across the sky
      const opening = [
        { delay: 80, x: 0.22, y: 0.28, type: "willow" },
        { delay: 220, x: 0.78, y: 0.24, type: "chrysanthemum" },
        { delay: 420, x: 0.5, y: 0.2, type: "ring" },
        { delay: 780, x: 0.16, y: 0.36, type: "palm" },
        { delay: 980, x: 0.84, y: 0.34, type: "willow" },
        { delay: 1320, x: 0.38, y: 0.22, type: "chrysanthemum" },
        { delay: 1540, x: 0.64, y: 0.25, type: "ring" }
      ];

      opening.forEach((shot) => {
        const timer = setTimeout(() => {
          this.launchRocket(
            this.width * shot.x + rand(-24, 24),
            this.height * shot.y + rand(-18, 22),
            shot.type
          );
        }, shot.delay);
        this.salvoTimers.push(timer);
      });

      this.spawnConfettiShower(isMobile() ? 55 : 105);
      this.spawnRibbons(isMobile() ? 7 : 14);

      this.scheduleAmbientFireworks();
    }

    scheduleAmbientFireworks() {
      clearTimeout(this.autoLaunchTimer);
      if (!this.isCelebrating || isReducedMotion()) return;

      const delay = isMobile() ? rand(1700, 2900) : rand(1100, 2100);
      this.autoLaunchTimer = setTimeout(() => {
        if (!this.running || document.hidden) {
          this.scheduleAmbientFireworks();
          return;
        }
        if (this.rockets.length < (isMobile() ? 2 : 4)) {
          const x = rand(this.width * 0.12, this.width * 0.88);
          const targetY = rand(this.height * 0.14, this.height * 0.45);
          this.launchRocket(x, targetY);
        }
        // Occasional soft confetti drift refill
        if (this.confetti.length < (isMobile() ? 20 : 42) && Math.random() < 0.45) {
          this.spawnConfettiShower(isMobile() ? 10 : 18);
        }
        this.scheduleAmbientFireworks();
      }, delay);
    }

    launchRocket(targetX, targetY, forcedType = null) {
      const palette = pick(FIREWORK_PALETTES);
      const startX = targetX + rand(-70, 70);
      const startY = this.height + 16;
      const distY = startY - targetY;
      const frames = rand(38, 56);
      const gravity = 0.04;

      // Exact upward velocity to gently crest right around targetY
      const vy = -(distY / frames + 0.5 * gravity * frames);
      const vx = (targetX - startX) / frames;

      this.rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        gravity,
        targetY,
        color: palette[0],
        palette,
        type: forcedType || pick(["chrysanthemum", "willow", "ring", "palm"]),
        trail: []
      });
    }

    explodeAt(x, y, type = "chrysanthemum", scale = 1, palette = null) {
      const pal = palette || pick(FIREWORK_PALETTES);
      const mobFactor = isMobile() ? 0.62 : 1;

      this.flashes.push({
        x,
        y,
        r: rand(90, 150) * scale,
        alpha: 0.42,
        color: pal[0]
      });

      const addSpark = (angle, speed, opts = {}) => {
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: opts.color || pick(pal),
          size: opts.size || rand(1.4, 2.8),
          alpha: 1,
          decay: opts.decay || rand(0.011, 0.022),
          gravity: opts.gravity !== undefined ? opts.gravity : 0.052,
          drag: opts.drag !== undefined ? opts.drag : 0.968,
          strobe: opts.strobe || false,
          trail: [],
          maxTrail: opts.maxTrail || 5
        });
      };

      if (type === "ring") {
        const count = Math.floor(42 * mobFactor * scale);
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count;
          addSpark(angle, rand(3.6, 4.3) * scale, {
            color: i % 2 === 0 ? pal[0] : pal[1],
            decay: rand(0.012, 0.018),
            gravity: 0.032,
            drag: 0.965,
            maxTrail: 6
          });
        }
        // Inner golden core
        const inner = Math.floor(18 * mobFactor * scale);
        for (let i = 0; i < inner; i++) {
          addSpark(rand(0, Math.PI * 2), rand(0.8, 2.0) * scale, {
            color: "#fff7d1",
            strobe: true,
            decay: rand(0.018, 0.028)
          });
        }
      } else if (type === "willow") {
        const count = Math.floor(58 * mobFactor * scale);
        for (let i = 0; i < count; i++) {
          const angle = rand(0, Math.PI * 2);
          const speed = rand(1.4, 5.2) * scale;
          addSpark(angle, speed, {
            color: i % 3 === 0 ? "#fff5cc" : "#f5cf60",
            decay: rand(0.007, 0.013),
            gravity: 0.072,
            drag: 0.962,
            size: rand(1.2, 2.2),
            maxTrail: 10
          });
        }
      } else if (type === "palm") {
        const branches = 9;
        for (let b = 0; b < branches; b++) {
          const baseAngle = (Math.PI * 2 * b) / branches + rand(-0.15, 0.15);
          for (let j = 0; j < 7; j++) {
            addSpark(baseAngle + rand(-0.08, 0.08), (1.8 + j * 0.62) * scale, {
              color: j > 4 ? "#fff7d4" : pick(pal),
              decay: rand(0.01, 0.016),
              gravity: 0.06,
              maxTrail: 8
            });
          }
        }
      } else {
        // Chrysanthemum
        const count = Math.floor(66 * mobFactor * scale);
        for (let i = 0; i < count; i++) {
          const angle = rand(0, Math.PI * 2);
          const speed = Math.pow(Math.random(), 0.45) * 5.8 * scale + 0.8;
          addSpark(angle, speed, {
            color: pick(pal),
            strobe: Math.random() < 0.25,
            decay: rand(0.01, 0.02),
            maxTrail: 6
          });
        }
      }
    }

    burstSparklesAt(x, y, count = 24, palette = null) {
      const pal = palette || ["#fff7d1", "#f6cf63", "#ffffff", "#e2bdff"];
      const actual = isReducedMotion() ? Math.min(count, 10) : count;

      this.flashes.push({ x, y, r: 78, alpha: 0.35, color: "#fff5cc" });

      for (let i = 0; i < actual; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(1.6, 5.4);
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - rand(0.6, 1.8),
          color: pick(pal),
          size: rand(1.8, 3.3),
          alpha: 1,
          decay: rand(0.016, 0.028),
          gravity: 0.08,
          drag: 0.96,
          strobe: Math.random() < 0.45,
          trail: [],
          maxTrail: 4
        });
      }
    }

    spawnConfettiShower(count = 60) {
      const maxTotal = isMobile() ? 90 : 180;
      const toAdd = Math.max(0, Math.min(count, maxTotal - this.confetti.length));

      for (let i = 0; i < toAdd; i++) {
        const isCircle = Math.random() < 0.2;
        this.confetti.push({
          x: rand(0, this.width),
          y: rand(-this.height * 0.45, -12),
          vx: rand(-1.2, 1.2),
          vy: rand(1.5, 3.4),
          w: isCircle ? rand(5, 8) : rand(6, 12),
          h: isCircle ? rand(5, 8) : rand(4, 7),
          isCircle,
          color: pick(CONFETTI_COLORS),
          rotation: rand(0, Math.PI * 2),
          rotSpeed: rand(-0.08, 0.08),
          tiltPhase: rand(0, Math.PI * 2),
          tiltSpeed: rand(0.06, 0.14),
          swayPhase: rand(0, Math.PI * 2),
          swayAmp: rand(0.5, 1.5),
          alpha: rand(0.75, 1)
        });
      }
    }

    spawnRibbons(count = 10) {
      if (isReducedMotion()) return;
      for (let i = 0; i < count; i++) {
        this.ribbons.push({
          x: rand(this.width * 0.04, this.width * 0.96),
          y: rand(-this.height * 0.35, -30),
          vy: rand(1.4, 2.5),
          amp: rand(14, 28),
          freq: rand(0.04, 0.065),
          length: rand(44, 72),
          phase: rand(0, Math.PI * 2),
          color: pick(RIBBON_COLORS),
          alpha: rand(0.58, 0.88),
          width: rand(2.5, 4)
        });
      }
    }

    tick(time) {
      if (!this.running) return;
      const dt = this.lastFrame ? Math.min((time - this.lastFrame) / 16.6667, 2.2) : 1;
      this.lastFrame = time;

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Additive glow for fireworks & flashes
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Sky flashes
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const f = this.flashes[i];
        f.alpha -= 0.028 * dt;
        if (f.alpha <= 0) {
          this.flashes.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        grad.addColorStop(0, `rgba(255, 246, 210, ${f.alpha})`);
        grad.addColorStop(0.5, `rgba(245, 200, 90, ${f.alpha * 0.25})`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ascending firework rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += r.gravity * dt;

        // Draw ember trail
        if (r.trail.length > 1) {
          ctx.strokeStyle = "rgba(255, 232, 160, 0.55)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let t = 1; t < r.trail.length; t++) {
            ctx.lineTo(r.trail[t].x, r.trail[t].y);
          }
          ctx.stroke();
        }

        ctx.fillStyle = "#fff6cf";
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
        ctx.fill();

        if (r.vy >= -0.25 || r.y <= r.targetY) {
          this.explodeAt(r.x, r.y, r.type, rand(0.85, 1.18), r.palette);
          this.rockets.splice(i, 1);
        }
      }

      // Firework sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > s.maxTrail) s.trail.shift();

        const drag = Math.pow(s.drag, dt);
        s.vx *= drag;
        s.vy = s.vy * drag + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= s.decay * dt;

        if (s.alpha <= 0.01) {
          this.sparks.splice(i, 1);
          continue;
        }

        const drawAlpha = s.strobe && Math.random() < 0.35 ? s.alpha * 0.25 : s.alpha;

        if (s.trail.length > 1) {
          ctx.globalAlpha = drawAlpha * 0.65;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = Math.max(1, s.size * 0.75);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let t = 1; t < s.trail.length; t++) {
            ctx.lineTo(s.trail[t].x, s.trail[t].y);
          }
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
        }

        ctx.globalAlpha = drawAlpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Twisting serpentine ribbons
      for (let i = this.ribbons.length - 1; i >= 0; i--) {
        const rb = this.ribbons[i];
        rb.y += rb.vy * dt;
        rb.phase += 0.045 * dt;

        if (rb.y - rb.length > this.height + 40) {
          this.ribbons.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = rb.alpha;
        ctx.strokeStyle = rb.color;
        ctx.lineWidth = rb.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let seg = 0; seg <= 14; seg++) {
          const py = rb.y - (rb.length / 14) * seg;
          const px = rb.x + Math.sin(rb.phase + seg * 0.55) * (rb.amp * 0.45);
          if (seg === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Tumbling metallic confetti
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.swayPhase += 0.04 * dt;
        c.tiltPhase += c.tiltSpeed * dt;
        c.rotation += c.rotSpeed * dt;
        c.x += (c.vx + Math.sin(c.swayPhase) * c.swayAmp) * dt;
        c.y += c.vy * dt;

        if (c.y > this.height + 30) {
          this.confetti.splice(i, 1);
          continue;
        }

        const scaleX = Math.max(0.18, Math.abs(Math.cos(c.tiltPhase)));

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.scale(scaleX, 1);
        ctx.globalAlpha = c.alpha * Math.min(1, (this.height - c.y + 80) / 140);
        ctx.fillStyle = c.color;

        if (c.isCircle) {
          ctx.beginPath();
          ctx.arc(0, 0, c.w * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        }
        ctx.restore();
      }

      this.rafId = requestAnimationFrame(this.tick);
    }

    setPaused(paused) {
      if (paused) {
        this.running = false;
        cancelAnimationFrame(this.rafId);
      } else if (!this.running) {
        this.running = true;
        this.lastFrame = 0;
        this.rafId = requestAnimationFrame(this.tick);
      }
    }
  }

  window.StarsLayer = StarsLayer;
  window.CelebrationEngine = CelebrationEngine;
})();
