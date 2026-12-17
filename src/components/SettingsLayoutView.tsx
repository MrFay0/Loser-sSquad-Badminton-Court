import React, { useRef, useState } from 'react';
import { Keyboard, RotateCcw, Save, Sliders, Volume2 } from 'lucide-react';
import { Lang } from '../courtRules';
import {
  BUTTON_LAYOUT_PRESETS,
  ButtonLayoutConfig,
  DEFAULT_KEY_BINDINGS,
  GameSettings,
  KeyActionId,
  PlayerProfile,
  TouchActionId,
  createDefaultButtonLayout,
  createDefaultSettings,
  normalizeButtonLayout,
} from '../shared/catalog';
import { soundFx } from '../game/soundFx';

interface SettingsLayoutViewProps {
  lang: Lang;
  profile: PlayerProfile;
  onSave: (settings: GameSettings, buttonLayout: ButtonLayoutConfig) => Promise<void>;
}

const TOUCH_LABELS: Record<TouchActionId, { bn: string; en: string; accent: string }> = {
  joystick: {
    bn: 'জয়স্টিক',
    en: 'Joystick',
    accent: 'bg-slate-900/90 border-emerald-400 text-emerald-300',
  },
  dash: {
    bn: 'ড্যাশ',
    en: 'Dash',
    accent: 'bg-slate-800/90 border-sky-400 text-sky-200',
  },
  hit_clear: {
    bn: 'ক্লিয়ার',
    en: 'Clear',
    accent: 'bg-emerald-500 border-emerald-200 text-slate-950',
  },
  hit_drop: {
    bn: 'ড্রপ',
    en: 'Drop',
    accent: 'bg-indigo-500 border-indigo-200 text-white',
  },
  hit_drive: {
    bn: 'ড্রাইভ',
    en: 'Drive',
    accent: 'bg-cyan-400 border-cyan-100 text-slate-950',
  },
  hit_smash: {
    bn: 'স্ম্যাশ',
    en: 'Smash',
    accent: 'bg-amber-500 border-amber-200 text-slate-950',
  },
};

const KEY_LABELS: Record<KeyActionId, { bn: string; en: string }> = {
  left: { bn: 'বামে যান', en: 'Move Left' },
  right: { bn: 'ডানে যান', en: 'Move Right' },
  jump: { bn: 'লাফ দিন', en: 'Jump' },
  dash: { bn: 'স্প্রিন্ট ড্যাশ', en: 'Sprint Dash' },
  hit_clear: { bn: 'ক্লিয়ার শট (হাই লব)', en: 'Clear Shot (High Lob)' },
  hit_drop: { bn: 'ড্রপ শট (নেট)', en: 'Drop Shot (Net)' },
  hit_drive: { bn: 'ড্রাইভ শট (ফ্ল্যাট)', en: 'Drive Shot (Flat)' },
  hit_smash: { bn: 'স্ম্যাশ / পাওয়ার স্ম্যাশ', en: 'Smash / Power Smash' },
};

