const MUTE_KEY = 'fluentup_sfx_muted';

export function isCelebrationMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setCelebrationMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => undefined);
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'triangle'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playCelebrationSound(variant: 'quiz' | 'level'): void {
  if (isCelebrationMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;

  if (variant === 'quiz') {
    // Crisp uplifting major arpeggio: C5 - E5 - G5 - C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(ctx, freq, now + idx * 0.095, 0.42, 0.14, 'triangle');
      playTone(ctx, freq * 2, now + idx * 0.095, 0.25, 0.035, 'sine');
    });
    return;
  }

  // Grand fanfare for finishing a full course level / earning a certificate
  const melody: [number, number, number][] = [
    [523.25, 0.0, 0.26], // C5
    [659.25, 0.11, 0.26], // E5
    [783.99, 0.22, 0.28], // G5
    [1046.5, 0.34, 0.55], // C6
    [783.99, 0.52, 0.24], // G5
    [1046.5, 0.64, 0.95], // C6
  ];
  melody.forEach(([freq, delay, dur]) => {
    playTone(ctx, freq, now + delay, dur, 0.15, 'triangle');
    playTone(ctx, freq * 1.5, now + delay, dur * 0.7, 0.035, 'sine');
  });

  // Warm final major chord shimmer
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq) => {
    playTone(ctx, freq, now + 0.64, 1.1, 0.055, 'sine');
  });
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'rect' | 'circle' | 'ribbon';
  alpha: number;
  drag: number;
  gravity: number;
  wobble: number;
  wobbleSpeed: number;
}

const COLORS = [
  '#0F6A6E', // Deep Ocean Teal
  '#1E7580', // Slate Teal
  '#2A9D8F', // Calm Seafoam
  '#64CBBF', // Soft Mint
  '#E49752', // Warm Amber
  '#E9C46A', // Soft Gold
  '#A3C4BC', // Mist Sage
  '#FAF9F6', // Warm Ivory
];

export function fireConfetti(variant: 'quiz' | 'level'): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const existing = document.getElementById('fluentup-confetti-canvas');
  if (existing) existing.remove();

  const canvas = document.createElement('canvas');
  canvas.id = 'fluentup-confetti-canvas';
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = window.innerWidth;
  let height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const particles: ConfettiParticle[] = [];

  const spawnBurst = (originX: number, originY: number, count: number, spreadRad: number, baseAngle: number, speedMin: number, speedMax: number) => {
    const shapes: ConfettiParticle['shape'][] = ['rect', 'ribbon', 'circle'];
    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * spreadRad;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        alpha: 1,
        drag: 0.985 - Math.random() * 0.01,
        gravity: 0.28 + Math.random() * 0.14,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.06 + Math.random() * 0.08,
      });
    }
  };

  if (variant === 'quiz') {
    spawnBurst(width * 0.18, height * 0.72, 48, 0.95, -Math.PI * 0.36, 9, 17);
    spawnBurst(width * 0.82, height * 0.72, 48, 0.95, -Math.PI * 0.64, 9, 17);
  } else {
    // Grand multi-wave burst for completing a full CEFR level
    spawnBurst(width * 0.15, height * 0.75, 65, 1.0, -Math.PI * 0.35, 11, 20);
    spawnBurst(width * 0.85, height * 0.75, 65, 1.0, -Math.PI * 0.65, 11, 20);
    spawnBurst(width * 0.5, height * 0.22, 60, Math.PI * 1.4, Math.PI * 0.5, 4, 11);

    window.setTimeout(() => {
      if (!document.body.contains(canvas)) return;
      spawnBurst(width * 0.28, height * 0.35, 40, Math.PI * 0.9, -Math.PI * 0.5, 6, 13);
      spawnBurst(width * 0.72, height * 0.35, 40, Math.PI * 0.9, -Math.PI * 0.5, 6, 13);
    }, 520);
  }

  const maxDuration = variant === 'level' ? 4600 : 3200;
  const start = performance.now();
  let rafId = 0;

  const onResize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  window.addEventListener('resize', onResize);

  const tick = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.wobble += p.wobbleSpeed;
      p.x += p.vx + Math.sin(p.wobble) * 0.9;
      p.y += p.vy;
      p.rotation += p.vRot;

      if (elapsed > maxDuration - 1100) {
        p.alpha = Math.max(0, (maxDuration - elapsed) / 1100);
      }

      if (p.y > height + 40 || p.alpha <= 0.01) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.size * 0.85, -p.size * 0.28, p.size * 1.7, p.size * 0.56);
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      }
      ctx.restore();
    }

    if (particles.length > 0 && elapsed < maxDuration) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      window.removeEventListener('resize', onResize);
      canvas.remove();
    }
  };

  rafId = window.requestAnimationFrame(tick);

  // Safety cleanup fallback
  window.setTimeout(() => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    canvas.remove();
  }, maxDuration + 400);
}

export function triggerCelebration(variant: 'quiz' | 'level'): void {
  fireConfetti(variant);
  playCelebrationSound(variant);
}
