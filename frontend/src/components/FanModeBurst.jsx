import { useEffect, useRef } from 'react';

const PARTICLE_COUNT = 520;
const DURATION = 2700;

export default function FanModeBurst({ active, onComplete }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      const reducedTimer = window.setTimeout(onComplete, 650);
      return () => window.clearTimeout(reducedTimer);
    }

    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { alpha: true });
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      context.clearRect(0, 0, width, height);

      const glow = context.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.62);
      glow.addColorStop(0, 'rgba(234, 255, 0, 0.34)');
      glow.addColorStop(0.35, 'rgba(234, 255, 0, 0.08)');
      glow.addColorStop(1, 'rgba(234, 255, 0, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      for (let index = 0; index < PARTICLE_COUNT; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.pow(Math.random(), 0.72) * Math.max(width, height) * 0.72;
        const x = width / 2 + Math.cos(angle) * distance;
        const y = height / 2 + Math.sin(angle) * distance * 0.72;
        const size = 0.55 + Math.random() * 1.85;
        const alpha = 0.28 + Math.random() * 0.72;
        context.beginPath();
        context.fillStyle = `rgba(235, 255, 0, ${alpha})`;
        context.arc(x, y, size, 0, Math.PI * 2);
        context.fill();
      }
    };

    resize();
    window.addEventListener('resize', resize);
    const completionTimer = window.setTimeout(onComplete, DURATION);

    return () => {
      window.removeEventListener('resize', resize);
      window.clearTimeout(completionTimer);
    };
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <div className="fan-burst" aria-hidden="true">
      <canvas ref={canvasRef} />
      <div className="fan-burst__title">FAN MODE</div>
    </div>
  );
}
