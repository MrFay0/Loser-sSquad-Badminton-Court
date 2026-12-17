export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}

export async function requestFullscreenLandscape(target?: HTMLElement | null): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const el = (target ?? document.documentElement) as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  let entered = isFullscreenActive();

  try {
    if (!entered) {
      if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
        entered = true;
      } else if (typeof el.webkitRequestFullscreen === 'function') {
        await Promise.resolve(el.webkitRequestFullscreen());
        entered = true;
      }
    }
  } catch {
    // Fullscreen may be blocked by browser policy or non-gesture call; CSS viewport fallback remains active
  }

  try {
    const orientation = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
      | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
    }
  } catch {
    // Orientation lock is optional (unsupported on desktop & iOS Safari)
  }

  return entered;
}

export async function exitFullscreenSafe(): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const orientation = window.screen?.orientation as
      | (ScreenOrientation & { unlock?: () => void })
      | undefined;
    orientation?.unlock?.();
  } catch {
    // Ignore
  }

  try {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      await document.exitFullscreen();
    } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
      await Promise.resolve(doc.webkitExitFullscreen());
    }
  } catch {
    // Ignore
  }
}

export interface LandscapeShellGeometry {
  isPortraitViewport: boolean;
  isPortraitRotated: boolean;
  widthPx: number;
  heightPx: number;
  style: {
    width: string;
    height: string;
    top: string;
    left: string;
    transform?: string;
    transformOrigin?: string;
  };
}

export function computeLandscapeShellGeometry(
  viewportW: number,
  viewportH: number,
  offsetLeft = 0,
  offsetTop = 0,
  pref: 'landscape' | 'portrait' = 'landscape'
): LandscapeShellGeometry {
  const safeW = Math.max(1, Math.round(viewportW));
  const safeH = Math.max(1, Math.round(viewportH));
  const isPortraitViewport = safeW < safeH && safeW <= 920;
  const isPortraitRotated = isPortraitViewport && pref === 'landscape';
  if (isPortraitRotated) {
    return {
      isPortraitViewport,
      isPortraitRotated: true,
      widthPx: safeH,
      heightPx: safeW,
      style: {
        width: `${safeH}px`,
        height: `${safeW}px`,
        top: `${offsetTop + safeH / 2}px`,
        left: `${offsetLeft + safeW / 2}px`,
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      },
    };
  }
  return {
    isPortraitViewport,
    isPortraitRotated: false,
    widthPx: safeW,
    heightPx: safeH,
    style: {
      width: `${safeW}px`,
      height: `${safeH}px`,
      top: `${offsetTop}px`,
      left: `${offsetLeft}px`,
    },
  };
}
