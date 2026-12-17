import React, { useEffect, useRef } from 'react';
import { EquippedLoadout } from '../shared/catalog';
import { drawDetailedFighter } from '../game/characterRenderer';

interface CharacterPreviewCanvasProps {
  equipped: EquippedLoadout;
  width?: number;
  height?: number;
  pose?: 'idle' | 'smash' | 'jump';
  facing?: 1 | -1;
  name?: string;
  podium?: boolean;
  className?: string;
}

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  equipped,
  width = 240,
  height = 240,
  pose = 'idle',
  facing = 1,
  name,
  podium = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      // Floodlight stadium volumetric backdrop
      const grad = ctx.createRadialGradient(
        width / 2,
        height * 0.44,
        12,
        width / 2,
        height * 0.54,
        width * 0.58
      );
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.24)');
      grad.addColorStop(0.55, 'rgba(14, 165, 233, 0.08)');
      grad.addColorStop(1, 'rgba(7, 13, 25, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const floorY = height * 0.83;

      if (podium) {
        // PUBG-style glowing circular tactical podium pedestal
        ctx.save();
        const pedGrad = ctx.createLinearGradient(0, floorY - 6, 0, floorY + 14);
        pedGrad.addColorStop(0, 'rgba(30, 41, 59, 0.9)');
        pedGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
        ctx.fillStyle = pedGrad;
        ctx.beginPath();
        ctx.ellipse(width / 2, floorY + 4, width * 0.28, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(width / 2, floorY + 2, width * 0.28, 11, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(width / 2, floorY + 2, width * 0.34, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(width * 0.16, floorY);
        ctx.lineTo(width * 0.84, floorY);
        ctx.stroke();
      }

      const jumpOffset = pose === 'jump' ? Math.abs(Math.sin(t * 3.8)) * 34 : 0;
      const swingTimer =
        pose === 'smash' ? ((t * 1.4) % 0.6 < 0.24 ? 0.24 - ((t * 1.4) % 0.6) : 0) : 0;

      drawDetailedFighter(
        ctx,
        {
          x: width / 2,
          y: floorY - jumpOffset,
          vx: pose === 'idle' ? 0 : 120,
          vy: 0,
          grounded: jumpOffset < 2,
          facing,
          swingTimer,
          dashTimer: 0,
          power: pose === 'smash' ? 100 : 0,
          runDist: pose === 'idle' ? 0 : t * 180,
          equipped,
          name,
        },
        t,
        { scale: Math.min(width, height) / 155, showOverheadBars: false }
      );

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [equipped, width, height, pose, facing, name, podium]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block mx-auto max-h-full max-w-full w-auto h-auto object-contain ${className}`}
    />
  );
};
