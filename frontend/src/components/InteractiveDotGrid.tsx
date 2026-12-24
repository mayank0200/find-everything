"use client";

import React, { useEffect, useRef } from "react";
import { useApp } from "./Providers";

interface DotState {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  r: number;
  alpha: number;
}

/**
 * Refined small interactive dot grid background.
 * - Adapts automatically to Dark (white small dots) & Light (black small dots) theme.
 * - Subtle gentle lift upward & tiny enlargement on cursor proximity.
 * - Never overlaps opaque photos or cards.
 */
export function InteractiveDotGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useApp();
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const spacing = 26;
    const baseRadius = 0.95; // crisp, fine small dots
    const influenceRadius = 115;
    const liftHeight = 9; // subtle upward lift

    const pointer = { x: -9999, y: -9999, active: false };
    let dots: DotState[] = [];
    let rafId = 0;

    const buildGrid = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const offsetX = (width % spacing) / 2 || spacing / 2;
      const offsetY = (height % spacing) / 2 || spacing / 2;
      for (let y = offsetY; y < height + spacing; y += spacing) {
        for (let x = offsetX; x < width + spacing; x += spacing) {
          dots.push({
            baseX: x,
            baseY: y,
            x,
            y,
            r: baseRadius,
            alpha: 0.24,
          });
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = themeRef.current === "dark";
      const rgb = isDark ? "255, 255, 255" : "23, 23, 23";

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let targetX = d.baseX;
        let targetY = d.baseY;
        let targetR = baseRadius;
        let targetAlpha = isDark ? 0.24 : 0.2;

        if (!prefersReduced && pointer.active) {
          const dx = d.baseX - pointer.x;
          const dy = d.baseY - pointer.y;
          const dist = Math.hypot(dx, dy);

          if (dist < influenceRadius) {
            const t = 1 - dist / influenceRadius;
            const ease = t * t * (3 - 2 * t);

            // Subtle upward lift & gentle size bump ("thoda hi bade karo jada nahi")
            targetY = d.baseY - ease * liftHeight;
            targetX = d.baseX + (dist > 0 ? (dx / dist) * ease * 2.0 : 0);
            targetR = baseRadius + ease * 0.85;
            targetAlpha = (isDark ? 0.24 : 0.2) + ease * 0.52;
          }
        }

        d.x += (targetX - d.x) * 0.16;
        d.y += (targetY - d.y) * 0.16;
        d.r += (targetR - d.r) * 0.16;
        d.alpha += (targetAlpha - d.alpha) * 0.16;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${d.alpha.toFixed(3)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      pointer.x = t.clientX;
      pointer.y = t.clientY;
      pointer.active = true;
    };

    const onLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    };

    buildGrid();
    draw();

    window.addEventListener("resize", buildGrid);
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", buildGrid);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
