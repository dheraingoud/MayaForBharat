"use client";
// Drifting terracotta blobs over a faint grid; still when motion is reduced.
import { useEffect, useRef } from "react";

const GRID = 100;

export function ShaderBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const blobs = Array.from({ length: 6 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0004,
      vy: (Math.random() - 0.5) * 0.0004,
      radius: Math.random() * 150 + 100,
      alpha: Math.random() * 0.12 + 0.05,
    }));
    let frame = 0;

    const draw = () => {
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      for (const blob of blobs) {
        if (blob.x < 0 || blob.x > 1) blob.vx *= -1;
        if (blob.y < 0 || blob.y > 1) blob.vy *= -1;
        blob.x += blob.vx;
        blob.y += blob.vy;
        const x = blob.x * width;
        const y = blob.y * height;
        const glow = context.createRadialGradient(x, y, 0, x, y, blob.radius);
        glow.addColorStop(0, `rgba(232, 96, 26, ${blob.alpha})`);
        glow.addColorStop(1, "rgba(232, 96, 26, 0)");
        context.fillStyle = glow;
        context.fillRect(x - blob.radius, y - blob.radius, blob.radius * 2, blob.radius * 2);
      }
      context.strokeStyle = "rgba(128, 120, 110, 0.07)";
      context.beginPath();
      for (let x = 0; x < width; x += GRID) context.rect(x, 0, 0, height);
      for (let y = 0; y < height; y += GRID) context.rect(0, y, width, 0);
      context.stroke();
      if (!still) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      cancelAnimationFrame(frame);
      draw();
    };

    resize();
    addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 -z-10" />;
}
