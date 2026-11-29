import React, { useEffect, useRef } from 'react';

interface VictoryCelebrationOverlayProps {
  stars: number; // Triggers full "level up" celebration for 2 or 3 stars
}

interface LevelUpParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'pixel' | 'star4' | 'diamond' | 'plus';
  twinklePhase: number;
}

interface LightPillar {
  xOffset: number; // relative to center
  width: number;
  height: number;
  speed: number;
  alpha: number;
  color: string;
  phase: number;
}

interface DiamondShockwave {
  x: number;
  y: number;
  size: number;
  maxSize: number;
  color: string;
  life: number;
  maxLife: number;
}

/**
 * Full-screen retro HD-2D celebratory "Level Up" particle canvas overlay.
 * Renders rising golden energy pillars, staggered star-stamp diamond shockwaves,
 * and a continuous fountain of pixel stars/sparks for high-star stage clears (2★/3★).
 */
export const VictoryCelebrationOverlay: React.FC<VictoryCelebrationOverlayProps> = ({
  stars,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (stars < 2) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isPerfect = stars >= 3;
    const palette = isPerfect
      ? ['#fef08a', '#f5d27a', '#e5b95c', '#fffbeb', '#7dd3fc', '#d8b4fe']
      : ['#f5d27a', '#e5b95c', '#fef08a', '#cbd5e1', '#7dd3fc'];

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: LevelUpParticle[] = [];
    const shockwaves: DiamondShockwave[] = [];

    // Vertical JRPG "Level Up" golden light pillars rising behind the modal
    const pillarCount = isPerfect ? 12 : 7;
    const pillars: LightPillar[] = Array.from({ length: pillarCount }, (_, i) => ({
      xOffset: ((i / Math.max(1, pillarCount - 1)) - 0.5) * Math.min(540, width * 0.72),
      width: 6 + (i % 3) * 6,
      height: 180 + Math.random() * 220,
      speed: 38 + Math.random() * 44,
      alpha: isPerfect ? 0.24 : 0.16,
      color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#e5b95c' : '#7dd3fc',
      phase: Math.random() * Math.PI * 2,
    }));

    const spawnBurst = (cx: number, cy: number, count: number, ringSize: number) => {
      shockwaves.push({
        x: cx,
        y: cy,
        size: 16,
        maxSize: ringSize,
        color: isPerfect ? '#fef08a' : '#e5b95c',
        life: 0.65,
        maxLife: 0.65,
      });
      if (isPerfect) {
        shockwaves.push({
          x: cx,
          y: cy,
          size: 8,
          maxSize: ringSize * 0.72,
          color: '#7dd3fc',
          life: 0.55,
          maxLife: 0.55,
        });
      }

      const kinds: LevelUpParticle['kind'][] = ['pixel', 'star4', 'diamond', 'plus'];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 90 + Math.random() * (isPerfect ? 260 : 190);
        particles.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65,
          gravity: 145 + Math.random() * 60,
          size: Math.random() > 0.45 ? 4 : 3,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 1,
          life: 0.95 + Math.random() * 0.85,
          maxLife: 1.8,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
    };

    // Initial celebratory center level-up eruption + staggered star bursts
    const burstTimeouts: number[] = [];
    spawnBurst(width / 2, height / 2 - 40, isPerfect ? 46 : 28, isPerfect ? 260 : 190);

    const starOffsets = stars >= 3 ? [-42, 0, 42] : [-24, 24];
    starOffsets.forEach((dx, idx) => {
      const t = window.setTimeout(() => {
        spawnBurst(
          width / 2 + dx,
          height / 2 - 92,
          isPerfect ? 28 : 18,
          isPerfect ? 185 : 140
        );
      }, 240 + idx * 210);
      burstTimeouts.push(t);
    });

    // Extra side fireworks for 3-star perfect clears
    if (isPerfect) {
      burstTimeouts.push(
        window.setTimeout(() => {
          spawnBurst(width / 2 - 210, height / 2 - 60, 24, 150);
          spawnBurst(width / 2 + 210, height / 2 - 60, 24, 150);
        }, 880)
      );
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let spawnAccumulator = 0;

    const drawPixelShape = (p: LevelUpParticle) => {
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      const s = p.size;
      const twinkle = 0.65 + 0.35 * Math.sin(p.twinklePhase);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * twinkle));
      ctx.fillStyle = p.color;

      if (p.kind === 'pixel') {
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      } else if (p.kind === 'plus') {
        ctx.fillRect(x - s * 1.2, y - 1, s * 2.4, 2);
        ctx.fillRect(x - 1, y - s * 1.2, 2, s * 2.4);
      } else if (p.kind === 'diamond') {
        ctx.fillRect(x - 1, y - s, 2, s * 2);
        ctx.fillRect(x - s, y - 1, s * 2, 2);
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      } else {
        // Crisp 4-point retro JRPG star sparkle
        ctx.fillRect(x - s * 1.6, y - 1, s * 3.2, 2);
        ctx.fillRect(x - 1, y - s * 1.6, 2, s * 3.2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      // 1. Soft radial warm "Level Up" aura behind result modal
      const auraPulse = 1 + Math.sin(elapsed * 2.6) * 0.06;
      const auraR = (isPerfect ? 360 : 280) * auraPulse;
      const radial = ctx.createRadialGradient(cx, cy - 20, 20, cx, cy - 20, auraR);
      radial.addColorStop(0, isPerfect ? 'rgba(254, 240, 138, 0.22)' : 'rgba(229, 185, 92, 0.14)');
      radial.addColorStop(0.55, 'rgba(200, 164, 93, 0.06)');
      radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      // 2. Rising JRPG "Level Up" Light Pillars
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const pillar of pillars) {
        const px = cx + pillar.xOffset;
        const cycle = ((elapsed * pillar.speed + pillar.phase * 60) % (height + pillar.height)) - pillar.height;
        const py = height - cycle;
        const flicker = 0.72 + 0.28 * Math.sin(elapsed * 3.5 + pillar.phase);

        const grad = ctx.createLinearGradient(px, py - pillar.height, px, py + pillar.height * 0.4);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.5, pillar.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.globalAlpha = pillar.alpha * flicker;
        ctx.fillStyle = grad;
        ctx.fillRect(Math.round(px - pillar.width / 2), py - pillar.height, pillar.width, pillar.height * 1.4);
      }
      ctx.restore();

      // 3. Expanding Diamond Shockwaves (Octopath emblem motif)
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }
        const progress = 1 - sw.life / sw.maxLife;
        const eased = 1 - Math.pow(1 - progress, 3);
        const r = sw.size + (sw.maxSize - sw.size) * eased;

        ctx.save();
        ctx.globalAlpha = (1 - progress) * 0.7;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = isPerfect ? 2.5 : 2;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y - r);
        ctx.lineTo(sw.x + r, sw.y);
        ctx.lineTo(sw.x, sw.y + r);
        ctx.lineTo(sw.x - r, sw.y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Continuous gentle rising "Level Up" pixel sparkle fountain
      const spawnRate = isPerfect ? 28 : 16; // particles per second
      spawnAccumulator += dt * spawnRate;
      while (spawnAccumulator >= 1) {
        spawnAccumulator -= 1;
        const kinds: LevelUpParticle['kind'][] = ['pixel', 'star4', 'diamond', 'plus'];
        const spreadX = Math.min(540, width * 0.75);
        particles.push({
          x: cx + (Math.random() - 0.5) * spreadX,
          y: cy + 160 + Math.random() * 140,
          vx: (Math.random() - 0.5) * 26,
          vy: -(68 + Math.random() * (isPerfect ? 120 : 85)),
          gravity: -8, // floats upward gently
          size: Math.random() > 0.55 ? 4 : 3,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 0.95,
          life: 1.6 + Math.random() * 1.2,
          maxLife: 2.8,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }

      // 5. Update & Render Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.twinklePhase += dt * 10;
        p.alpha = Math.min(1, (p.life / p.maxLife) * 1.6);
        drawPixelShape(p);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      burstTimeouts.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', resize);
    };
  }, [stars]);

  if (stars < 2) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 pixelated"
    />
  );
};
