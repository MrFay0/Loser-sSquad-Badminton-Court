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
    const xPct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(18, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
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
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Audio, Graphics & Language */}
        <div className="lg:col-span-5 bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span>{lang === 'bn' ? 'গেম সেটিংস' : 'Game Settings'}</span>
            </h2>
          </div>

          <div className="space-y-4 text-sm">
            <div>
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

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFx.volume = settings.masterVolume;
                  soundFx.enabled = settings.sfxEnabled;
                  soundFx.ambienceEnabled = settings.ambienceEnabled;
                  soundFx.unlock();
                  soundFx.playWhistle('start');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-300 cursor-pointer"
              >
                {lang === 'bn' ? 'হুইসেল ও সাউন্ড টেস্ট' : 'Test Whistle & SFX'}
              </button>
            </div>

            <label className="flex items-center justify-between py-2 border-t border-slate-800 cursor-pointer">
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

            <label className="flex items-center justify-between py-2 border-t border-slate-800 cursor-pointer">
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

            <label className="flex items-center justify-between py-2 border-t border-slate-800 cursor-pointer">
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

            <label className="flex items-center justify-between py-2 border-t border-slate-800 cursor-pointer">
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

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'পার্টিকল কোয়ালিটি' : 'Particle Quality'}
              </span>
              <div className="inline-flex bg-slate-900 p-1 rounded-lg border border-slate-800">
                {(['low', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, particles: q }))}
                    className={`px-3 py-1 rounded-md text-xs font-bold capitalize cursor-pointer ${
                      settings.particles === q ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'ভাষা / Language' : 'Language / ভাষা'}
              </span>
              <div className="inline-flex bg-slate-900 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, language: 'bn' }))}
                  className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                    settings.language === 'bn' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, language: 'en' }))}
                  className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                    settings.language === 'en' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          {/* Keyboard Remapping */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-sky-400" />
              <span>{lang === 'bn' ? 'কীবোর্ড কী পরিবর্তন' : 'Keyboard Keybindings'}</span>
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {(Object.keys(DEFAULT_KEY_BINDINGS) as KeyActionId[]).map((act) => {
                const isListening = listeningKey === act;
                return (
                  <div
                    key={act}
                    className="flex items-center justify-between bg-slate-900/75 border border-slate-800 rounded-xl px-3 py-2"
                  >
                    <span className="text-xs font-semibold text-slate-200">{KEY_LABELS[act][lang]}</span>
                    <button
                      type="button"
                      onClick={() => setListeningKey(act)}
                      onKeyDown={(e) => handleKeyCapture(e, act)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono-num font-bold cursor-pointer ${
                        isListening
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-emerald-300'
                      }`}
                    >
                      {isListening
                        ? lang === 'bn'
                          ? 'কী চাপুন...'
                          : 'Press key...'
                        : layout.keyBindings[act]}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Interactive Drag-and-Drop Touch Button Layout Editor */}
        <div className="lg:col-span-7 bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {lang === 'bn' ? 'টাচ বাটন লেআউট কাস্টমাইজার' : 'Touch Button Layout Editor'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'যেকোনো বাটন টেনে আপনার সুবিধা অনুযায়ী স্থানে বসান অথবা প্রিসেট বেছে নিন'
                  : 'Drag any control button inside the court preview or choose a preset below'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
            </button>
          </div>

          {/* Preset pills */}
          <div className="flex flex-wrap gap-2">
            {(Object.keys(BUTTON_LAYOUT_PRESETS) as Array<Exclude<ButtonLayoutConfig['preset'], 'custom'>>).map(
              (pid) => (
                <button
                  key={pid}
                  type="button"
                  data-testid={`preset-${pid}`}
                  onClick={() => applyPreset(pid)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    layout.preset === pid
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {BUTTON_LAYOUT_PRESETS[pid].name[lang]}
                </button>
              )
            )}
          </div>

          {/* Interactive 16:9 Court Stage */}
          <div
            ref={stageRef}
            onPointerMove={handleStagePointerMove}
            onPointerUp={() => setDraggingBtn(null)}
            onPointerLeave={() => setDraggingBtn(null)}
            className="relative w-full aspect-video rounded-xl bg-gradient-to-b from-[#0b1930] to-[#0a2e2a] border-2 border-slate-700 overflow-hidden select-none touch-none"
          >
            {/* Court guidelines decoration */}
            <div className="absolute inset-x-6 bottom-6 h-px bg-emerald-400/35" />
            <div className="absolute left-1/2 bottom-6 top-1/2 w-0.5 bg-white/30 -translate-x-1/2" />
            <div className="absolute top-3 left-4 text-[11px] font-semibold text-slate-400">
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

          {/* Scale & Opacity Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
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
              <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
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

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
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
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সেভ করুন' : 'Save Settings & Layout'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