export const SettingsLayoutView: React.FC<SettingsLayoutViewProps> = ({
  lang,
  profile,
  onSave,
}) => {
  const [settings, setSettings] = useState<GameSettings>(() => ({ ...profile.settings }));
  const [layout, setLayout] = useState<ButtonLayoutConfig>(() =>
    normalizeButtonLayout(profile.buttonLayout)
  );
  const [listeningKey, setListeningKey] = useState<KeyActionId | null>(null);
  const [draggingBtn, setDraggingBtn] = useState<TouchActionId | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingBtn || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const isRotated = Boolean(stageRef.current.closest('[data-rotated="true"]'));
    const xPct = isRotated
      ? Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100))
      : Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = isRotated
      ? Math.max(18, Math.min(88, (1 - (e.clientX - rect.left) / rect.width) * 100))
      : Math.max(18, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    setLayout((prev) => ({
      ...prev,
      preset: 'custom',
      touchOffsets: {
        ...prev.touchOffsets,
        [draggingBtn]: { x: Math.round(xPct), y: Math.round(yPct) },
      },
    }));
  };

  const applyPreset = (presetId: Exclude<ButtonLayoutConfig['preset'], 'custom'>) => {
    const p = BUTTON_LAYOUT_PRESETS[presetId];
    setLayout((prev) => ({
      ...prev,
      preset: presetId,
      leftHanded: p.leftHanded,
      touchOffsets: { ...p.touchOffsets },
    }));
  };

  const handleKeyCapture = (e: React.KeyboardEvent, action: KeyActionId) => {
    if (listeningKey !== action) return;
    e.preventDefault();
    e.stopPropagation();
    setLayout((prev) => ({
      ...prev,
      keyBindings: {
        ...prev.keyBindings,
        [action]: e.code,
      },
    }));
    setListeningKey(null);
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await onSave(settings, layout);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(createDefaultSettings(lang));
    setLayout(createDefaultButtonLayout());
  };

  return (
    <div className="h-full min-h-0 grid grid-cols-1 @xl:grid-cols-12 gap-2.5 @3xl:gap-4 items-stretch overflow-y-auto @xl:overflow-hidden">
      {/* Left: Scrollable Audio, Graphics, Language & Keyboard Remapping */}
      <aside className="@xl:col-span-5 bg-[#0a1324]/85 border border-white/10 rounded-xl p-2.5 @3xl:p-4 flex flex-col gap-2.5 backdrop-blur-md min-h-0">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5 shrink-0">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>{lang === 'bn' ? 'গেম সেটিংস ও কন্ট্রোল' : 'SYSTEM & CONTROLS'}</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              soundFx.volume = settings.masterVolume;
              soundFx.enabled = settings.sfxEnabled;
              soundFx.ambienceEnabled = settings.ambienceEnabled;
              soundFx.unlock();
              soundFx.playWhistle('start');
            }}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-300 cursor-pointer"
          >
            {lang === 'bn' ? 'সাউন্ড টেস্ট' : 'Test SFX'}
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3 text-sm">
          <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                {lang === 'bn' ? 'মাস্টার ভলিউম' : 'Master Volume'}
              </span>
              <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.masterVolume * 100)}
              onChange={(e) =>
                setSettings((s) => ({ ...s, masterVolume: Number(e.target.value) / 100 }))
              }
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <div className="bg-[#070d19]/75 border border-white/8 rounded-lg px-3 divide-y divide-white/8">
            <label className="flex items-center justify-between py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'সাউন্ড ইফেক্ট (SFX)' : 'Sound Effects (SFX)'}
              </span>
              <input
                type="checkbox"
                checked={settings.sfxEnabled}
                onChange={(e) => setSettings((s) => ({ ...s, sfxEnabled: e.target.checked }))}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <label className="flex items-center justify-between py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'দর্শক ও কোর্ট অ্যাম্বিয়েন্স' : 'Crowd & Court Ambience'}
              </span>
              <input
                type="checkbox"
                checked={settings.ambienceEnabled}
                onChange={(e) => setSettings((s) => ({ ...s, ambienceEnabled: e.target.checked }))}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <label className="flex items-center justify-between py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'স্ক্রিন শেক ইফেক্ট' : 'Impact Screen Shake'}
              </span>
              <input
                type="checkbox"
                checked={settings.screenShake}
                onChange={(e) => setSettings((s) => ({ ...s, screenShake: e.target.checked }))}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <label className="flex items-center justify-between py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'পিং ও পারফরম্যান্স দেখান' : 'Show Network Ping Overlay'}
              </span>
              <input
                type="checkbox"
                checked={settings.showPerf}
                onChange={(e) => setSettings((s) => ({ ...s, showPerf: e.target.checked }))}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'পার্টিকল কোয়ালিটি' : 'Particle Quality'}
              </span>
              <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-white/10">
                {(['low', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, particles: q }))}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold capitalize cursor-pointer ${
                      settings.particles === q ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'ভাষা / Language' : 'Language / ভাষা'}
              </span>
              <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-white/10">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, language: 'bn' }))}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    settings.language === 'bn' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, language: 'en' }))}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    settings.language === 'en' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          {/* Keyboard Remapping */}
          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 text-sky-400" />
              <span>{lang === 'bn' ? 'কীবোর্ড কী পরিবর্তন' : 'Keyboard Keybindings'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {(Object.keys(DEFAULT_KEY_BINDINGS) as KeyActionId[]).map((act) => {
                const isListening = listeningKey === act;
                return (
                  <div
                    key={act}
                    className="flex items-center justify-between bg-[#070d19]/80 border border-white/8 rounded-lg px-2.5 py-1.5 gap-2"
                  >
                    <span className="text-[11px] font-semibold text-slate-200 truncate">
                      {KEY_LABELS[act][lang]}
                    </span>
                    <button
                      type="button"
                      onClick={() => setListeningKey(act)}
                      onKeyDown={(e) => handleKeyCapture(e, act)}
                      className={`px-2 py-1 rounded text-[10px] font-mono-num font-bold cursor-pointer shrink-0 ${
                        isListening
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-emerald-300'
                      }`}
                    >
                      {isListening ? (lang === 'bn' ? 'চাপুন...' : 'Press...') : layout.keyBindings[act]}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Right: Interactive Drag-and-Drop Touch HUD Customizer */}
      <section className="@xl:col-span-7 bg-[#0a1324]/85 border border-white/10 rounded-xl p-2.5 @3xl:p-4 flex flex-col justify-between gap-2 backdrop-blur-md min-h-0">
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-extrabold text-white">
              {lang === 'bn' ? 'টাচ বাটন লেআউট কাস্টমাইজার' : 'TACTICAL HUD & TOUCH LAYOUT'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? 'বাটন ড্র্যাগ করে সাজান অথবা প্রিসেট বাছাই করুন'
                : 'Drag control nodes inside the 16:9 court preview or select a PUBG-style preset'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
          </button>
        </div>

        {/* Preset pills */}
        <div className="flex flex-wrap gap-1.5 shrink-0">
          {(Object.keys(BUTTON_LAYOUT_PRESETS) as Array<Exclude<ButtonLayoutConfig['preset'], 'custom'>>).map(
            (pid) => (
              <button
                key={pid}
                type="button"
                data-testid={`preset-${pid}`}
                onClick={() => applyPreset(pid)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  layout.preset === pid
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[#070d19] border border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {BUTTON_LAYOUT_PRESETS[pid].name[lang]}
              </button>
            )
          )}
        </div>

        {/* Interactive 16:9 Court Stage */}
        <div className="flex-1 min-h-0 flex items-center justify-center">
          <div
            ref={stageRef}
            onPointerMove={handleStagePointerMove}
            onPointerUp={() => setDraggingBtn(null)}
            onPointerLeave={() => setDraggingBtn(null)}
            className="relative w-full max-h-full aspect-video rounded-xl bg-gradient-to-b from-[#0b1930] to-[#0a2e2a] border-2 border-slate-700 overflow-hidden select-none touch-none"
          >
            <div className="absolute inset-x-6 bottom-6 h-px bg-emerald-400/35" />
            <div className="absolute left-1/2 bottom-6 top-1/2 w-0.5 bg-white/30 -translate-x-1/2" />
            <div className="absolute top-2.5 left-3.5 text-[11px] font-semibold text-slate-400">
              {lang === 'bn' ? 'ড্র্যাগ করে বাটনের স্থান বদলান' : 'Drag buttons to customize position'} ·{' '}
              {layout.preset}
            </div>

            {(Object.keys(TOUCH_LABELS) as TouchActionId[]).map((btnId) => {
              const pos = layout.touchOffsets[btnId];
              const meta = TOUCH_LABELS[btnId];
              const isJoy = btnId === 'joystick';
              return (
                <button
                  key={btnId}
                  type="button"
                  data-testid={`editor-btn-${btnId}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore
                    }
                    setDraggingBtn(btnId);
                  }}
                  onPointerUp={(e) => {
                    setDraggingBtn(null);
                    try {
                      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore
                    }
                  }}
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    opacity: layout.opacity,
                    transform: `translate(-50%, -50%) scale(${layout.scale})`,
                  }}
                  className={`absolute border-2 font-extrabold shadow-lg cursor-grab active:cursor-grabbing whitespace-nowrap touch-none flex items-center justify-center ${
                    isJoy
                      ? 'w-20 h-20 rounded-full text-[10px]'
                      : btnId === 'hit_smash'
                        ? 'w-14 h-14 rounded-full text-[11px]'
                        : 'w-12 h-12 rounded-full text-[10px]'
                  } ${meta.accent}`}
                >
                  {meta[lang]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scale & Opacity + Save Footer */}
        <div className="space-y-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-0.5">
                <span>{lang === 'bn' ? 'বাটন সাইজ' : 'Button Scale'}</span>
                <span className="font-mono-num">{layout.scale.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={75}
                max={140}
                value={Math.round(layout.scale * 100)}
                onChange={(e) =>
                  setLayout((l) => ({ ...l, scale: Number(e.target.value) / 100 }))
                }
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-0.5">
                <span>{lang === 'bn' ? 'বাটন স্বচ্ছতা' : 'Button Opacity'}</span>
                <span className="font-mono-num">{Math.round(layout.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={35}
                max={100}
                value={Math.round(layout.opacity * 100)}
                onChange={(e) =>
                  setLayout((l) => ({ ...l, opacity: Number(e.target.value) / 100 }))
                }
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <span className="text-xs font-semibold text-emerald-400">
              {savedNotice
                ? lang === 'bn'
                  ? 'সেটিংস ও বাটন লেআউট সেভ হয়েছে ✓'
                  : 'Settings & button layout saved ✓'
                : ''}
            </span>
            <button
              type="button"
              disabled={saving}
              data-testid="save-settings-btn"
              onClick={handleSaveAll}
              className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সেভ করুন' : 'SAVE CONFIG'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
