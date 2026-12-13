import { useEffect, useRef } from "react";
import { useSettingsStore } from "@/store/settingsStore";

interface Particle {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  color: string;
}

const COLORS = ["168, 85, 247", "56, 217, 255", "199, 255, 74"];

export function AmbientField() {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let paused = document.hidden;
    let particles: Particle[] = [];

    const seed = () => {
      const count = Math.min(52, Math.floor(width / 30));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.6 + Math.random() * 1.6,
        speed: 4 + Math.random() * 14,
        drift: (Math.random() - 0.5) * 8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.12 + Math.random() * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      }));
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      render(0, true);
    };

    const render = (delta: number, staticFrame = false) => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        if (!staticFrame) {
          particle.y -= (particle.speed * delta) / 1000;
          particle.phase += delta * 0.0006;
          particle.x += (Math.sin(particle.phase) * particle.drift * delta) / 1000;
          if (particle.y < -10) {
            particle.y = height + 10;
            particle.x = Math.random() * width;
          }
          if (particle.x < -10) particle.x = width + 10;
          if (particle.x > width + 10) particle.x = -10;
        }
        context.beginPath();
        context.fillStyle = `rgba(${particle.color}, ${particle.alpha})`;
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();
      }
    };

    let previous = performance.now();
    const loop = (now: number) => {
      const delta = Math.min(50, now - previous);
      previous = now;
      if (!paused) render(delta);
      frame = window.requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      paused = document.hidden;
      previous = performance.now();
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    if (!reducedMotion) {
      frame = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="ambient__canvas" aria-hidden="true" />;
}
