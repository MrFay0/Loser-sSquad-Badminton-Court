import { CatalogItem, getRacketDesign } from '../shared/catalog';

export interface RacketRenderOpts {
  isSwinging?: boolean;
  scale?: number;
}

/**
 * Draws a structurally distinct badminton racket in local coordinate space:
 * - Handle base at (0, 2) -> (0, -7.5)
 * - Shaft from (0, -7.5) -> (0, -21.5)
 * - Throat bridge from (0, -20.5) -> (0, -24.5)
 * - Head center at (0, -35), approx rx=10.5, ry=13.5
 */
export function drawStyledRacketGeometry(
  ctx: CanvasRenderingContext2D,
  racket: CatalogItem,
  opts: RacketRenderOpts = {}
): void {
  const design = getRacketDesign(racket);
  const p = racket.primaryColor;
  const s = racket.secondaryColor;
  const a = racket.accentColor;

  const headCy = -35.5;
  const rx = design.headStyle === 'aero_vented' ? 9.4 : design.headStyle === 'iso_weighted' ? 10.8 : 10.2;
  const ry = design.headStyle === 'teardrop_crest' ? 14.2 : 13.4;

  // Glow aura for high-tier or active swing
  if (racket.rarity === 'legendary' || opts.isSwinging) {
    ctx.shadowColor = s;
    ctx.shadowBlur = opts.isSwinging ? 12 : 5;
  }

  // 1. HANDLE & GRIP + POMMEL CAP
  drawHandleAndGrip(ctx, design.gripStyle, p, s, a);

  // 2. SHAFT GEOMETRY
  drawShaft(ctx, design.shaftStyle, p, s, a);

  // 3. THROAT / T-JOINT BRIDGE
  drawThroat(ctx, design.throatStyle, p, s, a, headCy + ry - 1.5);

  // 4. STRING BED & STENCIL (clipped or bounded inside hoop)
  ctx.save();
  ctx.shadowBlur = 0;
  drawStringsAndStencil(ctx, design.stringStyle, headCy, rx * 0.84, ry * 0.85, s, a);
  ctx.restore();

  // 5. FULL OUTER HEAD FRAME & STRUCTURAL ARMOR / WINGS / HORNS
  drawHeadFrame(ctx, design.headStyle, headCy, rx, ry, p, s, a);
}

