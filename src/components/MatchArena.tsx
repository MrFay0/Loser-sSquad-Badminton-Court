import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Flame,
  Gamepad2,
  LogOut,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Smile,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Lang } from '../courtRules';
import {
  ButtonLayoutConfig,
  GameSettings,
  PlayerProfile,
  TouchActionId,
  getActiveCatalogItems,
  getCatalogItem,
  getRankTierLabel,
  getRankTierProgress,
  isMilestoneClaimable,
  normalizeButtonLayout,
} from '../shared/catalog';
import {
  BotDifficulty,
  FLOOR_Y,
  HitIntent,
  LEFT_LINE_X,
  MatchSimulation,
  MatchWorldEvent,
  NET_TOP_Y,
  NET_X,
  PlayerInputState,
  RIGHT_LINE_X,
  Side,
  WORLD_H,
  WORLD_W,
  createMatchSimulation,
  isSimulationDeuce,
  predictShuttleLandingX,
  stepMatchSimulation,
} from '../shared/gamePhysics';
import { drawDetailedFighter } from '../game/characterRenderer';
import {
  computeLandscapeShellGeometry,
  exitFullscreenSafe,
  isFullscreenActive,
  requestFullscreenLandscape,
} from '../game/fullscreen';
import { soundFx } from '../game/soundFx';

export interface OnlineMatchResult {
  winner: Side;
  forfeit: boolean;
  p1Score: number;
  p2Score: number;
  bestRally: number;
  rewards: {
    coins: number;
    gems: number;
    xp: number;
    eloDelta: number;
    seasonRatingDelta?: number;
  };
}

interface MatchArenaProps {
  mode: 'solo' | 'pvp';
  botDifficulty: BotDifficulty;
  yourSide: Side;
  lang: Lang;
  profile: PlayerProfile;
  settings: GameSettings;
  buttonLayout: ButtonLayoutConfig;
  initialOnlineSim: MatchSimulation | null;
  onlineSimRef: React.MutableRefObject<MatchSimulation | null>;
  onlineEventsRef: React.MutableRefObject<MatchWorldEvent[]>;
  onlineResult: OnlineMatchResult | null;
  remoteEmote: { side: Side; text: string; key: number } | null;
  pingMs?: number | null;
  onSendOnlineInput: (input: PlayerInputState) => void;
  onSendEmote: (emote: string) => void;
  onVoteRematch: () => void;
  onSoloMatchEnd: (won: boolean, smashes: number, p1Score: number, p2Score: number) => void;
  onExitArena: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

type ActionTouchId = Exclude<TouchActionId, 'joystick'>;

const ACTION_BTN_STYLES: Record<
  ActionTouchId,
  { bn: string; en: string; subBn: string; subEn: string; cls: string; intent?: HitIntent }
> = {
  dash: {
    bn: 'ড্যাশ',
    en: 'DASH',
    subBn: 'স্প্রিন্ট',
    subEn: 'SPRINT',
    cls: 'bg-slate-800/90 border-sky-400/80 text-sky-200',
  },
  hit_clear: {
    bn: 'ক্লিয়ার',
    en: 'CLEAR',
    subBn: 'হাই লব',
    subEn: 'HIGH LOB',
    cls: 'bg-emerald-500/95 border-emerald-200/90 text-slate-950',
    intent: 'clear',
  },
  hit_drop: {
    bn: 'ড্রপ',
    en: 'DROP',
    subBn: 'নেট শট',
    subEn: 'NET SOFT',
    cls: 'bg-indigo-500/95 border-indigo-200/90 text-white',
    intent: 'drop',
  },
  hit_drive: {
    bn: 'ড্রাইভ',
    en: 'DRIVE',
    subBn: 'ফ্ল্যাট',
    subEn: 'FAST FLAT',
    cls: 'bg-cyan-400/95 border-cyan-100/90 text-slate-950',
    intent: 'drive',
  },
  hit_smash: {
    bn: 'স্ম্যাশ',
    en: 'SMASH',
    subBn: 'অ্যাটাক',
    subEn: 'POWER HIT',
    cls: 'bg-amber-500/95 border-amber-200/95 text-slate-950',
    intent: 'smash',
  },
};

const QUICK_EMOTES = ['Nice Shot!', 'GG!', 'Power Smash!', 'Good Luck!', "Let's Go!", 'Oops!'];

export const MatchArena: React.FC<MatchArenaProps> = ({
  mode,
  botDifficulty,
  yourSide,
  lang,
  profile,
  settings,
  buttonLayout,
  initialOnlineSim,
  onlineSimRef,
  onlineEventsRef,
  onlineResult,
  remoteEmote,
  pingMs,
  onSendOnlineInput,
  onSendEmote,
  onVoteRematch,
  onSoloMatchEnd,
  onExitArena,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(!settings.sfxEnabled);
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [orientationPref, setOrientationPref] = useState<'landscape' | 'portrait'>('landscape');
  const [viewport, setViewport] = useState<{ w: number; h: number; left: number; top: number }>(() => {
    if (typeof window === 'undefined') return { w: 1280, h: 720, left: 0, top: 0 };
    const vv = window.visualViewport;
    return {
      w: Math.round(vv?.width ?? window.innerWidth),
      h: Math.round(vv?.height ?? window.innerHeight),
      left: Math.round(vv?.offsetLeft ?? 0),
      top: Math.round(vv?.offsetTop ?? 0),
    };
  });
  const [showTouchPad, setShowTouchPad] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth < 1024 ||
      window.matchMedia?.('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0
    );
  });
  const [hudScore, setHudScore] = useState({ p1: 0, p2: 0, rally: 0, deuce: false });
  const [soloGameOver, setSoloGameOver] = useState<{
    winner: Side;
    p1Score: number;
    p2Score: number;
    bestRally: number;
  } | null>(null);
  const normalizedLayout = useMemo(() => normalizeButtonLayout(buttonLayout), [buttonLayout]);
  const [rematchVoted, setRematchVoted] = useState(false);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [activeEmoteBubble, setActiveEmoteBubble] = useState<{ side: Side; text: string } | null>(null);
  const [joystickActive, setJoystickActive] = useState(false);
  const [powerReady, setPowerReady] = useState(false);
  const [pressedActions, setPressedActions] = useState<Record<ActionTouchId, boolean>>({
    dash: false,
    hit_clear: false,
    hit_drop: false,
    hit_drive: false,
    hit_smash: false,
  });

