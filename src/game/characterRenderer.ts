import {
  BodyBuildId,
  EquippedLoadout,
  FacialHairId,
  FrameShape,
  HairStyleId,
  HeadgearStyle,
  JerseyPattern,
  SleeveStyleId,
  getCatalogItem,
  getDefaultHairStyleForArchetype,
} from '../shared/catalog';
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

function adjustHexColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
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
  const skinShadow = adjustHexColor(skin, -28);
  const skinDeep = adjustHexColor(skin, -46);
  const skinHighlight = adjustHexColor(skin, 20);
  const hair = fighter.equipped.hairColor || '#111827';
  const hairHighlight = adjustHexColor(hair, 32);
  const eyeColor = fighter.equipped.eyeColor || '#1e293b';

  const hairStyle: HairStyleId =
    fighter.equipped.hairStyle ?? getDefaultHairStyleForArchetype(archetype.id);
  const facialHair: FacialHairId = fighter.equipped.facialHair ?? 'none';
  const bodyBuild: BodyBuildId =
    fighter.equipped.bodyBuild ?? (archetype.id === 'arch_tariq' ? 'broad' : 'athletic');
  const sleeveStyle: SleeveStyleId = fighter.equipped.sleeveStyle ?? 'wrist_tape';

  const facing = fighter.facing;
  const stridePhase = fighter.runDist * 0.085;
  const breathing = fighter.grounded ? Math.sin(timeSec * 4.2 + (facing === 1 ? 0 : 1.5)) * 1.2 : 0;
  const sx = fighter.squashX ?? 1;
  const sy = fighter.squashY ?? 1;

  // Build multipliers for realistic anatomical variation
  const torsoW = bodyBuild === 'broad' ? 29 : bodyBuild === 'slim' ? 22 : 25.5;
  const limbW = bodyBuild === 'broad' ? 6.6 : bodyBuild === 'slim' ? 4.9 : 5.7;

  // Realistic soft contact shadow on the acrylic court
  const airHeight = Math.max(0, FLOOR_Y - fighter.y);
  const shadowScale = Math.max(0.42, 1 - airHeight / 260);
  ctx.save();
  const shadowGrad = ctx.createRadialGradient(
    fighter.x,
    fighter.y + 3 * scale,
    2 * scale,
    fighter.x,
    fighter.y + 3 * scale,
    26 * shadowScale * scale
  );
  shadowGrad.addColorStop(0, 'rgba(2, 6, 23, 0.56)');
  shadowGrad.addColorStop(0.65, 'rgba(2, 6, 23, 0.25)');
  shadowGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(
    fighter.x,
    fighter.y + 3 * scale,
    26 * shadowScale * scale,
    7.5 * shadowScale * scale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Super Smash power aura ring
  if (fighter.power >= 100) {
    ctx.save();
    const pulse = 1 + Math.sin(timeSec * 8) * 0.07;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.82)';
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.ellipse(
      fighter.x,
      fighter.y - 38 * scale,
      35 * pulse * scale,
      44 * pulse * scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Dash speed motion ghost
  if (fighter.dashTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = jersey.accentColor;
    ctx.beginPath();
    ctx.roundRect(
      fighter.x - facing * 22 * scale - 13 * scale,
      fighter.y - 70 * scale,
      26 * scale,
      58 * scale,
      10 * scale
    );
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(facing * sx * scale, sy * scale);

  // Subtle athletic velocity lean
  const lean = Math.max(-0.18, Math.min(0.2, (fighter.vx * facing) / 1400));
  ctx.rotate(lean);

  // ==================== LEGS, CALVES, KNEE SUPPORT & PRO SHOES ====================
  const legA = fighter.grounded ? Math.sin(stridePhase) * 11 : -8;
  const legB = fighter.grounded ? -Math.sin(stridePhase) * 11 : 9;

  const drawRealisticLeg = (hipX: number, footOffsetX: number, liftY: number, isBack: boolean) => {
    const kneeX = hipX + footOffsetX * 0.52 + 3.2;
    const kneeY = -18.5 + liftY * 0.5;
    const ankleX = hipX + footOffsetX;
    const ankleY = -5.5 + liftY;

    const legTone = isBack ? skinShadow : skin;
    const muscleShade = isBack ? skinDeep : skinShadow;

    // Athletic shorts hem / thigh muscle
    ctx.strokeStyle = isBack ? '#090e1a' : '#131d31';
    ctx.lineWidth = limbW + 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, -32.5);
    ctx.lineTo(kneeX - (kneeX - hipX) * 0.16, kneeY - 2.5);
    ctx.stroke();

    // Knee / Calf skin segment with anatomical calf curvature
    ctx.strokeStyle = legTone;
    ctx.lineWidth = limbW + 0.8;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(ankleX, ankleY);
    ctx.stroke();

    // Subtle calf shade edge
    ctx.strokeStyle = muscleShade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(kneeX - 2, kneeY + 2);
    ctx.lineTo(ankleX - 1.6, ankleY - 2);
    ctx.stroke();

    // Pro knee brace or sleeve detail when equipped
    if (sleeveStyle === 'pro_band' || sleeveStyle === 'arm_sleeve') {
      ctx.strokeStyle = jersey.accentColor;
      ctx.lineWidth = limbW + 1.4;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY - 1.5);
      ctx.lineTo(kneeX + (ankleX - kneeX) * 0.22, kneeY + (ankleY - kneeY) * 0.22);
      ctx.stroke();
    }

    // Ribbed crew athletic sock
    const sockStartX = kneeX + (ankleX - kneeX) * 0.52;
    const sockStartY = kneeY + (ankleY - kneeY) * 0.52;
    ctx.strokeStyle = isBack ? adjustHexColor(jersey.secondaryColor, -24) : jersey.secondaryColor;
    ctx.lineWidth = limbW + 1.3;
    ctx.beginPath();
    ctx.moveTo(sockStartX, sockStartY);
    ctx.lineTo(ankleX, ankleY);
    ctx.stroke();
    // Sock collar stripe
    ctx.strokeStyle = jersey.accentColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sockStartX - 2.4, sockStartY);
    ctx.lineTo(sockStartX + 2.4, sockStartY);
    ctx.stroke();

    // Detailed Multi-Layer Badminton Court Shoe
    const shoeBase = isBack ? adjustHexColor(shoes.primaryColor, -26) : shoes.primaryColor;
    ctx.fillStyle = shoeBase;
    ctx.strokeStyle = shoes.secondaryColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ankleX - 5.5, ankleY + 3);
    ctx.lineTo(ankleX - 5.5, ankleY - 2.5);
    ctx.quadraticCurveTo(ankleX + 1, ankleY - 4.5, ankleX + 6, ankleY - 1.2);
    ctx.quadraticCurveTo(ankleX + 12.5, ankleY - 0.5, ankleX + 12, ankleY + 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shoe laces & tongue trim
    ctx.strokeStyle = shoes.accentColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(ankleX + 1.5, ankleY - 2.3);
    ctx.lineTo(ankleX + 4.5, ankleY - 1.4);
    ctx.moveTo(ankleX + 3.5, ankleY - 1.6);
    ctx.lineTo(ankleX + 6.5, ankleY - 0.7);
    ctx.stroke();

    // Contoured non-marking rubber midsole + tread
    ctx.fillStyle = shoes.accentColor;
    ctx.beginPath();
    ctx.roundRect(ankleX - 5.8, ankleY + 2.5, 18, 2.5, 1.2);
    ctx.fill();
  };

  drawRealisticLeg(-4, legB, fighter.grounded ? Math.max(0, -Math.cos(stridePhase) * 3) : -4, true);
  drawRealisticLeg(5, legA, fighter.grounded ? Math.max(0, Math.cos(stridePhase) * 3) : -2, false);

  // ==================== TAILORED ATHLETIC SHORTS ====================
  ctx.fillStyle = '#0b1220';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(-torsoW / 2 - 0.5, -38, torsoW + 2, 13.5, 4);
  ctx.fill();
  ctx.stroke();
  // Shorts waistband & side piping
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-torsoW / 2, -38, torsoW + 1, 3);
  ctx.fillStyle = jersey.accentColor;
  ctx.fillRect(torsoW / 2 - 4, -35, 3, 9.5);

  // ==================== BACK BALANCE ARM (with optional sleeve) ====================
  const backHandX = -17.5;
  const backHandY = -44.5 + breathing + Math.sin(stridePhase) * 3;
  const backElbowX = -12.5;
  const backElbowY = -51 + breathing;

  ctx.strokeStyle = sleeveStyle === 'arm_sleeve' ? jersey.secondaryColor : skinShadow;
  ctx.lineWidth = limbW - 0.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2 + 2, -57.5 + breathing);
  ctx.lineTo(backElbowX, backElbowY);
  ctx.stroke();

  ctx.strokeStyle = sleeveStyle === 'arm_sleeve' ? adjustHexColor(jersey.primaryColor, -15) : skinShadow;
  ctx.lineWidth = limbW - 0.8;
  ctx.beginPath();
  ctx.moveTo(backElbowX, backElbowY);
  ctx.lineTo(backHandX, backHandY);
  ctx.stroke();

  // Back hand fist
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.arc(backHandX, backHandY, 2.7, 0, Math.PI * 2);
  ctx.fill();

  // ==================== ANATOMICAL LAYERED JERSEY ====================
  const torsoX = -torsoW / 2;
  const torsoY = -64 + breathing;
  const jerseyH = 29.5;

  const torsoGrad = ctx.createLinearGradient(torsoX, torsoY, torsoX + torsoW, torsoY + jerseyH);
  torsoGrad.addColorStop(0, adjustHexColor(jersey.primaryColor, 16));
  torsoGrad.addColorStop(0.55, jersey.primaryColor);
  torsoGrad.addColorStop(1, adjustHexColor(jersey.primaryColor, -24));

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(torsoX + 4, torsoY);
  ctx.lineTo(torsoX + torsoW - 4, torsoY);
  ctx.quadraticCurveTo(torsoX + torsoW + 1, torsoY + 3, torsoX + torsoW - 1, torsoY + jerseyH);
  ctx.lineTo(torsoX + 1, torsoY + jerseyH);
  ctx.quadraticCurveTo(torsoX - 1, torsoY + 3, torsoX + 4, torsoY);
  ctx.closePath();
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.clip();

  // Jersey Pattern Details
  const pattern: JerseyPattern =
    jersey.jerseyPattern ?? (jersey.id === 'jersey_tiger' ? 'tiger' : 'chevron');

  if (pattern === 'tiger') {
    ctx.fillStyle = jersey.secondaryColor;
    for (let py = 5; py <= 21; py += 7) {
      ctx.beginPath();
      ctx.moveTo(torsoX, torsoY + py);
      ctx.lineTo(torsoX + torsoW, torsoY + py + 2);
      ctx.lineTo(torsoX + torsoW, torsoY + py + 4.5);
      ctx.lineTo(torsoX, torsoY + py + 2.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'sash') {
    ctx.fillStyle = jersey.accentColor;
    ctx.beginPath();
    ctx.moveTo(torsoX + torsoW * 0.45, torsoY);
    ctx.lineTo(torsoX + torsoW, torsoY);
    ctx.lineTo(torsoX + torsoW * 0.52, torsoY + jerseyH);
    ctx.lineTo(torsoX + torsoW * 0.14, torsoY + jerseyH);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'halves') {
    ctx.fillStyle = jersey.secondaryColor;
    ctx.fillRect(torsoX + torsoW * 0.5, torsoY, torsoW * 0.55, jerseyH);
    ctx.fillStyle = jersey.accentColor;
    ctx.fillRect(torsoX + torsoW * 0.48, torsoY, 2, jerseyH);
  } else if (pattern === 'stripe') {
    ctx.fillStyle = jersey.secondaryColor;
    ctx.fillRect(torsoX + 4, torsoY, 3.2, jerseyH);
    ctx.fillStyle = jersey.accentColor;
    ctx.fillRect(torsoX + 8.5, torsoY, 2.2, jerseyH);
  } else if (pattern === 'gradient') {
    const gOverlay = ctx.createLinearGradient(0, torsoY, 0, torsoY + jerseyH);
    gOverlay.addColorStop(0, 'rgba(255,255,255,0)');
    gOverlay.addColorStop(1, jersey.secondaryColor);
    ctx.fillStyle = gOverlay;
    ctx.fillRect(torsoX, torsoY, torsoW, jerseyH);
    ctx.fillStyle = jersey.accentColor;
    ctx.fillRect(torsoX, torsoY + 12, torsoW, 2.5);
  } else {
    // Classic crisp diagonal chevron
    ctx.fillStyle = jersey.accentColor;
    ctx.beginPath();
    ctx.moveTo(torsoX, torsoY + 9.5);
    ctx.lineTo(torsoX + torsoW, torsoY + 4.5);
    ctx.lineTo(torsoX + torsoW, torsoY + 9.5);
    ctx.lineTo(torsoX, torsoY + 14.5);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle rib/chest muscle shadow & seam
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(torsoX + 5, torsoY + 9);
  ctx.quadraticCurveTo(torsoX + torsoW * 0.55, torsoY + 12, torsoX + torsoW - 3, torsoY + 9);
  ctx.stroke();

  // Left chest club crest emblem
  ctx.fillStyle = jersey.accentColor;
  ctx.beginPath();
  ctx.arc(torsoX + torsoW - 7.5, torsoY + 7.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Crisp jersey outline & athletic V-neck collar
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(torsoX + 0.5, torsoY, torsoW - 1, jerseyH, 5);
  ctx.stroke();

  // Neck + collar + chin shadow
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.roundRect(-4.2, torsoY - 7, 8.4, 8, 2);
  ctx.fill();

  // V-neck collar rim
  ctx.fillStyle = jersey.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-6, torsoY - 1);
  ctx.lineTo(1, torsoY + 4.5);
  ctx.lineTo(6.5, torsoY - 1);
  ctx.lineTo(4.5, torsoY - 2.2);
  ctx.lineTo(1, torsoY + 2);
  ctx.lineTo(-4, torsoY - 2.2);
  ctx.closePath();
  ctx.fill();

  // ==================== REALISTIC SCULPTED HEAD, JAWLINE & FACE ====================
  const headX = 1.2;
  const headY = -77.5 + breathing;

  // Sculpted cranium & defined jawline silhouette (instead of plain circle)
  const headGrad = ctx.createRadialGradient(headX + 3, headY - 4, 2, headX, headY, 15);
  headGrad.addColorStop(0, skinHighlight);
  headGrad.addColorStop(0.55, skin);
  headGrad.addColorStop(1, skinShadow);

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(headX - 11.5, headY - 3);
  ctx.bezierCurveTo(headX - 12.5, headY - 16, headX + 10.5, headY - 16.5, headX + 12.2, headY - 3.5);
  ctx.quadraticCurveTo(headX + 12.8, headY + 3.5, headX + 10.5, headY + 8.5);
  ctx.quadraticCurveTo(headX + 5.5, headY + 13.2, headX - 2.5, headY + 12.4);
  ctx.quadraticCurveTo(headX - 10, headY + 10.2, headX - 11.5, headY - 3);
  ctx.closePath();
  ctx.fill();

  // Ear with inner anatomical fold
  ctx.fillStyle = skin;
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(headX - 10.2, headY + 0.5, 2.5, 3.8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = skinDeep;
  ctx.beginPath();
  ctx.arc(headX - 10.1, headY + 0.5, 1.2, -0.9, 1.4);
  ctx.stroke();

  // Facial Hair (customizable)
  if (facialHair !== 'none') {
    ctx.save();
    ctx.fillStyle = adjustHexColor(hair, -10);
    if (facialHair === 'stubble') {
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.moveTo(headX - 6, headY + 5);
      ctx.quadraticCurveTo(headX + 4, headY + 13.5, headX + 10.6, headY + 7.5);
      ctx.quadraticCurveTo(headX + 4, headY + 10.5, headX - 5, headY + 3.5);
      ctx.closePath();
      ctx.fill();
    } else if (facialHair === 'goatee') {
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(headX + 5.5, headY + 8.2);
      ctx.quadraticCurveTo(headX + 9.5, headY + 8.5, headX + 9.8, headY + 11.4);
      ctx.quadraticCurveTo(headX + 6.5, headY + 13.5, headX + 3.5, headY + 11.8);
      ctx.closePath();
      ctx.fill();
      // Mustache line
      ctx.fillRect(headX + 6.5, headY + 5.4, 4.4, 1.4);
    } else if (facialHair === 'beard') {
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(headX - 8.5, headY + 2);
      ctx.quadraticCurveTo(headX - 5, headY + 13, headX + 5.5, headY + 13.2);
      ctx.quadraticCurveTo(headX + 11.2, headY + 11, headX + 11.4, headY + 5.5);
      ctx.quadraticCurveTo(headX + 6, headY + 7.5, headX - 2, headY + 5.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Nose bridge highlight & shadow
  ctx.strokeStyle = skinDeep;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(headX + 10.2, headY - 2.2);
  ctx.lineTo(headX + 12.6, headY + 1.5);
  ctx.lineTo(headX + 10.4, headY + 2.4);
  ctx.stroke();

  // Dynamic Mouth Expression (intense smash cry vs calm confident focus)
  ctx.strokeStyle = '#6b2c2a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  if (fighter.swingTimer > 0 || fighter.power >= 100) {
    ctx.fillStyle = '#4c1d24';
    ctx.ellipse(headX + 8.5, headY + 6.2, 2.2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.moveTo(headX + 6.4, headY + 6.2);
    ctx.quadraticCurveTo(headX + 8.8, headY + 6.8, headX + 10.5, headY + 5.7);
    ctx.stroke();
  }

  // Detailed Layered Eye (Sclera, Customizable Iris, Pupil, Dual Glint, Eyelash & Brow)
  const eyeX = headX + 6.8;
  const eyeY = headY - 1.4;
  // Sclera
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(eyeX, eyeY, 2.7, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iris
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(eyeX + 0.5, eyeY, 1.65, 0, Math.PI * 2);
  ctx.fill();
  // Pupil
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(eyeX + 0.6, eyeY, 0.85, 0, Math.PI * 2);
  ctx.fill();
  // Specular eye glint
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX + 1.1, eyeY - 0.7, 0.55, 0, Math.PI * 2);
  ctx.fill();
  // Upper eyelid & focused eyebrow
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(eyeX - 2.6, eyeY - 0.9);
  ctx.quadraticCurveTo(eyeX + 0.4, eyeY - 2.4, eyeX + 2.8, eyeY - 0.7);
  ctx.stroke();

  ctx.strokeStyle = adjustHexColor(hair, -12);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(eyeX - 2.6, eyeY - 3.8);
  ctx.lineTo(
    eyeX + 3.2,
    fighter.swingTimer > 0 || fighter.power >= 100 ? eyeY - 2.4 : eyeY - 3.9
  );
  ctx.stroke();

  // ==================== CUSTOMIZABLE HAIRSTYLES ====================
  ctx.fillStyle = hair;
  const sway = Math.sin(timeSec * 6.5 + fighter.runDist * 0.05) * 3.5;

  if (hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.arc(headX - 0.8, headY - 3.5, 13.2, Math.PI * 0.95, Math.PI * 2.06);
    ctx.fill();
    // Side bang strand
    ctx.beginPath();
    ctx.moveTo(headX + 5, headY - 12);
    ctx.quadraticCurveTo(headX + 11.5, headY - 8, headX + 12, headY - 3);
    ctx.lineTo(headX + 5, headY - 6);
    ctx.closePath();
    ctx.fill();
    // Swinging athletic ponytail
    ctx.beginPath();
    ctx.moveTo(headX - 10.5, headY - 4);
    ctx.quadraticCurveTo(headX - 23, headY + 1 + sway, headX - 20.5, headY + 15 + sway);
    ctx.quadraticCurveTo(headX - 13.5, headY + 10 + sway, headX - 8.5, headY + 2);
    ctx.fill();
  } else if (hairStyle === 'fade') {
    // Low tapered fade + crisp textured top
    ctx.beginPath();
    ctx.roundRect(headX - 11.8, headY - 15.2, 23.6, 8.2, [6, 6, 2, 2]);
    ctx.fill();
    ctx.fillStyle = hairHighlight;
    ctx.fillRect(headX - 5, headY - 13.5, 10, 1.5);
  } else if (hairStyle === 'sweep') {
    // Dynamic wind-swept bangs
    ctx.beginPath();
    ctx.moveTo(headX - 12.2, headY - 1.5);
    ctx.quadraticCurveTo(headX - 16, headY - 14, headX - 2, headY - 16.5);
    ctx.quadraticCurveTo(headX + 10, headY - 17, headX + 14.5, headY - 9);
    ctx.quadraticCurveTo(headX + 8, headY - 6.5, headX + 11.8, headY - 4.2);
    ctx.lineTo(headX - 2, headY - 7.5);
    ctx.closePath();
    ctx.fill();
  } else if (hairStyle === 'curls') {
    // Textured athletic curls
    for (let ci = 0; ci < 6; ci++) {
      const cx = headX - 10 + ci * 4.2;
      const cy = headY - 11.5 - (ci % 2) * 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(headX - 10, headY - 5, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (hairStyle === 'bob') {
    // Classic layered athletic cut
    ctx.beginPath();
    ctx.arc(headX - 0.5, headY - 3, 13.2, Math.PI * 0.85, Math.PI * 2.08);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 12.5, headY - 5);
    ctx.quadraticCurveTo(headX - 14.5, headY + 4, headX - 9.5, headY + 8);
    ctx.lineTo(headX - 6, headY - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Default athletic spiky cut with highlight strand
    ctx.beginPath();
    ctx.arc(headX, headY - 3.5, 13, Math.PI * 0.96, Math.PI * 2.04);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 13.5);
    ctx.lineTo(headX - 2.5, headY - 20.5);
    ctx.lineTo(headX + 3.5, headY - 14.2);
    ctx.lineTo(headX + 10.5, headY - 17.5);
    ctx.lineTo(headX + 12.5, headY - 5.5);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle hair specular highlight arc
  ctx.strokeStyle = hairHighlight;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(headX + 1, headY - 5.5, 9, Math.PI * 1.25, Math.PI * 1.75);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // ==================== DETAILED HEADGEAR ====================
  const hgStyle: HeadgearStyle =
    headgear.headgearStyle ??
    (headgear.id === 'head_sweatband'
      ? 'sweatband'
      : headgear.id === 'head_ninja'
        ? 'ninja'
        : headgear.id === 'head_visor'
          ? 'visor'
          : headgear.id === 'head_shades'
            ? 'shades'
            : headgear.id === 'head_crown'
              ? 'crown'
              : 'none');

  if (hgStyle === 'sweatband' || hgStyle === 'ninja') {
    ctx.fillStyle = headgear.primaryColor;
    ctx.beginPath();
    ctx.roundRect(headX - 12.5, headY - 9.2, 25, 4.4, 2);
    ctx.fill();
    ctx.fillStyle = headgear.secondaryColor;
    ctx.fillRect(headX - 11.5, headY - 7.6, 23, 1.2);
    if (hgStyle === 'ninja') {
      const ribbonWave = Math.sin(timeSec * 9 + fighter.runDist * 0.08) * 5;
      ctx.strokeStyle = headgear.secondaryColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(headX - 12.5, headY - 7);
      ctx.quadraticCurveTo(headX - 24, headY - 9 + ribbonWave, headX - 31, headY - 2 + ribbonWave);
      ctx.stroke();
    }
  } else if (hgStyle === 'visor') {
    ctx.fillStyle = headgear.primaryColor;
    ctx.beginPath();
    ctx.roundRect(headX - 12.8, headY - 10.5, 25.6, 4.8, 2);
    ctx.fill();
    ctx.fillStyle = headgear.accentColor;
    ctx.beginPath();
    ctx.moveTo(headX + 8.5, headY - 8);
    ctx.lineTo(headX + 22, headY - 5);
    ctx.lineTo(headX + 8.5, headY - 5.2);
    ctx.closePath();
    ctx.fill();
  } else if (hgStyle === 'cap') {
    ctx.fillStyle = headgear.primaryColor;
    ctx.beginPath();
    ctx.arc(headX - 0.5, headY - 5, 13.6, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = headgear.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(headX + 6, headY - 6.5);
    ctx.lineTo(headX + 22, headY - 4);
    ctx.lineTo(headX + 8, headY - 3.5);
    ctx.closePath();
    ctx.fill();
    // Cap button
    ctx.fillStyle = headgear.accentColor;
    ctx.beginPath();
    ctx.arc(headX - 0.5, headY - 18.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hgStyle === 'shades') {
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = headgear.secondaryColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(headX + 1.8, headY - 4.2, 11.8, 5.4, 2);
    ctx.fill();
    ctx.stroke();
    // Lens glint
    ctx.strokeStyle = headgear.accentColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(headX + 3.5, headY - 2.6);
    ctx.lineTo(headX + 6.5, headY - 0.5);
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(headX - 10, headY - 2.6, 12.2, 1.8);
  } else if (hgStyle === 'headset') {
    // Headband arch
    ctx.strokeStyle = headgear.primaryColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(headX - 1, headY - 2, 14, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Earcup
    ctx.fillStyle = headgear.primaryColor;
    ctx.strokeStyle = headgear.secondaryColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(headX - 9.5, headY + 0.5, 3.8, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hgStyle === 'crown') {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(headX - 10, headY - 12);
    ctx.lineTo(headX - 11, headY - 22);
    ctx.lineTo(headX - 4, headY - 16);
    ctx.lineTo(headX + 1, headY - 24);
    ctx.lineTo(headX + 6, headY - 16);
    ctx.lineTo(headX + 12, headY - 21);
    ctx.lineTo(headX + 10, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Center ruby jewel
    ctx.fillStyle = headgear.accentColor;
    ctx.beginPath();
    ctx.arc(headX + 1, headY - 15.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // ==================== RACKET ARM + PRO CARBON BADMINTON RACKET ====================
  const swingProgress = fighter.swingTimer > 0 ? 1 - fighter.swingTimer / 0.24 : 0;
  const armAngle =
    fighter.swingTimer > 0
      ? -1.45 + swingProgress * 2.55
      : -0.3 + Math.sin(timeSec * 4.8) * 0.055;

  ctx.save();
  ctx.translate(torsoW / 2 - 4.5, torsoY + 6.5);
  ctx.rotate(armAngle);

  // Upper arm + forearm with athletic compression sleeve / tape options
  if (sleeveStyle === 'arm_sleeve') {
    ctx.strokeStyle = jersey.secondaryColor;
    ctx.lineWidth = limbW + 0.6;
  } else {
    ctx.strokeStyle = skin;
    ctx.lineWidth = limbW;
  }
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(8, -2);
  ctx.lineTo(15.5, -4);
  ctx.stroke();

  if (sleeveStyle === 'wrist_tape' || sleeveStyle === 'pro_band') {
    ctx.strokeStyle = sleeveStyle === 'pro_band' ? jersey.accentColor : '#f8fafc';
    ctx.lineWidth = limbW + 0.9;
    ctx.beginPath();
    ctx.moveTo(11.8, -3.1);
    ctx.lineTo(15.6, -4.1);
    ctx.stroke();
  }

  // Gripping hand
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(16.2, -4.2, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Contoured Racket Handle Grip & Cone
  ctx.strokeStyle = racket.accentColor;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(14.5, -3.6);
  ctx.lineTo(20.5, -6.8);
  ctx.stroke();

  // Graphite Shaft + T-Joint Throat
  ctx.strokeStyle = racket.primaryColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(20.5, -6.8);
  ctx.lineTo(34.5, -14.2);
  ctx.stroke();

  // Racket Frame Head (4 distinct silhouettes: isometric, aero, teardrop, box)
  const frameShape: FrameShape = racket.frameShape ?? 'isometric';
  ctx.save();
  ctx.translate(42.5, -18.5);
  ctx.rotate(-0.46);

  if (racket.rarity === 'legendary' || fighter.swingTimer > 0) {
    ctx.shadowColor = racket.secondaryColor;
    ctx.shadowBlur = fighter.swingTimer > 0 ? 11 : 4.5;
  }

  ctx.strokeStyle = racket.secondaryColor;
  ctx.lineWidth = frameShape === 'box' ? 3.1 : frameShape === 'aero' ? 2.4 : 2.8;
  ctx.beginPath();
  if (frameShape === 'isometric') {
    ctx.roundRect(-9.5, -13, 19, 26, [8, 8, 9.5, 9.5]);
  } else if (frameShape === 'box') {
    ctx.roundRect(-9.2, -12.6, 18.4, 25.2, [5.5, 5.5, 9, 9]);
  } else if (frameShape === 'aero') {
    ctx.ellipse(0, 0, 9.2, 13.4, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 0, 10, 13, 0, 0, Math.PI * 2);
  }
  ctx.stroke();

  // Metallic frame rim accent
  ctx.shadowBlur = 0;
  ctx.strokeStyle = racket.primaryColor;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.6, 11.8, 0, -Math.PI * 0.35, Math.PI * 0.35);
  ctx.stroke();

  // High-tension Racket Strings Grid
  ctx.strokeStyle = racket.accentColor;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 0.75;
  for (let gx = -6; gx <= 6; gx += 3) {
    ctx.beginPath();
    ctx.moveTo(gx, -10.5);
    ctx.lineTo(gx, 10.5);
    ctx.stroke();
  }
  for (let gy = -9; gy <= 9; gy += 3) {
    ctx.beginPath();
    ctx.moveTo(-7.5, gy);
    ctx.lineTo(7.5, gy);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Hit flash tint
  if ((fighter.hitFlash ?? 0) > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(0, -45, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Diegetic stamina bar + name tag inside Match Arena
  if (options?.showOverheadBars) {
    ctx.save();
    if (fighter.name) {
      ctx.font = '700 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
      const w = Math.max(54, ctx.measureText(fighter.name).width + 14);
      ctx.beginPath();
      ctx.roundRect(fighter.x - w / 2, fighter.y - 112, w, 17, 5);
      ctx.fill();
      ctx.fillStyle = fighter.isLocal ? '#34d399' : '#f8fafc';
      ctx.fillText(fighter.name, fighter.x, fighter.y - 100);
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