function drawHandleAndGrip(
  ctx: CanvasRenderingContext2D,
  gripStyle: 'classic_wrap' | 'spiral_ridge' | 'pro_flared',
  p: string,
  s: string,
  a: string
): void {
  ctx.save();
  ctx.lineCap = 'round';

  // Flared butt cap / pommel
  ctx.fillStyle = gripStyle === 'pro_flared' ? s : p;
  ctx.beginPath();
  if (gripStyle === 'pro_flared') {
    ctx.moveTo(-3.4, 3.2);
    ctx.lineTo(3.4, 3.2);
    ctx.lineTo(2.4, 0.2);
    ctx.lineTo(-2.4, 0.2);
    ctx.closePath();
  } else {
    ctx.roundRect(-2.7, 0.5, 5.4, 2.5, 1);
  }
  ctx.fill();

  // Main contoured grip cylinder
  ctx.fillStyle = a;
  ctx.beginPath();
  ctx.roundRect(-2.2, -7.8, 4.4, 8.6, 1.4);
  ctx.fill();

  if (gripStyle === 'spiral_ridge') {
    ctx.strokeStyle = p;
    ctx.lineWidth = 1.05;
    for (let y = -6.5; y <= -0.5; y += 2.1) {
      ctx.beginPath();
      ctx.moveTo(-2.2, y);
      ctx.lineTo(2.2, y + 1.2);
      ctx.stroke();
    }
  } else if (gripStyle === 'pro_flared') {
    ctx.fillStyle = p;
    ctx.fillRect(-2.2, -5.2, 4.4, 2.2);
    ctx.strokeStyle = s;
    ctx.lineWidth = 0.85;
    ctx.strokeRect(-2.2, -7.6, 4.4, 8.2);
  } else {
    ctx.strokeStyle = p;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2.1, -3.5);
    ctx.lineTo(2.1, -3.5);
    ctx.stroke();
  }

  // Front cap cone
  ctx.fillStyle = p;
  ctx.beginPath();
  ctx.moveTo(-2.4, -7.5);
  ctx.lineTo(2.4, -7.5);
  ctx.lineTo(1.5, -10.2);
  ctx.lineTo(-1.5, -10.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShaft(
  ctx: CanvasRenderingContext2D,
  shaftStyle: 'standard' | 'twin_flex' | 'spiral_weave' | 'heavy_taper' | 'blade_rib',
  p: string,
  s: string,
  a: string
): void {
  ctx.save();
  ctx.lineCap = 'round';
  if (shaftStyle === 'twin_flex') {
    ctx.strokeStyle = p;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-1.25, -9.8);
    ctx.lineTo(-1.1, -21.8);
    ctx.moveTo(1.25, -9.8);
    ctx.lineTo(1.1, -21.8);
    ctx.stroke();

    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.arc(0, -15.6, 1.05, 0, Math.PI * 2);
    ctx.fill();
  } else if (shaftStyle === 'spiral_weave') {
    ctx.strokeStyle = p;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -9.8);
    ctx.lineTo(0, -21.8);
    ctx.stroke();

    ctx.strokeStyle = s;
    ctx.lineWidth = 1.1;
    for (let y = -11; y >= -20; y -= 2.8) {
      ctx.beginPath();
      ctx.moveTo(-1.4, y);
      ctx.lineTo(1.4, y - 1.4);
      ctx.stroke();
    }
  } else if (shaftStyle === 'heavy_taper') {
    ctx.fillStyle = p;
    ctx.beginPath();
    ctx.moveTo(-1.9, -9.8);
    ctx.lineTo(1.9, -9.8);
    ctx.lineTo(1.15, -21.8);
    ctx.lineTo(-1.15, -21.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = a;
    ctx.fillRect(-1.4, -16, 2.8, 1.4);
  } else if (shaftStyle === 'blade_rib') {
    ctx.fillStyle = p;
    ctx.beginPath();
    ctx.moveTo(-2.1, -13);
    ctx.lineTo(-0.9, -21.8);
    ctx.lineTo(0.9, -21.8);
    ctx.lineTo(2.1, -13);
    ctx.lineTo(1.4, -9.8);
    ctx.lineTo(-1.4, -9.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = s;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.lineTo(0, -21.5);
    ctx.stroke();
  } else {
    ctx.strokeStyle = p;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -9.8);
    ctx.lineTo(0, -21.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawThroat(
  ctx: CanvasRenderingContext2D,
  throatStyle: 'classic_t' | 'y_fork' | 'twin_truss' | 'winged_guard' | 'diamond_core',
  p: string,
  s: string,
  a: string,
  baseY: number
): void {
  ctx.save();
  if (throatStyle === 'y_fork') {
    ctx.strokeStyle = s;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -20.5);
    ctx.lineTo(-4.8, baseY - 0.5);
    ctx.moveTo(0, -20.5);
    ctx.lineTo(4.8, baseY - 0.5);
    ctx.stroke();
  } else if (throatStyle === 'twin_truss') {
    ctx.strokeStyle = p;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20.2);
    ctx.lineTo(-5.2, baseY);
    ctx.moveTo(0, -20.2);
    ctx.lineTo(5.2, baseY);
    ctx.moveTo(-4, baseY - 1.8);
    ctx.lineTo(4, baseY - 1.8);
    ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.arc(0, baseY - 2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (throatStyle === 'winged_guard') {
    ctx.fillStyle = p;
    ctx.beginPath();
    ctx.moveTo(-7.2, baseY - 2);
    ctx.lineTo(-1.8, -20);
    ctx.lineTo(1.8, -20);
    ctx.lineTo(7.2, baseY - 2);
    ctx.lineTo(4.6, baseY + 1);
    ctx.lineTo(-4.6, baseY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = s;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (throatStyle === 'diamond_core') {
    ctx.strokeStyle = s;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, -19.8);
    ctx.lineTo(-5, baseY);
    ctx.moveTo(0, -19.8);
    ctx.lineTo(5, baseY);
    ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(0, baseY - 4.8);
    ctx.lineTo(3, baseY - 1.6);
    ctx.lineTo(0, baseY + 1.4);
    ctx.lineTo(-3, baseY - 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = p;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  } else {
    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.roundRect(-3.6, baseY - 2.6, 7.2, 3.6, 1.2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStringsAndStencil(
  ctx: CanvasRenderingContext2D,
  stringStyle: 'classic' | 'sweetspot_stencil' | 'power_fan' | 'dual_cross' | 'lightning_stencil',
  cy: number,
  rx: number,
  ry: number,
  s: string,
  a: string
): void {
  ctx.strokeStyle = a;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 0.7;

  if (stringStyle === 'power_fan') {
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 1.6, cy + ry * 0.95);
      ctx.lineTo(i * 2.55, cy - ry * 0.92);
      ctx.stroke();
    }
    for (let y = cy - ry * 0.75; y <= cy + ry * 0.75; y += 3) {
      const w = Math.sqrt(Math.max(0.1, 1 - Math.pow((y - cy) / ry, 2))) * rx;
      ctx.beginPath();
      ctx.moveTo(-w, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else {
    for (let gx = -rx * 0.8; gx <= rx * 0.8; gx += 2.7) {
      const h = Math.sqrt(Math.max(0.1, 1 - Math.pow(gx / rx, 2))) * ry;
      ctx.beginPath();
      ctx.moveTo(gx, cy - h);
      ctx.lineTo(gx, cy + h);
      ctx.stroke();
    }
    for (let gy = -ry * 0.8; gy <= ry * 0.8; gy += 2.9) {
      const w = Math.sqrt(Math.max(0.1, 1 - Math.pow(gy / ry, 2))) * rx;
      ctx.beginPath();
      ctx.moveTo(-w, cy + gy);
      ctx.lineTo(w, cy + gy);
      ctx.stroke();
    }
  }

  // Optional centerpiece stencil emblem
  if (stringStyle === 'sweetspot_stencil') {
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = s;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, cy - 5);
    ctx.lineTo(4.4, cy);
    ctx.lineTo(0, cy + 5);
    ctx.lineTo(-4.4, cy);
    ctx.closePath();
    ctx.stroke();
  } else if (stringStyle === 'dual_cross') {
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = s;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-3.8, cy - 4.2);
    ctx.lineTo(3.8, cy + 4.2);
    ctx.moveTo(3.8, cy - 4.2);
    ctx.lineTo(-3.8, cy + 4.2);
    ctx.stroke();
  } else if (stringStyle === 'lightning_stencil') {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.moveTo(1.8, cy - 6.2);
    ctx.lineTo(-3.2, cy + 0.3);
    ctx.lineTo(0.4, cy + 0.3);
    ctx.lineTo(-1.8, cy + 6.4);
    ctx.lineTo(3.4, cy - 0.5);
    ctx.lineTo(-0.2, cy - 0.5);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHeadFrame(
  ctx: CanvasRenderingContext2D,
  headStyle: string,
  cy: number,
  rx: number,
  ry: number,
  p: string,
  s: string,
  a: string
): void {
  ctx.save();
  ctx.strokeStyle = s;
  ctx.lineWidth = 2.6;

  if (headStyle === 'iso_weighted') {
    ctx.beginPath();
    ctx.roundRect(-rx, cy - ry, rx * 2, ry * 2, [7.2, 7.2, 9.5, 9.5]);
    ctx.stroke();
    // Side tungsten armor plates at 3 & 9 o'clock
    ctx.fillStyle = a;
    ctx.fillRect(-rx - 1.5, cy - 4.5, 2.4, 9);
    ctx.fillRect(rx - 0.9, cy - 4.5, 2.4, 9);
  } else if (headStyle === 'box_armor') {
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.55, cy - ry);
    ctx.lineTo(rx * 0.55, cy - ry);
    ctx.lineTo(rx, cy - ry * 0.45);
    ctx.lineTo(rx, cy + ry * 0.52);
    ctx.lineTo(rx * 0.42, cy + ry);
    ctx.lineTo(-rx * 0.42, cy + ry);
    ctx.lineTo(-rx, cy + ry * 0.52);
    ctx.lineTo(-rx, cy - ry * 0.45);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = p;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (headStyle === 'hex_cyber') {
    ctx.beginPath();
    ctx.moveTo(0, cy - ry - 0.8);
    ctx.lineTo(rx, cy - ry * 0.48);
    ctx.lineTo(rx * 0.95, cy + ry * 0.5);
    ctx.lineTo(0, cy + ry);
    ctx.lineTo(-rx * 0.95, cy + ry * 0.5);
    ctx.lineTo(-rx, cy - ry * 0.48);
    ctx.closePath();
    ctx.stroke();
    // Cyber node dots at vertices
    ctx.fillStyle = a;
    for (const [vx, vy] of [
      [-rx, cy - ry * 0.48],
      [rx, cy - ry * 0.48],
      [0, cy - ry - 0.8],
    ]) {
      ctx.beginPath();
      ctx.arc(vx, vy, 1.45, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (headStyle === 'aero_vented') {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Aero speed vents & slash trim
    ctx.strokeStyle = a;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx + 2.1, ry - 1.5, 0, -0.45, 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, cy, rx + 2.1, ry - 1.5, 0, Math.PI - 0.45, Math.PI + 0.45);
    ctx.stroke();
  } else if (headStyle === 'teardrop_crest') {
    ctx.beginPath();
    ctx.moveTo(0, cy - ry);
    ctx.bezierCurveTo(rx * 1.15, cy - ry * 0.95, rx * 1.05, cy + ry * 0.25, rx * 0.35, cy + ry);
    ctx.lineTo(-rx * 0.35, cy + ry);
    ctx.bezierCurveTo(-rx * 1.05, cy + ry * 0.25, -rx * 1.15, cy - ry * 0.95, 0, cy - ry);
    ctx.closePath();
    ctx.stroke();
    // Crown apex bumper
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(-4, cy - ry + 0.5);
    ctx.lineTo(0, cy - ry - 2.6);
    ctx.lineTo(4, cy - ry + 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (headStyle === 'phoenix_wing') {
    ctx.beginPath();
    ctx.ellipse(0, cy, rx * 0.95, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Swept outer flame-wing fins on both sides
    ctx.fillStyle = a;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * rx * 0.92, cy - 3);
      ctx.lineTo(dir * (rx + 4.4), cy - 9.5);
      ctx.lineTo(dir * (rx + 2.1), cy - 1.5);
      ctx.lineTo(dir * (rx + 3.8), cy + 3.5);
      ctx.lineTo(dir * rx * 0.85, cy + 5.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (headStyle === 'dragon_claw') {
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-rx, cy - ry, rx * 2, ry * 2, [9, 9, 6, 6]);
    ctx.stroke();
    // Dual apex horns & fang claws
    ctx.fillStyle = a;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 3.5, cy - ry);
      ctx.lineTo(dir * 7.8, cy - ry - 4.4);
      ctx.lineTo(dir * 8.6, cy - ry + 1.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dir * rx, cy - 2);
      ctx.lineTo(dir * (rx + 3.4), cy - 5);
      ctx.lineTo(dir * rx, cy + 2);
      ctx.closePath();
      ctx.fill();
    }
  } else if (headStyle === 'lightning_split') {
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx * 0.98, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Angular bolt fins sticking out of 2 & 8 o'clock
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(-rx + 1, cy - 6);
    ctx.lineTo(-rx - 4, cy - 11);
    ctx.lineTo(-rx - 0.5, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx - 1, cy + 4);
    ctx.lineTo(rx + 4, cy + 9);
    ctx.lineTo(rx + 0.5, cy);
    ctx.closePath();
    ctx.fill();
  } else if (headStyle === 'sovereign_halo') {
    // Double championship hoop + jewel apex
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = a;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx + 2.5, ry + 2.2, 0, -Math.PI * 0.78, Math.PI * 0.78);
    ctx.stroke();

    ctx.fillStyle = p;
    ctx.beginPath();
    ctx.moveTo(-3.4, cy - ry - 0.5);
    ctx.lineTo(0, cy - ry - 4.8);
    ctx.lineTo(3.4, cy - ry - 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.arc(0, cy - ry - 2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // classic_oval
    ctx.beginPath();
    ctx.ellipse(0, cy, rx * 0.96, ry * 0.97, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = p;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx * 0.96, ry * 0.97, 0, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.stroke();
  }

  ctx.restore();
}