  const p1PowerBarRef = useRef<HTMLDivElement | null>(null);
  const p2PowerBarRef = useRef<HTMLDivElement | null>(null);
  const soloReportedRef = useRef(false);
  const whistlePlayedForMatchRef = useRef(false);
  const emoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const botEmoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refs for latest callbacks/settings so the 60Hz RAF loop never tears down unnecessarily
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const yourSideRef = useRef(yourSide);
  yourSideRef.current = yourSide;
  const langRef = useRef(lang);
  langRef.current = lang;
  const keyBindingsRef = useRef(normalizedLayout.keyBindings);
  keyBindingsRef.current = normalizedLayout.keyBindings;
  const layoutScaleRef = useRef(normalizedLayout.scale);
  layoutScaleRef.current = normalizedLayout.scale;
  const onSendOnlineInputRef = useRef(onSendOnlineInput);
  onSendOnlineInputRef.current = onSendOnlineInput;
  const onSoloMatchEndRef = useRef(onSoloMatchEnd);
  onSoloMatchEndRef.current = onSoloMatchEnd;

  const shellGeo = computeLandscapeShellGeometry(
    viewport.w,
    viewport.h,
    viewport.left,
    viewport.top,
    orientationPref
  );
  const isPortraitViewport = shellGeo.isPortraitViewport;
  const isPortraitRotated = shellGeo.isPortraitRotated;
  const isUprightPortrait = isPortraitViewport && orientationPref === 'portrait';
  const isPortraitRotatedRef = useRef(isPortraitRotated);
  isPortraitRotatedRef.current = isPortraitRotated;

  // Lock page scrolling & track live visualViewport + native fullscreen state
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    window.scrollTo(0, 0);

    const syncViewport = () => {
      const vv = window.visualViewport;
      const w = Math.round(vv?.width ?? window.innerWidth);
      const h = Math.round(vv?.height ?? window.innerHeight);
      const left = Math.round(vv?.offsetLeft ?? 0);
      const top = Math.round(vv?.offsetTop ?? 0);
      setViewport((prev) =>
        prev.w === w && prev.h === h && prev.left === left && prev.top === top
          ? prev
          : { w, h, left, top }
      );
    };

    const syncFullscreen = () => {
      setIsFullscreen(isFullscreenActive());
      syncViewport();
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  // Sync audio prefs & play start referee whistle once audio unlocks
  useEffect(() => {
    soundFx.volume = settings.masterVolume;
    soundFx.enabled = !muted;
    soundFx.ambienceEnabled = settings.ambienceEnabled;
  }, [settings.masterVolume, settings.ambienceEnabled, muted]);

  useEffect(() => {
    const unlockAndWhistle = () => {
      soundFx.unlock();
      if (!whistlePlayedForMatchRef.current) {
        whistlePlayedForMatchRef.current = true;
        soundFx.playWhistle('start');
      }
    };
    window.addEventListener('pointerdown', unlockAndWhistle, { once: true });
    window.addEventListener('keydown', unlockAndWhistle, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAndWhistle);
      window.removeEventListener('keydown', unlockAndWhistle);
    };
  }, []);

  // Reset rematch vote when a new online rematch begins
  const hadOnlineResultRef = useRef(false);
  useEffect(() => {
    if (onlineResult) {
      hadOnlineResultRef.current = true;
      return;
    }
    if (hadOnlineResultRef.current) {
      hadOnlineResultRef.current = false;
      setRematchVoted(false);
      whistlePlayedForMatchRef.current = false;
      if (soundFx.unlock()) {
        whistlePlayedForMatchRef.current = true;
        soundFx.playWhistle('start');
      }
    }
  }, [onlineResult]);

  useEffect(() => {
    const isOver = Boolean(soloGameOver || onlineResult);
    document.body.dataset.state = isOver ? 'gameover' : paused ? 'paused' : 'playing';
    return () => {
      document.body.dataset.state = 'title';
    };
  }, [paused, soloGameOver, onlineResult]);

  const showEmoteBubble = (side: Side, text: string, playSound: boolean) => {
    if (playSound) {
      soundFx.unlock();
      soundFx.playEmote(text);
    }
    setActiveEmoteBubble({ side, text });
    if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
    emoteTimerRef.current = setTimeout(() => setActiveEmoteBubble(null), 2200);
  };

  useEffect(() => {
    if (!remoteEmote) return;
    // Sender already played emote sound locally on click; play for opponent's incoming emotes
    showEmoteBubble(remoteEmote.side, remoteEmote.text, remoteEmote.side !== yourSideRef.current);
  }, [remoteEmote]);

  useEffect(() => {
    return () => {
      if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
      if (botEmoteTimerRef.current) clearTimeout(botEmoteTimerRef.current);
    };
  }, []);

  // Multi-touch joystick + action pointers map + keyboard held set
  const heldKeysRef = useRef<Set<string>>(new Set());
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const joystickThumbRef = useRef<HTMLDivElement | null>(null);
  const joystickPointerIdRef = useRef<number | null>(null);
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const actionPointersRef = useRef<Map<number, ActionTouchId>>(new Map());
  const touchHeldRef = useRef<Record<ActionTouchId, boolean>>({
    dash: false,
    hit_clear: false,
    hit_drop: false,
    hit_drive: false,
    hit_smash: false,
  });
  const justHitRef = useRef(false);
  const justHitTypeRef = useRef<HitIntent>('auto');
  const justDashRef = useRef(false);

  const recomputeTouchHeld = () => {
    const next: Record<ActionTouchId, boolean> = {
      dash: false,
      hit_clear: false,
      hit_drop: false,
      hit_drive: false,
      hit_smash: false,
    };
    for (const action of actionPointersRef.current.values()) {
      next[action] = true;
    }
    touchHeldRef.current = next;
    setPressedActions(next);
  };

  const localSimRef = useRef<MatchSimulation>(
    initialOnlineSim ??
      createMatchSimulation({
        mode: 'solo',
        botDifficulty,
        p1: { playerId: profile.playerId, name: profile.displayName, equipped: profile.equipped },
        p2: {
          playerId: 'bot',
          name: botDifficulty === 'hard' ? 'Ace Bot' : botDifficulty === 'easy' ? 'Club Bot' : 'Pro Bot',
        },
      })
  );

