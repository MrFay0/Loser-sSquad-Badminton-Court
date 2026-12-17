import { EquippedLoadout, getCatalogItem } from '../shared/catalog';
import { FLOOR_Y } from '../shared/gamePhysics';

export interface CharacterRenderState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  facing: 1 | -1;
  swingTimer: number;
  swingKind?: string;
  dashTimer: number;
  power: number;
  stamina?: number;
  hitFlash?: number;
  squashX?: number;
  squashY?: number;
  runDist: number;
  equipped: EquippedLoadout;
  name?: string;
  isLocal?: boolean;
}

export function drawDetailedFighter(
  ctx: CanvasRenderingContext2D,
  fighter: CharacterRenderState,
  timeSec: number,
  options?: { showOverheadBars?: boolean; scale?: number }
): void {
  const scale = options?.scale ?? 1;
  const archetype = getCatalogItem(fighter.equipped.archetypeId);
  const jersey = getCatalogItem(fighter.equipped.jerseyId);
  const headgear = getCatalogItem(fighter.equipped.headgearId);
  const racket = getCatalogItem(fighter.equipped.racketId);
  const shoes = getCatalogItem(fighter.equipped.shoesId);

  const skin = fighter.equipped.skinTone || '#e8b490';
  const hair = fighter.equipped.hairColor || '#111827';
  const facing = fighter.facing;
  const stridePhase = fighter.runDist * 0.085;
  const breathing = fighter.grounded ? Math.sin(timeSec * 4.5 + (facing === 1 ? 0 : 1.5)) * 1.4 : 0;
  const sx = fighter.squashX ?? 1;
  const sy = fighter.squashY ?? 1;

  // Ground shadow
  const airHeight = Math.max(0, FLOOR_Y - fighter.y);
  const shadowScale = Math.max(0.42, 1 - airHeight / 260);
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, fighter.y + 3 * scale, 22 * shadowScale * scale, 6 * shadowScale * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Power aura ring when Super Smash is charged
  if (fighter.power >= 100) {
    ctx.save();
    const pulse = 1 + Math.sin(timeSec * 8) * 0.08;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.6 * scale;
    ctx.beginPath();
    ctx.ellipse(fighter.x, fighter.y - 36 * scale, 34 * pulse * scale, 42 * pulse * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Dash speed afterimage
  if (fighter.dashTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = jersey.accentColor;
    ctx.beginPath();
    ctx.roundRect(fighter.x - facing * 22 * scale - 14 * scale, fighter.y - 68 * scale, 28 * scale, 56 * scale, 10 * scale);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(facing * sx * scale, sy * scale);

  // Subtle lean based on velocity
  const lean = Math.max(-0.18, Math.min(0.2, (fighter.vx * facing) / 1400));
  ctx.rotate(lean);

  // Articulated legs + knee pads + custom shoes
  const legA = fighter.grounded ? Math.sin(stridePhase) * 11 : -8;
  const legB = fighter.grounded ? -Math.sin(stridePhase) * 11 : 9;

  const drawLeg = (hipX: number, footOffsetX: number, liftY: number, darken: boolean) => {
    const kneeX = hipX + footOffsetX * 0.52 + 3;
    const kneeY = -18 + liftY * 0.5;
    const ankleX = hipX + footOffsetX;
    const ankleY = -5 + liftY;

    // Thigh / shorts cuff
    ctx.strokeStyle = darken ? '#0f172a' : '#1e293b';
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, -32);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();

    // Shin
    ctx.strokeStyle = skin;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(ankleX, ankleY);
    ctx.stroke();

    // Athletic sock + knee guard
    ctx.strokeStyle = jersey.secondaryColor;
    ctx.lineWidth = 6.6;
    ctx.beginPath();
    ctx.moveTo(kneeX + (ankleX - kneeX) * 0.55, kneeY + (ankleY - kneeY) * 0.55);
    ctx.lineTo(ankleX, ankleY);
    ctx.stroke();

    // Shoe silhouette
    ctx.fillStyle = shoes.primaryColor;
    ctx.strokeStyle = shoes.secondaryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(ankleX - 5, ankleY - 2, 16, 7, [2, 5, 2, 2]);
    ctx.fill();
    ctx.stroke();
    // Shoe accent sole
    ctx.fillStyle = shoes.accentColor;
    ctx.fillRect(ankleX - 5, ankleY + 3.2, 16, 2);
  };

  // Back leg & front leg
  drawLeg(-4, legB, fighter.grounded ? Math.max(0, -Math.cos(stridePhase) * 3) : -4, true);
  drawLeg(5, legA, fighter.grounded ? Math.max(0, Math.cos(stridePhase) * 3) : -2, false);

  // Shorts
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(-12, -37, 25, 13, 4);
  ctx.fill();
  ctx.fillStyle = jersey.accentColor;
  ctx.fillRect(8, -36, 3, 11);

  // Back non-racket balance arm
  ctx.strokeStyle = skin;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -58 + breathing);
  ctx.lineTo(-18, -46 + breathing + Math.sin(stridePhase) * 3);
  ctx.stroke();

  // Torso / Layered Jersey
  const torsoW = archetype.id === 'arch_tariq' ? 28 : 24;
  const torsoX = -torsoW / 2;
  const torsoY = -63 + breathing;
  ctx.fillStyle = jersey.primaryColor;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(torsoX, torsoY, torsoW, 29, 6);
  ctx.fill();
  ctx.stroke();

  // Jersey pattern detail (chest chevron / stripes)
  if (jersey.id === 'jersey_tiger') {
    ctx.fillStyle = jersey.secondaryColor;
    ctx.fillRect(torsoX + 2, torsoY + 6, torsoW - 4, 3);
    ctx.fillRect(torsoX + 4, torsoY + 13, torsoW - 8, 3);
    ctx.fillRect(torsoX + 3, torsoY + 20, torsoW - 6, 3);
  } else {
    ctx.fillStyle = jersey.accentColor;
    ctx.beginPath();
    ctx.moveTo(torsoX, torsoY + 9);
    ctx.lineTo(torsoX + torsoW, torsoY + 4);
    ctx.lineTo(torsoX + torsoW, torsoY + 10);
    ctx.lineTo(torsoX, torsoY + 15);
    ctx.closePath();
    ctx.fill();
  }

  // Collar + Neck
  ctx.fillStyle = jersey.secondaryColor;
  ctx.fillRect(-5, torsoY - 2, 10, 4);
  ctx.fillStyle = skin;
  ctx.fillRect(-4, torsoY - 6, 8, 6);

  // Head
  const headX = 1;
  const headY = -77 + breathing;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();

  // Hair styles by archetype
  ctx.fillStyle = hair;
  if (archetype.id === 'arch_nadia') {
    // Sleek bangs + swinging ponytail
    ctx.beginPath();
    ctx.arc(headX - 1, headY - 3, 13.5, Math.PI * 0.95, Math.PI * 2.08);
    ctx.fill();
    const sway = Math.sin(timeSec * 6 + fighter.runDist * 0.05) * 4;
    ctx.beginPath();
    ctx.moveTo(headX - 11, headY - 4);
    ctx.quadraticCurveTo(headX - 24, headY + 2 + sway, headX - 21, headY + 16 + sway);
    ctx.quadraticCurveTo(headX - 14, headY + 10 + sway, headX - 9, headY + 2);
    ctx.fill();
  } else if (archetype.id === 'arch_tariq') {
    // Sharp flat-top fade
    ctx.beginPath();
    ctx.roundRect(headX - 13, headY - 16, 26, 9, 3);
    ctx.fill();
  } else if (archetype.id === 'arch_zayed') {
    // Wind-swept pro spikes
    ctx.beginPath();
    ctx.moveTo(headX - 13, headY - 2);
    ctx.lineTo(headX - 18, headY - 14);
    ctx.lineTo(headX - 6, headY - 13);
    ctx.lineTo(headX - 2, headY - 20);
    ctx.lineTo(headX + 6, headY - 13);
    ctx.lineTo(headX + 14, headY - 16);
    ctx.lineTo(headX + 13, headY - 3);
    ctx.closePath();
    ctx.fill();
  } else {
    // Classic spiked hair
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 13.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 7, headY - 14);
    ctx.lineTo(headX - 1, headY - 21);
    ctx.lineTo(headX + 5, headY - 14);
    ctx.lineTo(headX + 11, headY - 17);
    ctx.lineTo(headX + 12, headY - 6);
    ctx.closePath();
    ctx.fill();
  }

  // Expressive Eyes & Brow
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(headX + 6.5, headY - 1, 2.1, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 7.2, headY - 1.8, 0.8, 0, Math.PI * 2);
  ctx.fill();
  // Focused eyebrow
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(headX + 3.5, headY - 5.2);
  ctx.lineTo(headX + 9.5, fighter.swingTimer > 0 || fighter.power >= 100 ? headY - 3.6 : headY - 5.2);
  ctx.stroke();

  // Headgear
  if (headgear.id === 'head_sweatband' || headgear.id === 'head_ninja') {
    ctx.fillStyle = headgear.primaryColor;
    ctx.fillRect(headX - 13, headY - 9, 26, 4.5);
    if (headgear.id === 'head_ninja') {
      const ribbonWave = Math.sin(timeSec * 9 + fighter.runDist * 0.08) * 5;
      ctx.strokeStyle = headgear.secondaryColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(headX - 13, headY - 7);
      ctx.quadraticCurveTo(headX - 24, headY - 9 + ribbonWave, headX - 31, headY - 2 + ribbonWave);
      ctx.stroke();
    }
  } else if (headgear.id === 'head_visor') {
    ctx.fillStyle = headgear.primaryColor;
    ctx.fillRect(headX - 13, headY - 11, 26, 5);
    ctx.fillStyle = headgear.accentColor;
    ctx.beginPath();
    ctx.moveTo(headX + 9, headY - 8);
    ctx.lineTo(headX + 22, headY - 5);
    ctx.lineTo(headX + 9, headY - 5);
    ctx.closePath();
    ctx.fill();
  } else if (headgear.id === 'head_shades') {
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = headgear.secondaryColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(headX + 2, headY - 4, 12, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(headX - 10, headY - 3, 13, 2);
  } else if (headgear.id === 'head_crown') {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(headX - 10, headY - 11);
    ctx.lineTo(headX - 11, headY - 21);
    ctx.lineTo(headX - 4, headY - 15);
    ctx.lineTo(headX + 1, headY - 23);
    ctx.lineTo(headX + 6, headY - 15);
    ctx.lineTo(headX + 12, headY - 20);
    ctx.lineTo(headX + 10, headY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Racket Arm + Detailed Racket
  const swingProgress = fighter.swingTimer > 0 ? 1 - fighter.swingTimer / 0.24 : 0;
  const armAngle =
    fighter.swingTimer > 0
      ? -1.45 + swingProgress * 2.55
      : -0.32 + Math.sin(timeSec * 5) * 0.06;

  ctx.save();
  ctx.translate(6, torsoY + 6);
  ctx.rotate(armAngle);

  // Upper + lower arm
  ctx.strokeStyle = skin;
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(15, -4);
  ctx.stroke();

  // Wristband
  ctx.strokeStyle = jersey.accentColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(12, -3.2);
  ctx.lineTo(16, -4.2);
  ctx.stroke();

  // Racket Handle & Shaft
  ctx.strokeStyle = racket.primaryColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(15, -4);
  ctx.lineTo(34, -14);
  ctx.stroke();

  // Racket Frame Head
  ctx.save();
  ctx.translate(42, -18);
  ctx.rotate(-0.45);

  if (racket.rarity === 'legendary' || fighter.swingTimer > 0) {
    ctx.shadowColor = racket.secondaryColor;
    ctx.shadowBlur = fighter.swingTimer > 0 ? 10 : 4;
  }

  ctx.strokeStyle = racket.secondaryColor;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 13, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Racket Strings grid
  ctx.shadowBlur = 0;
  ctx.strokeStyle = racket.accentColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 0.8;
  for (let gx = -6; gx <= 6; gx += 4) {
    ctx.beginPath();
    ctx.moveTo(gx, -10);
    ctx.lineTo(gx, 10);
    ctx.stroke();
  }
  for (let gy = -8; gy <= 8; gy += 4) {
    ctx.beginPath();
    ctx.moveTo(-8, gy);
    ctx.lineTo(8, gy);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Hit flash tint
  if ((fighter.hitFlash ?? 0) > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(0, -45, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Diegetic stamina bar + name tag
  if (options?.showOverheadBars) {
    ctx.save();
    if (fighter.name) {
      ctx.font = '700 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      const w = Math.max(54, ctx.measureText(fighter.name).width + 14);
      ctx.beginPath();
      ctx.roundRect(fighter.x - w / 2, fighter.y - 110, w, 17, 5);
      ctx.fill();
      ctx.fillStyle = fighter.isLocal ? '#34d399' : '#f8fafc';
      ctx.fillText(fighter.name, fighter.x, fighter.y - 98);
    }

    if (typeof fighter.stamina === 'number') {
      const bw = 42;
      const bx = fighter.x - bw / 2;
      const by = fighter.y + 11;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = fighter.stamina > 30 ? '#34d399' : '#ef4444';
      ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, fighter.stamina / 100)), 4);
    }
    ctx.restore();
  }
}
