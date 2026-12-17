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
}

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  equipped,
  width = 240,
  height = 240,
  pose = 'idle',
  facing = 1,
  name,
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

      // Subtle arena spotlight backdrop
      const grad = ctx.createRadialGradient(width / 2, height * 0.48, 12, width / 2, height * 0.55, width * 0.55);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
      grad.addColorStop(1, 'rgba(11, 22, 44, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const floorY = height * 0.82;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(width * 0.16, floorY);
      ctx.lineTo(width * 0.84, floorY);
      ctx.stroke();

      const jumpOffset = pose === 'jump' ? Math.abs(Math.sin(t * 3.8)) * 34 : 0;
      const swingTimer = pose === 'smash' ? ((t * 1.4) % 0.6 < 0.24 ? 0.24 - ((t * 1.4) % 0.6) : 0) : 0;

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
        { scale: Math.min(width, height) / 165, showOverheadBars: false }
      );

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [equipped, width, height, pose, facing, name]);

  return <canvas ref={canvasRef} width={width} height={height} className="block mx-auto" />;
};