  const resetSoloMatch = () => {
    localSimRef.current = createMatchSimulation({
      mode: 'solo',
      botDifficulty,
      p1: { playerId: profile.playerId, name: profile.displayName, equipped: profile.equipped },
      p2: {
        playerId: 'bot',
        name: botDifficulty === 'hard' ? 'Ace Bot' : botDifficulty === 'easy' ? 'Club Bot' : 'Pro Bot',
      },
    });
    soloReportedRef.current = false;
    setSoloGameOver(null);
    setPaused(false);
    setHudScore({ p1: 0, p2: 0, rally: 0, deuce: false });
    soundFx.unlock();
    soundFx.playWhistle('start');
  };

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const kb = keyBindingsRef.current;
      soundFx.unlock();
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (mode === 'solo' && !soloGameOver) {
          setPaused((prev) => !prev);
        }
        return;
      }
      if (e.code === 'KeyM') {
        setMuted((prev) => !prev);
        return;
      }
      const relevant =
        e.code === kb.left ||
        e.code === kb.right ||
        e.code === kb.jump ||
        e.code === kb.dash ||
        e.code === kb.hit_clear ||
        e.code === kb.hit_drop ||
        e.code === kb.hit_drive ||
        e.code === kb.hit_smash ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown';

      if (relevant) e.preventDefault();
      if (!heldKeysRef.current.has(e.code)) {
        heldKeysRef.current.add(e.code);
        if (e.code === kb.hit_clear) {
          justHitRef.current = true;
          justHitTypeRef.current = 'clear';
        } else if (e.code === kb.hit_drop) {
          justHitRef.current = true;
          justHitTypeRef.current = 'drop';
        } else if (e.code === kb.hit_drive) {
          justHitRef.current = true;
          justHitTypeRef.current = 'drive';
        } else if (e.code === kb.hit_smash) {
          justHitRef.current = true;
          justHitTypeRef.current = 'smash';
        }
        if (e.code === kb.dash) justDashRef.current = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    const clearAll = () => {
      heldKeysRef.current.clear();
      actionPointersRef.current.clear();
      joystickPointerIdRef.current = null;
      joystickVecRef.current = { x: 0, y: 0 };
      if (joystickThumbRef.current) {
        joystickThumbRef.current.style.transform = 'translate(0px, 0px)';
      }
      setJoystickActive(false);
      recomputeTouchHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
    };
  }, [mode, soloGameOver]);

  // Main 60Hz render + physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particlePool: Particle[] = [];
    let shockwave: { x: number; y: number; r: number; alpha: number; color: string } | null = null;
    let lastTime = performance.now();
    let rafId = 0;
    let prevScoreKey = '';
    let prevP1Power = -1;
    let prevP2Power = -1;
    let lastSentKey = '';
    let lastSentTime = 0;

    const spawnBurst = (x: number, y: number, color: string, count: number, speedScale = 1) => {
      const high = settingsRef.current.particles === 'high';
      const maxParticles = high ? 80 : 24;
      const cap = high ? count : Math.ceil(count / 2);
      for (let i = 0; i < cap && particlePool.length < maxParticles; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (70 + Math.random() * 190) * speedScale;
        particlePool.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          size: 2.5 + Math.random() * 3.5,
          color,
        });
      }
    };

    const handleEvents = (events: MatchWorldEvent[], sim: MatchSimulation) => {
      const mySide = yourSideRef.current;
      for (const ev of events) {
        if (ev.type === 'hit' && ev.shotType) {
          soundFx.playHit(ev.shotType, ev.perfect);
          const hitter = ev.side === 'p1' ? sim.p1 : sim.p2;
          const trailItem = getCatalogItem(hitter.equipped.trailId);
          const burstColor = ev.shotType === 'power_smash' ? '#f59e0b' : trailItem.primaryColor;
          spawnBurst(
            ev.x ?? sim.shuttle.x,
            ev.y ?? sim.shuttle.y,
            burstColor,
            ev.shotType === 'power_smash' ? 24 : ev.shotType === 'smash' ? 14 : 9,
            ev.shotType === 'power_smash' ? 1.4 : 1
          );
          if (ev.shotType === 'power_smash' || ev.shotType === 'smash') {
            shockwave = {
              x: ev.x ?? sim.shuttle.x,
              y: ev.y ?? sim.shuttle.y,
              r: 8,
              alpha: ev.shotType === 'power_smash' ? 0.95 : 0.6,
              color: ev.shotType === 'power_smash' ? '#fbbf24' : '#38bdf8',
            };
          }
        } else if (ev.type === 'jump') {
          soundFx.playJump();
        } else if (ev.type === 'dash') {
          soundFx.playDash();
        } else if (ev.type === 'net_cord') {
          soundFx.playNetCord();
        } else if (ev.type === 'score') {
          soundFx.playWhistle(ev.reason === 'out' ? 'out' : 'point');
          soundFx.playScore(ev.side === mySide);
          spawnBurst(ev.x ?? sim.shuttle.x, FLOOR_Y - 10, ev.reason === 'in' ? '#34d399' : '#fbbf24', 16);
        } else if (ev.type === 'match_over') {
          soundFx.playWhistle('match_over');
          soundFx.playVictory(ev.winner === mySide);
        }
      }
    };

    // Pre-render static stadium backdrop, floodlight cones, and court turf once for 60fps speed
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = WORLD_W;
    bgCanvas.height = WORLD_H;
    const bgCtx = bgCanvas.getContext('2d');
    if (bgCtx) {
      const skyGrad = bgCtx.createLinearGradient(0, 0, 0, FLOOR_Y);
      skyGrad.addColorStop(0, '#071122');
      skyGrad.addColorStop(1, '#0d223c');
      bgCtx.fillStyle = skyGrad;
      bgCtx.fillRect(0, 0, WORLD_W, WORLD_H);

      for (const lx of [260, NET_X, WORLD_W - 260]) {
        const cone = bgCtx.createLinearGradient(lx, 0, lx, FLOOR_Y);
        cone.addColorStop(0, 'rgba(186, 230, 253, 0.14)');
        cone.addColorStop(1, 'rgba(186, 230, 253, 0)');
        bgCtx.fillStyle = cone;
        bgCtx.beginPath();
        bgCtx.moveTo(lx - 30, 0);
        bgCtx.lineTo(lx + 30, 0);
        bgCtx.lineTo(lx + 185, FLOOR_Y);
        bgCtx.lineTo(lx - 185, FLOOR_Y);
        bgCtx.closePath();
        bgCtx.fill();
      }

      const floorGrad = bgCtx.createLinearGradient(0, FLOOR_Y, 0, WORLD_H);
      floorGrad.addColorStop(0, '#0f5c4a');
      floorGrad.addColorStop(1, '#073128');
      bgCtx.fillStyle = floorGrad;
      bgCtx.fillRect(0, FLOOR_Y, WORLD_W, WORLD_H - FLOOR_Y);

      bgCtx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      bgCtx.fillRect(LEFT_LINE_X - 3, FLOOR_Y, 6, 12);
      bgCtx.fillRect(RIGHT_LINE_X - 3, FLOOR_Y, 6, 12);
      bgCtx.fillRect(LEFT_LINE_X, FLOOR_Y, RIGHT_LINE_X - LEFT_LINE_X, 3);
      bgCtx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      // Short service & doubles back service court markers
      bgCtx.fillRect(NET_X - 185, FLOOR_Y, 4, 8);
      bgCtx.fillRect(NET_X + 185, FLOOR_Y, 4, 8);
      bgCtx.fillRect(LEFT_LINE_X + 75, FLOOR_Y, 3, 7);
      bgCtx.fillRect(RIGHT_LINE_X - 75, FLOOR_Y, 3, 7);
    }

    const drawCourt = (sim: MatchSimulation, nowSec: number) => {
      const mySide = yourSideRef.current;
      ctx.save();
      if (settingsRef.current.screenShake && sim.shake > 0.01) {
        const mag = sim.shake * sim.shake * 14;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      ctx.drawImage(bgCanvas, 0, 0);

      // Subtle Live Landing Predictor Ring during Rally
      if (sim.phase === 'rally') {
        const predX = predictShuttleLandingX(sim.shuttle);
        const inCourt = predX >= LEFT_LINE_X && predX <= RIGHT_LINE_X;
        ctx.save();
        ctx.strokeStyle = inCourt ? 'rgba(52, 211, 153, 0.45)' : 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(predX, FLOOR_Y + 4, 18, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Floor IN/OUT Landing Ring after point
      if (sim.landingMark) {
        ctx.save();
        ctx.strokeStyle = sim.landingMark.reason === 'in' ? '#34d399' : '#fbbf24';
        ctx.lineWidth = 3;
        ctx.globalAlpha = Math.max(0, Math.min(1, sim.landingMark.timer));
        ctx.beginPath();
        ctx.ellipse(sim.landingMark.x, FLOOR_Y + 4, 24, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Swaying Center Net + Posts
      ctx.save();
      const sway = sim.netSway;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(NET_X, FLOOR_Y);
      ctx.lineTo(NET_X + sway * 0.45, NET_TOP_Y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1;
      for (let ny = NET_TOP_Y + 10; ny < FLOOR_Y; ny += 11) {
        const frac = 1 - (ny - NET_TOP_Y) / (FLOOR_Y - NET_TOP_Y);
        ctx.beginPath();
        ctx.moveTo(NET_X - 3 + sway * frac, ny);
        ctx.lineTo(NET_X + 3 + sway * frac, ny);
        ctx.stroke();
      }
      // White top tape
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(NET_X - 4 + sway * 0.45, NET_TOP_Y - 4, 8, 8);
      ctx.restore();

      // Shuttlecock Trail
      const hitterTrail = getCatalogItem(
        (sim.shuttle.lastHitter === 'p1' ? sim.p1 : sim.p2).equipped.trailId
      );
      if (sim.shuttle.trail.length > 1) {
        for (let i = 1; i < sim.shuttle.trail.length; i++) {
          const prev = sim.shuttle.trail[i - 1];
          const curr = sim.shuttle.trail[i];
          const alpha = (i / sim.shuttle.trail.length) * (curr.power ? 0.85 : 0.45);
          ctx.strokeStyle = curr.power ? '#f59e0b' : hitterTrail.primaryColor;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = curr.power ? 6 : 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Draw Detailed Characters
      drawDetailedFighter(ctx, { ...sim.p1, isLocal: mySide === 'p1' }, nowSec, { showOverheadBars: true });
      drawDetailedFighter(ctx, { ...sim.p2, isLocal: mySide === 'p2' }, nowSec, { showOverheadBars: true });

      // Subtle confusion cue when Bot misreads a drop/clear mixup
      if (sim.mode === 'solo' && sim.botState && sim.botState.confusedTimer > 0) {
        const bob = Math.sin(nowSec * 16) * 3;
        ctx.save();
        ctx.fillStyle = '#fbbf24';
        ctx.font = '800 18px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('?!', sim.p2.x + 2, sim.p2.y - 116 + bob);
        ctx.restore();
      }

      // Serve prompt cue on local player's serve
      if (sim.phase === 'serve' && sim.serving === mySide) {
        const srv = mySide === 'p1' ? sim.p1 : sim.p2;
        const pulse = 0.72 + Math.sin(nowSec * 6) * 0.25;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.font = '800 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#34d399';
        const promptText =
          langRef.current === 'bn' ? 'শট বা SPACE চেপে সার্ভ করুন!' : 'PRESS HIT / SPACE TO SERVE!';
        ctx.fillText(promptText, Math.max(130, Math.min(WORLD_W - 130, srv.x)), srv.y - 125);
        ctx.restore();
      }

      // Draw Shuttlecock (Cork + Feathers)
      ctx.save();
      ctx.translate(sim.shuttle.x, sim.shuttle.y);
      ctx.rotate(sim.shuttle.rot);
      if (sim.shuttle.isPower) {
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = sim.shuttle.isPower ? '#fef08a' : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(-14, -7);
      ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(4, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Shockwave Ring
      if (shockwave) {
        ctx.save();
        ctx.strokeStyle = shockwave.color;
        ctx.globalAlpha = shockwave.alpha;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(shockwave.x, shockwave.y, shockwave.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of particlePool) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dynamic Callout Banner (IN!, OUT!, POWER SMASH!, PERFECT!)
      if (sim.bannerTimer > 0 && sim.bannerText) {
        ctx.save();
        ctx.font = '800 32px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
        ctx.fillText(sim.bannerText, WORLD_W / 2 + 2, 132);
        ctx.fillStyle = sim.bannerColor;
        ctx.fillText(sim.bannerText, WORLD_W / 2, 130);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const nowSec = now / 1000;

      const kb = keyBindingsRef.current;
      const keys = heldKeysRef.current;
      const joy = joystickVecRef.current;
      const keyLeft = keys.has(kb.left) || keys.has('ArrowLeft');
      const keyRight = keys.has(kb.right) || keys.has('ArrowRight');
      const keyUp = keys.has(kb.jump) || keys.has('ArrowUp');
      const keyDown = keys.has('ArrowDown');

      const joyLeft = joy.x < -0.2;
      const joyRight = joy.x > 0.2;
      const joyUp = joy.y < -0.42;
      const joyDown = joy.y > 0.55;

      const moveX =
        keyLeft || keyRight
          ? (keyRight ? 1 : 0) - (keyLeft ? 1 : 0)
          : Math.abs(joy.x) > 0.16
            ? joy.x
            : 0;

      const input: PlayerInputState = {
        left: keyLeft || joyLeft,
        right: keyRight || joyRight,
        up: keyUp || joyUp,
        down: keyDown || joyDown,
        moveX,
        hitJustPressed: justHitRef.current,
        hitType: justHitRef.current ? justHitTypeRef.current : undefined,
        dashJustPressed: justDashRef.current,
      };
      justHitRef.current = false;
      justDashRef.current = false;

      let activeSim: MatchSimulation;
      if (mode === 'pvp') {
        if (!onlineResult) {
          const stateKey = `${input.left}-${input.right}-${input.up}-${input.down}-${Math.round(moveX * 10)}`;
          if (
            input.hitJustPressed ||
            input.dashJustPressed ||
            stateKey !== lastSentKey ||
            now - lastSentTime > 45
          ) {
            lastSentKey = stateKey;
            lastSentTime = now;
            onSendOnlineInputRef.current(input);
          }
        }
        activeSim = onlineSimRef.current ?? localSimRef.current;
        if (onlineEventsRef.current.length > 0) {
          const evs = onlineEventsRef.current.splice(0, onlineEventsRef.current.length);
          handleEvents(evs, activeSim);
        }
      } else {
        activeSim = localSimRef.current;
        if (!paused && !soloGameOver) {
          const events = stepMatchSimulation(activeSim, input, null, dt);
          handleEvents(events, activeSim);
          if (activeSim.phase === 'over' && activeSim.winner && !soloReportedRef.current) {
            soloReportedRef.current = true;
            setSoloGameOver({
              winner: activeSim.winner,
              p1Score: activeSim.p1Score,
              p2Score: activeSim.p2Score,
              bestRally: activeSim.bestRally,
            });
            onSoloMatchEndRef.current(
              activeSim.winner === 'p1',
              activeSim.p1.smashes,
              activeSim.p1Score,
              activeSim.p2Score
            );
          }
        }
      }

      // Step VFX particles
      for (let i = particlePool.length - 1; i >= 0; i--) {
        const pt = particlePool[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particlePool.splice(i, 1);
      }
      if (shockwave) {
        shockwave.r += 420 * dt;
        shockwave.alpha -= 2.6 * dt;
        if (shockwave.alpha <= 0) shockwave = null;
      }

      // Update React HUD only when discrete score/rally changes
      const scoreKey = `${activeSim.p1Score}-${activeSim.p2Score}-${activeSim.rallyCount}`;
      if (scoreKey !== prevScoreKey) {
        prevScoreKey = scoreKey;
        setHudScore({
          p1: activeSim.p1Score,
          p2: activeSim.p2Score,
          rally: activeSim.rallyCount,
          deuce: isSimulationDeuce(activeSim.p1Score, activeSim.p2Score),
        });
      }

      // Update power bars directly via refs (no 60Hz React renders)
      const p1Pwr = Math.round(activeSim.p1.power);
      if (p1Pwr !== prevP1Power && p1PowerBarRef.current) {
        prevP1Power = p1Pwr;
        p1PowerBarRef.current.style.transform = `scaleX(${p1Pwr / 100})`;
      }
      const p2Pwr = Math.round(activeSim.p2.power);
      if (p2Pwr !== prevP2Power && p2PowerBarRef.current) {
        prevP2Power = p2Pwr;
        p2PowerBarRef.current.style.transform = `scaleX(${p2Pwr / 100})`;
      }
      const localFighter = yourSideRef.current === 'p1' ? activeSim.p1 : activeSim.p2;
      const isPowerFull = localFighter.power >= 100;
      setPowerReady((prev) => (prev === isPowerFull ? prev : isPowerFull));

      drawCourt(activeSim, nowSec);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, paused, soloGameOver, onlineResult, onlineEventsRef, onlineSimRef]);

  const activeSimSnapshot = mode === 'pvp' ? (onlineSimRef.current ?? localSimRef.current) : localSimRef.current;
  const matchEndModal = onlineResult
    ? {
        won: onlineResult.winner === yourSide,
        p1Score: onlineResult.p1Score,
        p2Score: onlineResult.p2Score,
        bestRally: onlineResult.bestRally,
        rewards: onlineResult.rewards,
        forfeit: onlineResult.forfeit,
      }
    : soloGameOver
      ? {
          won: soloGameOver.winner === 'p1',
          p1Score: soloGameOver.p1Score,
          p2Score: soloGameOver.p2Score,
          bestRally: soloGameOver.bestRally,
          rewards: {
            coins: soloGameOver.winner === 'p1' ? 75 : 30,
            gems: soloGameOver.winner === 'p1' ? 2 : 0,
            xp: soloGameOver.winner === 'p1' ? 85 : 35,
            eloDelta: 0,
          },
          forfeit: false,
        }
      : null;

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const baseEl = joystickBaseRef.current;
    if (!baseEl) return;
    const rect = baseEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(24, rect.width * 0.36);
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    // Un-rotate 90deg clockwise screen coordinates when portrait phone is rotated into landscape
    let dx = isPortraitRotatedRef.current ? rawDy : rawDx;
    let dy = isPortraitRotatedRef.current ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    joystickVecRef.current = {
      x: Math.abs(nx) < 0.16 ? 0 : nx,
      y: Math.abs(ny) < 0.16 ? 0 : ny,
    };
    if (joystickThumbRef.current) {
      const invScale = 1 / Math.max(0.5, layoutScaleRef.current);
      joystickThumbRef.current.style.transform = `translate(${dx * invScale}px, ${dy * invScale}px)`;
    }
  };

  const handleJoystickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    soundFx.unlock();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic pointer doesn't support capture
    }
    joystickPointerIdRef.current = e.pointerId;
    setJoystickActive(true);
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoystickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoystickPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    joystickPointerIdRef.current = null;
    joystickVecRef.current = { x: 0, y: 0 };
    if (joystickThumbRef.current) {
      joystickThumbRef.current.style.transform = 'translate(0px, 0px)';
    }
    setJoystickActive(false);
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  const handleTouchPointerDown = (btnId: ActionTouchId, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    soundFx.unlock();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic pointer doesn't support capture
    }
    const alreadyHeld = actionPointersRef.current.get(e.pointerId) === btnId;
    actionPointersRef.current.set(e.pointerId, btnId);
    recomputeTouchHeld();
    if (!alreadyHeld) {
      const intent = ACTION_BTN_STYLES[btnId].intent;
      if (intent) {
        justHitRef.current = true;
        justHitTypeRef.current = intent;
      } else if (btnId === 'dash') {
        justDashRef.current = true;
      }
    }
  };

  const handleTouchPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (actionPointersRef.current.has(e.pointerId)) {
      actionPointersRef.current.delete(e.pointerId);
      recomputeTouchHeld();
    }
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  const triggerEmote = (txt: string) => {
    showEmoteBubble(yourSide, txt, true);
    setEmoteOpen(false);
    if (mode === 'pvp') {
      onSendEmote(txt);
    } else {
      if (botEmoteTimerRef.current) clearTimeout(botEmoteTimerRef.current);
      botEmoteTimerRef.current = setTimeout(() => {
        const replies = ['Nice Shot!', 'Good Luck!', "Let's Go!", 'GG!'];
        const reply = replies[Math.floor(Math.random() * replies.length)];
        showEmoteBubble('p2', reply, true);
      }, 750);
    }
  };

  const toggleFullscreen = async () => {
    if (isFullscreenActive()) {
      await exitFullscreenSafe();
      setIsFullscreen(false);
    } else {
      // Always target documentElement so :fullscreen UA sizing never overrides shellRef's rotated landscape bounds
      const entered = await requestFullscreenLandscape(document.documentElement);
      setIsFullscreen(entered);
    }
  };

  const handleExit = () => {
    void exitFullscreenSafe();
    onExitArena();
  };

  return (
    <div
      ref={shellRef}
      data-testid="match-arena-shell"
      data-rotated={isPortraitRotated ? 'true' : 'false'}
      style={shellGeo.style}
      className="arena-landscape-shell fixed z-50 bg-[#071122] flex flex-col overflow-hidden select-none"
    >
      {/* World-Matched Top Match HUD */}
      {isUprightPortrait ? (
        <div className="px-3 py-2 bg-[#091529]/95 border-b border-slate-800 flex flex-col gap-1.5 shrink-0 z-20">
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2 min-w-0">
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-emerald-400 truncate max-w-[92px]">
                  {activeSimSnapshot.p1.name}
                </div>
                <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                  <div
                    ref={p1PowerBarRef}
                    className="h-full bg-amber-400 origin-left"
                    style={{ transform: 'scaleX(0)' }}
                  />
                </div>
              </div>
              <div className="font-mono-num text-xl font-extrabold text-white">{hudScore.p1}</div>
            </div>

            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 font-mono-num shrink-0">
              {hudScore.deuce ? 'DEUCE' : `RALLY ${hudScore.rally}`}
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <div className="font-mono-num text-xl font-extrabold text-white">{hudScore.p2}</div>
              <div className="min-w-0 text-right">
                <div className="text-[11px] font-extrabold text-sky-400 truncate max-w-[92px]">
                  {activeSimSnapshot.p2.name}
                </div>
                <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5 ml-auto">
                  <div
                    ref={p2PowerBarRef}
                    className="h-full bg-amber-400 origin-left"
                    style={{ transform: 'scaleX(0)' }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 w-full">
            <div className="text-[10px] text-slate-400 font-mono-num truncate">
              {mode === 'pvp'
                ? settings.showPerf && pingMs !== null && pingMs !== undefined
                  ? `ONLINE PvP · ${pingMs}ms`
                  : 'ONLINE PvP'
                : `SOLO · ${botDifficulty.toUpperCase()}`}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                data-testid="emote-toggle-btn"
                aria-label="Send emote"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundFx.unlock();
                  setEmoteOpen((v) => !v);
                }}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 inline-flex items-center justify-center cursor-pointer"
              >
                <Smile className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="touchpad-toggle-btn"
                aria-label="Toggle touch buttons"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowTouchPad((v) => !v);
                }}
                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                  showTouchPad ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="orientation-toggle-btn"
                aria-label="Toggle portrait or landscape view"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOrientationPref((prev) => (prev === 'landscape' ? 'portrait' : 'landscape'));
                }}
                className="w-8 h-8 rounded-lg bg-amber-500/20 hover:bg-slate-700 text-amber-300 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="fullscreen-toggle-btn"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  void toggleFullscreen();
                }}
                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                  isFullscreen ? 'bg-sky-500/25 text-sky-300' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Toggle sound"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundFx.unlock();
                  setMuted((m) => !m);
                }}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {mode === 'solo' ? (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause match"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setPaused((p) => !p);
                  }}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
                >
                  {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              ) : null}
              <button
                type="button"
                tabIndex={-1}
                aria-label="Exit match"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleExit();
                }}
                className="w-8 h-8 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-11 sm:h-13 px-3 sm:px-5 bg-[#091529]/95 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0 z-20">
          {/* P1 Plate */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-emerald-400 truncate max-w-[120px]">
                {activeSimSnapshot.p1.name}
              </div>
              <div className="w-20 sm:w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                <div
                  ref={p1PowerBarRef}
                  className="h-full bg-amber-400 origin-left"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-white">{hudScore.p1}</div>
          </div>

          {/* Center Rally + Ping */}
          <div className="flex flex-col items-center text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 font-mono-num">
              {hudScore.deuce ? 'DEUCE' : `RALLY ${hudScore.rally}`}
            </div>
            <div className="text-[10px] text-slate-400 font-mono-num">
              {mode === 'pvp'
                ? settings.showPerf && pingMs !== null && pingMs !== undefined
                  ? `ONLINE PvP · ${pingMs}ms`
                  : 'ONLINE PvP'
                : `SOLO · ${botDifficulty.toUpperCase()}`}
            </div>
          </div>

          {/* P2 Plate + Controls */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-white">{hudScore.p2}</div>
            <div className="min-w-0 text-right hidden sm:block">
              <div className="text-xs font-extrabold text-sky-400 truncate max-w-[120px]">
                {activeSimSnapshot.p2.name}
              </div>
              <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1 ml-auto">
                <div
                  ref={p2PowerBarRef}
                  className="h-full bg-amber-400 origin-left"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 ml-1">
              <button
                type="button"
                tabIndex={-1}
                data-testid="emote-toggle-btn"
                aria-label="Send emote"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundFx.unlock();
                  setEmoteOpen((v) => !v);
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 inline-flex items-center justify-center cursor-pointer"
              >
                <Smile className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="touchpad-toggle-btn"
                aria-label="Toggle touch buttons"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowTouchPad((v) => !v);
                }}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                  showTouchPad ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
              </button>
              {isPortraitViewport ? (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="orientation-toggle-btn"
                  aria-label="Toggle portrait or landscape view"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setOrientationPref((prev) => (prev === 'landscape' ? 'portrait' : 'landscape'));
                  }}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 inline-flex items-center justify-center cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              ) : null}
              <button
                type="button"
                tabIndex={-1}
                data-testid="fullscreen-toggle-btn"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  void toggleFullscreen();
                }}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                  isFullscreen ? 'bg-sky-500/25 text-sky-300' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Toggle sound"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundFx.unlock();
                  setMuted((m) => !m);
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {mode === 'solo' ? (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause match"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setPaused((p) => !p);
                  }}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
                >
                  {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              ) : null}
              <button
                type="button"
                tabIndex={-1}
                aria-label="Exit match"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleExit();
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Court Canvas Container */}
      <div
        className={`relative flex-1 flex justify-center overflow-hidden bg-[#071122] ${
          isUprightPortrait ? 'items-start pt-4 pb-68' : 'items-center'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={WORLD_W}
          height={WORLD_H}
          className="w-full h-full object-contain"
        />

        {/* Quick Emote Picker (Solo & Online PvP) */}
        {emoteOpen ? (
          <div className="absolute top-3 right-4 z-30 bg-slate-900 border border-slate-700 rounded-xl p-2 flex flex-wrap max-w-xs gap-1.5 shadow-xl">
            {QUICK_EMOTES.map((txt) => (
              <button
                key={txt}
                type="button"
                onClick={() => triggerEmote(txt)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-xs font-bold text-white cursor-pointer"
              >
                {txt}
              </button>
            ))}
          </div>
        ) : null}

        {/* Floating Emote Bubble */}
        {activeEmoteBubble ? (
          <div
            data-testid="active-emote-bubble"
            className={`absolute top-6 z-20 px-3.5 py-1.5 rounded-xl bg-white text-slate-950 text-xs font-extrabold shadow-lg ${
              activeEmoteBubble.side === 'p1' ? 'left-8' : 'right-8'
            }`}
          >
            {activeEmoteBubble.text}
          </div>
        ) : null}

        {/* Multi-Touch Virtual Joystick + Multiple Hit Types Overlay */}
        {showTouchPad ? (
          <div
            data-testid="touch-controls-overlay"
            className="absolute inset-0 pointer-events-none z-10 touch-none"
          >
            {/* Left-hand (or flipped) Analog Virtual Joystick for Move + Jump */}
            <div
              ref={joystickBaseRef}
              role="slider"
              aria-label="Movement and jump joystick"
              aria-valuenow={0}
              tabIndex={-1}
              data-testid="touch-joystick"
              data-active={joystickActive ? 'true' : 'false'}
              onPointerDown={handleJoystickPointerDown}
              onPointerMove={handleJoystickPointerMove}
              onPointerUp={handleJoystickPointerEnd}
              onPointerCancel={handleJoystickPointerEnd}
              onLostPointerCapture={handleJoystickPointerEnd}
              style={{
                left: `${
                  isUprightPortrait
                    ? Math.max(18, Math.min(82, normalizedLayout.touchOffsets.joystick.x))
                    : normalizedLayout.touchOffsets.joystick.x
                }%`,
                top: `${
                  isUprightPortrait
                    ? Math.max(68, Math.min(88, 60 + (normalizedLayout.touchOffsets.joystick.y - 50) * 0.65))
                    : normalizedLayout.touchOffsets.joystick.y
                }%`,
                opacity: joystickActive ? Math.min(1, normalizedLayout.opacity + 0.12) : normalizedLayout.opacity,
                transform: `translate(-50%, -50%) scale(${normalizedLayout.scale})`,
              }}
              className={`pointer-events-auto absolute w-28 h-28 rounded-full border-2 bg-slate-950/55 shadow-xl touch-none flex items-center justify-center ${
                joystickActive ? 'border-emerald-400 ring-2 ring-emerald-400/50' : 'border-slate-400/60'
              }`}
            >
              {/* Directional ring markers */}
              <span className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] font-extrabold text-amber-300 tracking-wider">
                ▲ {lang === 'bn' ? 'লাফ' : 'JUMP'}
              </span>
              <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-300">
                ◀
              </span>
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-300">
                ▶
              </span>
              <div className="pointer-events-none w-12 h-12 rounded-full border border-slate-600/70" />
              {/* Draggable Thumb Puck */}
              <div
                ref={joystickThumbRef}
                data-testid="touch-joystick-thumb"
                className={`pointer-events-none absolute w-12 h-12 rounded-full border-2 shadow-lg transition-colors ${
                  joystickActive
                    ? 'bg-emerald-400 border-white'
                    : 'bg-slate-200/90 border-slate-400'
                }`}
              />
            </div>

            {/* Right-hand Action Buttons: Dash + 4 Distinct Hit Types (Clear, Drop, Drive, Smash) */}
            {(Object.keys(ACTION_BTN_STYLES) as ActionTouchId[]).map((btnId) => {
              const pos = normalizedLayout.touchOffsets[btnId];
              const meta = ACTION_BTN_STYLES[btnId];
              const isHeld = pressedActions[btnId];
              const isSmashPowered = btnId === 'hit_smash' && powerReady;
              const adjLeft = isUprightPortrait ? Math.max(12, Math.min(89, pos.x)) : pos.x;
              const adjTop = isUprightPortrait
                ? Math.max(64, Math.min(91, 60 + (pos.y - 50) * 0.72))
                : pos.y;
              return (
                <button
                  key={btnId}
                  type="button"
                  tabIndex={-1}
                  data-testid={`touch-btn-${btnId}`}
                  data-active={isHeld ? 'true' : 'false'}
                  onPointerDown={(e) => handleTouchPointerDown(btnId, e)}
                  onPointerUp={handleTouchPointerEnd}
                  onPointerCancel={handleTouchPointerEnd}
                  onLostPointerCapture={handleTouchPointerEnd}
                  style={{
                    left: `${adjLeft}%`,
                    top: `${adjTop}%`,
                    opacity: isHeld ? Math.min(1, normalizedLayout.opacity + 0.14) : normalizedLayout.opacity,
                    transform: `translate(-50%, -50%) scale(${normalizedLayout.scale * (isHeld ? 0.92 : 1)})`,
                  }}
                  className={`pointer-events-auto absolute rounded-full border-2 shadow-lg touch-none transition-transform flex flex-col items-center justify-center leading-tight ${
                    btnId === 'hit_smash'
                      ? 'w-[70px] h-[70px]'
                      : btnId === 'dash'
                        ? 'w-[54px] h-[54px]'
                        : 'w-[58px] h-[58px]'
                  } ${
                    isSmashPowered
                      ? 'bg-gradient-to-br from-amber-300 to-orange-500 border-white text-slate-950 ring-4 ring-amber-400/50'
                      : meta.cls
                  } ${isHeld ? 'ring-2 ring-white brightness-125' : ''}`}
                >
                  <span className="text-[11px] font-extrabold">
                    {isSmashPowered ? (lang === 'bn' ? 'পাওয়ার!' : 'POWER!') : meta[lang]}
                  </span>
                  <span className="text-[8px] font-bold opacity-80">
                    {lang === 'bn' ? meta.subBn : meta.subEn}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg bg-slate-950/75 border border-slate-800/80 text-[11px] font-semibold text-slate-300 whitespace-nowrap hidden md:block">
            {lang === 'bn'
              ? 'A/D সরানো · W লাফ · Shift ড্যাশ · J ক্লিয়ার · K ড্রপ · L ড্রাইভ · Space স্ম্যাশ'
              : 'A/D Move · W Jump · Shift Dash · J Clear · K Drop · L Drive · Space Smash'}
          </div>
        )}

        {/* Pause Modal */}
        {paused && !matchEndModal ? (
          <div className="absolute inset-0 z-30 bg-slate-950/75 flex items-center justify-center p-4">
            <div className="max-w-xs w-full bg-[#0f1d36] border border-slate-700 rounded-2xl p-6 text-center space-y-4">
              <h2 className="text-xl font-extrabold text-white">
                {lang === 'bn' ? 'খেলা বিরতি' : 'Match Paused'}
              </h2>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                {lang === 'bn' ? 'চালিয়ে যান' : 'Resume Match'}
              </button>
              <button
                type="button"
                onClick={resetSoloMatch}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{lang === 'bn' ? 'পুনরায় শুরু' : 'Restart'}</span>
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="w-full py-2.5 rounded-xl bg-rose-600/80 hover:bg-rose-500 text-white font-bold text-sm cursor-pointer"
              >
                {lang === 'bn' ? 'লবিতে ফিরুন' : 'Exit to Lobby'}
              </button>
            </div>
          </div>
        ) : null}

        {/* End-of-Match Victory / Defeat Modal */}
        {matchEndModal ? (
          <div className="absolute inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="max-w-sm w-full bg-[#0f1d36] border border-slate-700 rounded-2xl p-6 text-center space-y-4">
              <div
                className={`text-xs font-extrabold uppercase tracking-wider ${
                  matchEndModal.won ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {matchEndModal.forfeit
                  ? lang === 'bn'
                    ? 'প্রতিপক্ষ প্রস্থান করেছেন'
                    : 'Opponent Disconnected'
                  : mode === 'pvp'
                    ? 'Online Ranked Match'
                    : 'Solo Practice'}
              </div>
              <h2 className="text-2xl font-extrabold font-display text-white">
                {matchEndModal.won
                  ? lang === 'bn'
                    ? 'অভিনন্দন! বিজয়ী!'
                    : 'Victory!'
                  : lang === 'bn'
                    ? 'ম্যাচ সমাপ্ত'
                    : 'Defeat'}
              </h2>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-900 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">SCORE</div>
                  <div className="font-mono-num text-base font-extrabold text-white">
                    {matchEndModal.p1Score}-{matchEndModal.p2Score}
                  </div>
                </div>
                <div className="bg-slate-900 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">COINS</div>
                  <div className="font-mono-num text-base font-extrabold text-amber-300">
                    +{matchEndModal.rewards.coins}
                  </div>
                </div>
                <div className="bg-slate-900 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">
                    {mode === 'pvp' ? 'SEASON PTS' : 'BEST RALLY'}
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-emerald-400">
                    {mode === 'pvp'
                      ? `${
                          (matchEndModal.rewards.seasonRatingDelta ?? matchEndModal.rewards.eloDelta) >= 0
                            ? '+'
                            : ''
                        }${matchEndModal.rewards.seasonRatingDelta ?? matchEndModal.rewards.eloDelta}`
                      : matchEndModal.bestRally}
                  </div>
                </div>
              </div>

              {/* Post-Match Season Progress Summary */}
              {(() => {
                const seasonScore = profile.seasonRating ?? profile.rating;
                const prog = getRankTierProgress(seasonScore);
                const claimableCount = getActiveCatalogItems().filter((item) =>
                  isMilestoneClaimable(profile, item)
                ).length;
                return (
                  <div
                    data-testid="post-match-season-summary"
                    className="bg-slate-900/90 border border-slate-700/70 rounded-xl p-3 text-left space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-300">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>{getRankTierLabel(prog.tier, lang)}</span>
                      </span>
                      <span className="font-mono-num font-bold text-slate-300">
                        {seasonScore} PTS
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all"
                        style={{ width: `${Math.round(prog.pct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>
                        {prog.nextTier
                          ? lang === 'bn'
                            ? `${getRankTierLabel(prog.nextTier, lang)} হতে আর ${prog.pointsToNext} পয়েন্ট`
                            : `${prog.pointsToNext} pts to ${getRankTierLabel(prog.nextTier, lang)}`
                          : lang === 'bn'
                            ? 'সর্বোচ্চ মাস্টার টায়ার!'
                            : 'Max Master Tier Reached!'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-emerald-300">
                        <Flame className="w-3 h-3 text-amber-400" />
                        {profile.winStreak}W · +{matchEndModal.rewards.xp} XP
                      </span>
                    </div>
                    {matchEndModal.rewards.gems > 0 ? (
                      <div className="text-[10px] font-bold text-sky-300">
                        +{matchEndModal.rewards.gems} {lang === 'bn' ? 'ফ্রি জেমস অর্জিত!' : 'Gems earned!'}
                      </div>
                    ) : null}
                    {claimableCount > 0 ? (
                      <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200">
                        <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          {lang === 'bn'
                            ? `${claimableCount}টি ফ্রি VIP আইটেম ক্লেইম করার জন্য প্রস্তুত!`
                            : `${claimableCount} Free VIP Milestone${claimableCount > 1 ? 's' : ''} ready to claim in Shop!`}
                        </span>
                      </div>
                    ) : null}
                  </div>
                );
              })()}

              {mode === 'pvp' ? (
                <button
                  type="button"
                  data-start="true"
                  disabled={rematchVoted}
                  onClick={() => {
                    setRematchVoted(true);
                    onVoteRematch();
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm cursor-pointer"
                >
                  {rematchVoted
                    ? lang === 'bn'
                      ? 'প্রতিপক্ষের অপেক্ষায়...'
                      : 'Waiting for opponent...'
                    : lang === 'bn'
                      ? 'রিম্যাচ খেলুন'
                      : 'Vote Rematch'}
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={resetSoloMatch}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                >
                  {lang === 'bn' ? 'আবার খেলুন' : 'Play Again'}
                </button>
              )}

              <button
                type="button"
                onClick={handleExit}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm cursor-pointer"
              >
                {lang === 'bn' ? 'লবিতে ফিরুন' : 'Back to Lobby'}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
