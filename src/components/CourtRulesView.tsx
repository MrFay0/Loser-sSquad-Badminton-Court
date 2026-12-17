import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardCheck,
  Gamepad2,
  HelpCircle,
  Search,
  ShieldCheck,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  COURT_SECTIONS,
  CourtFaq,
  FaqCategory,
  Lang,
  SectionId,
  filterFaqs,
  filterRules,
  toLocaleNumber,
} from '../courtRules';
import {
  EditableCourtRule,
  SiteContentConfig,
  SiteImageKey,
  SiteSectionId,
  cloneDefaultSiteContent,
} from '../shared/siteConfig';
import { KineticHeadline, MagneticPull, ScrollScrubStatement } from './VectorCourtMotion';

import clubFloodlightImg from '../assets/images/club_floodlight_action_1797483365121.jpg';
import heroCourtImg from '../assets/images/hero_badminton_court_1797480395312.jpg';
import equipmentImg from '../assets/images/court_equipment_showcase_1797480392253.jpg';
import doublesRallyImg from '../assets/images/court_doubles_rally_scene_1797483370852.jpg';

interface CourtRulesViewProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onOpenArena: (initialTab?: 'lobby' | 'locker' | 'shop' | 'leaderboard') => void;
  playerName?: string;
  siteContent?: SiteContentConfig;
}

const SECTION_LABEL_COLOR: Record<SectionId, string> = {
  fees: 'text-emerald-400',
  conduct: 'text-sky-400',
  'age-curfew': 'text-amber-400',
  'care-belongings': 'text-slate-300',
};

function resolveImage(
  key: SiteImageKey,
  customMap: Record<SiteImageKey, string>,
  overrideUrl?: string
): string {
  const candidates = [overrideUrl, customMap[key]];
  for (const c of candidates) {
    if (
      typeof c === 'string' &&
      c.trim().length > 0 &&
      (c.startsWith('https://') ||
        c.startsWith('http://') ||
        c.startsWith('/uploads/') ||
        c.startsWith('/') ||
        c.startsWith('data:image/'))
    ) {
      return c.trim();
    }
  }
  switch (key) {
    case 'brandLogo':
      return `${import.meta.env.BASE_URL}app-icon-1024.jpg`;
    case 'heroFloodlight':
      return clubFloodlightImg;
    case 'equipmentShowcase':
      return equipmentImg;
    case 'doublesRally':
      return doublesRallyImg;
    case 'courtSurface':
      return heroCourtImg;
  }
}

interface ProgressiveImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

const ProgressiveImage: React.FC<ProgressiveImageProps> = ({
  src,
  alt,
  className = '',
  style,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return (
    <div className="relative w-full h-full bg-[#0a1324] overflow-hidden">
      {!loaded && !errored ? (
        <div aria-hidden="true" className="absolute inset-0 skeleton-shimmer" />
      ) : null}
      {errored ? (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0e1b33] via-[#091224] to-[#062b22] flex items-center justify-center p-4 text-center">
          <span className="text-xs font-medium text-slate-300">{alt}</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          style={style}
          className={`${className} transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};

export const CourtRulesView: React.FC<CourtRulesViewProps> = ({
  lang,
  onChangeLang,
  onOpenArena,
  playerName,
  siteContent,
}) => {
  const content = useMemo(
    () => siteContent ?? cloneDefaultSiteContent(),
    [siteContent]
  );

  const copy = content.copy[lang];
  const storySteps = content.storySteps;
  const rulesList = content.rules;
  const checklistItems = content.checklist;
  const faqItems = content.faqs;
  const sectionOrder = content.sections;

  const isSectionEnabled = (id: SiteSectionId) => {
    const found = sectionOrder.find((s) => s.id === id);
    return found ? found.enabled : true;
  };

  const [activeSection, setActiveSection] = useState<SectionId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rulesExiting, setRulesExiting] = useState(false);
  const [rulesAnimKey, setRulesAnimKey] = useState(0);
  const [expandedRuleId, setExpandedRuleId] = useState<number | null>(rulesList[0]?.id ?? 1);
  const [faqCategory, setFaqCategory] = useState<FaqCategory | 'all'>('all');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(faqItems[0]?.id ?? null);
  const [lineCallView, setLineCallView] = useState<'disputed' | 'clear'>('disputed');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    fee: true,
    shuttle: true,
  });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [parallaxY, setParallaxY] = useState(0);
  const [scrubProgress, setScrubProgress] = useState(0);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);

  const walkthroughRef = useRef<HTMLElement | null>(null);
  const filterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const docRatio = max <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / max));
      setScrollProgress(docRatio);

      if (!prefersReduced) {
        setParallaxY(Math.min(30, window.scrollY * 0.065));
      }

      if (walkthroughRef.current) {
        const rect = walkthroughRef.current.getBoundingClientRect();
        const vh = window.innerHeight || 900;
        const start = vh * 0.82;
        const totalTravel = rect.height + vh * 0.35;
        const raw = totalTravel <= 0 ? 1 : (start - rect.top) / totalTravel;
        setScrubProgress(Math.max(0, Math.min(1, raw)));
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll('.reveal-section, .stagger-item'));
    if (nodes.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            el.classList.add('is-visible');
            el.removeAttribute('data-exit');
          } else {
            el.classList.remove('is-visible');
            el.setAttribute('data-exit', entry.boundingClientRect.top < 0 ? 'up' : 'down');
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );

    for (const el of nodes) {
      io.observe(el);
    }
    return () => io.disconnect();
  }, [lang, activeSection, searchQuery, faqCategory, sectionOrder, rulesList.length, faqItems.length]);

  useEffect(() => {
    const stepEls = Array.from(document.querySelectorAll('[data-story-step]'));
    if (stepEls.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.storyStep ?? 0);
            if (!Number.isNaN(idx)) {
              setActiveStoryIndex(idx);
            }
          }
        }
      },
      { threshold: 0.45, rootMargin: '-18% 0px -28% 0px' }
    );

    for (const el of stepEls) {
      io.observe(el);
    }
    return () => io.disconnect();
  }, [storySteps.length]);

  useEffect(() => {
    return () => {
      if (filterTimerRef.current !== null) {
        window.clearTimeout(filterTimerRef.current);
      }
    };
  }, []);

  const filteredRules = useMemo(
    () => filterRules(rulesList, activeSection, searchQuery) as EditableCourtRule[],
    [rulesList, activeSection, searchQuery]
  );
  const groupedSections = useMemo(
    () =>
      COURT_SECTIONS.map((sec) => ({
        section: sec,
        rules: filteredRules.filter((r) => r.sectionId === sec.id),
      })).filter((g) => g.rules.length > 0),
    [filteredRules]
  );

  const filteredFaqs = useMemo(
    () => filterFaqs(faqItems, faqCategory),
    [faqItems, faqCategory]
  );

  const checklistDoneCount = useMemo(
    () => checklistItems.filter((item) => checkedItems[item.id]).length,
    [checklistItems, checkedItems]
  );

  const handleSelectSection = (next: SectionId | 'all') => {
    if (next === activeSection) return;
    if (filterTimerRef.current !== null) {
      window.clearTimeout(filterTimerRef.current);
    }
    setRulesExiting(true);
    filterTimerRef.current = window.setTimeout(() => {
      setActiveSection(next);
      setRulesExiting(false);
      setRulesAnimKey((k) => k + 1);
    }, 170);
  };

  const handleResetFilters = () => {
    if (filterTimerRef.current !== null) {
      window.clearTimeout(filterTimerRef.current);
    }
    setRulesExiting(true);
    filterTimerRef.current = window.setTimeout(() => {
      setActiveSection('all');
      setSearchQuery('');
      setRulesExiting(false);
      setRulesAnimKey((k) => k + 1);
    }, 170);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  const activeStory = storySteps[activeStoryIndex] ?? storySteps[0];

  const renderSection = (secId: SiteSectionId): React.ReactNode => {
    switch (secId) {
      case 'hero':
        return (
          <section key="sec-hero" className="border-b border-white/10">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16 space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                <div
                  key={`hero-copy-${lang}`}
                  className="lg:col-span-6 flex flex-col justify-between gap-6 slide-enter-left"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-emerald-400 tracking-wide">
                        {copy.eyebrow}
                      </p>
                      <div
                        role="group"
                        aria-label="Language switcher"
                        className="inline-flex items-center bg-[#0d1628] border border-white/10 rounded-lg p-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => onChangeLang('bn')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer transition-all duration-200 whitespace-nowrap ${
                            lang === 'bn'
                              ? 'bg-emerald-500 text-slate-950 scale-[1.02]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          বাংলা
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeLang('en')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer transition-all duration-200 whitespace-nowrap ${
                            lang === 'en'
                              ? 'bg-emerald-500 text-slate-950 scale-[1.02]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          EN
                        </button>
                      </div>
                    </div>

                    <KineticHeadline
                      text={copy.title}
                      highlightAll
                      className="font-display font-extrabold tracking-wide leading-[1.15] text-balance"
                      style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.4rem)' }}
                    />

                    <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                      {copy.tagline}
                    </p>

                    <p className="text-xs font-medium text-emerald-400/90">
                      {copy.staticScheduleNote}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <MagneticPull>
                      <a
                        href="#rules-explorer"
                        className="btn-tactile btn-sweep btn-glow-trace px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                      >
                        <span>{copy.primaryCta}</span>
                        <ChevronDown className="w-4 h-4 btn-arrow-down" />
                      </a>
                    </MagneticPull>
                    <MagneticPull>
                      <a
                        href="#pre-match-checklist"
                        className="btn-tactile btn-sweep-dark btn-glow-trace px-4 py-2.5 rounded-lg border border-white/14 bg-[#0d1628] text-slate-200 hover:text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <ClipboardCheck className="w-4 h-4 text-emerald-400 btn-icon-tilt" />
                        <span>{copy.checklistCta}</span>
                      </a>
                    </MagneticPull>
                  </div>
                </div>

                <div className="lg:col-span-6 slide-enter-right">
                  <div className="relative h-68 sm:h-84 lg:h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#0d1628] border border-white/10">
                    <ProgressiveImage
                      src={resolveImage('heroFloodlight', content.images)}
                      alt={
                        lang === 'bn'
                          ? 'রাতে ফ্লাডলাইটে আলোকিত লুজার্স স্কোয়াড ব্যাডমিন্টন কোর্ট'
                          : "Loser's Squad outdoor green badminton court under evening floodlights"
                      }
                      className="w-full h-[112%] object-cover -mt-[4%] will-change-transform"
                      style={{ transform: `translate3d(0, ${parallaxY.toFixed(1)}px, 0)` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070d19]/92 via-[#070d19]/25 to-transparent pointer-events-none" />
                    <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                      <div>
                        <div className="text-sm sm:text-base font-bold font-display">
                          {copy.heroCaptionTitle}
                        </div>
                        <div className="text-xs sm:text-sm text-slate-300 mt-0.5">
                          {copy.heroCaptionSub}
                        </div>
                      </div>
                      {playerName ? (
                        <div className="text-xs text-emerald-300 font-semibold whitespace-nowrap">
                          {playerName}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-white/10 rounded-2xl bg-[#0d1628] divide-y sm:divide-y-0 sm:divide-x divide-white/10">
                <div className="p-5 sm:p-6 stagger-item" style={{ '--stagger': 0 } as React.CSSProperties}>
                  <div className="text-xs font-medium text-slate-400">{copy.kpi1Label}</div>
                  <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-white">
                    {copy.kpi1Val}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">{copy.kpi1Note}</div>
                </div>
                <div className="p-5 sm:p-6 stagger-item" style={{ '--stagger': 1 } as React.CSSProperties}>
                  <div className="text-xs font-medium text-slate-400">{copy.kpi2Label}</div>
                  <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-emerald-400">
                    {copy.kpi2Val}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">{copy.kpi2Note}</div>
                </div>
                <div className="p-5 sm:p-6 stagger-item" style={{ '--stagger': 2 } as React.CSSProperties}>
                  <div className="text-xs font-medium text-slate-400">{copy.kpi3Label}</div>
                  <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-amber-400">
                    {copy.kpi3Val}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">{copy.kpi3Note}</div>
                </div>
                <div className="p-5 sm:p-6 stagger-item" style={{ '--stagger': 3 } as React.CSSProperties}>
                  <div className="text-xs font-medium text-slate-400">{copy.kpi4Label}</div>
                  <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-rose-400">
                    {copy.kpi4Val}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">{copy.kpi4Note}</div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'walkthrough':
        if (storySteps.length === 0) return null;
        return (
          <section
            key="sec-walkthrough"
            id="club-walkthrough"
            ref={walkthroughRef}
            className="border-b border-white/10 py-12 sm:py-16"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
              <div className="reveal-section max-w-3xl space-y-4">
                <p className="text-xs font-semibold text-emerald-400">{copy.storyKicker}</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-white tracking-tight text-balance">
                  {copy.storyTitle}
                </h2>
                <ScrollScrubStatement
                  text={copy.scrubQuote}
                  progress={scrubProgress}
                  className="text-base sm:text-xl font-medium leading-relaxed pt-1"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6 space-y-5">
                  {storySteps.map((item, idx) => {
                    const isActive = activeStoryIndex === idx;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        data-story-step={idx}
                        onClick={() => setActiveStoryIndex(idx)}
                        style={{ '--stagger': idx } as React.CSSProperties}
                        className={`stagger-item w-full text-left rounded-2xl p-6 border transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'bg-[#111d33] border-emerald-400/55 shadow-[0_12px_32px_-12px_rgba(16,185,129,0.28)]'
                            : 'bg-[#0d1628]/70 border-white/10 hover:border-white/25 hover:bg-[#0d1628]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-mono-num font-bold text-emerald-400">
                            {item.kicker[lang]}
                          </span>
                          <span className="text-xs font-mono-num text-slate-400">
                            {item.badge[lang]}
                          </span>
                        </div>
                        <h3 className="mt-2 text-lg sm:text-xl font-bold font-display text-white">
                          {item.title[lang]}
                        </h3>
                        <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                          {item.summary[lang]}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {activeStory ? (
                  <div className="lg:col-span-6 lg:sticky lg:top-24 min-w-0 reveal-section">
                    <div className="rounded-2xl border border-white/12 bg-[#0d1628] overflow-hidden">
                      <div className="relative h-72 sm:h-96 overflow-hidden border-b border-white/10 bg-[#081020]">
                        {storySteps.map((step, idx) => {
                          const state =
                            idx === activeStoryIndex
                              ? 'active'
                              : idx < activeStoryIndex
                              ? 'past'
                              : 'upcoming';
                          return (
                            <div key={step.step} className="scrolly-slide" data-state={state}>
                              <ProgressiveImage
                                src={resolveImage(step.imageKey, content.images, step.customImageUrl)}
                                alt={step.imageAlt[lang]}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#070d19] via-[#070d19]/30 to-transparent pointer-events-none" />
                            </div>
                          );
                        })}

                        <div
                          key={`story-overlay-${activeStory.step}-${lang}`}
                          className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 slide-enter-up"
                        >
                          <div className="flex items-center justify-between text-xs font-mono-num text-emerald-400 font-bold">
                            <span>{activeStory.kicker[lang]}</span>
                            <span>
                              {toLocaleNumber(activeStoryIndex + 1, lang, 2)} /{' '}
                              {toLocaleNumber(storySteps.length, lang, 2)}
                            </span>
                          </div>
                          <h4 className="mt-1 text-lg sm:text-xl font-extrabold font-display text-white">
                            {activeStory.title[lang]}
                          </h4>
                        </div>
                      </div>

                      <div className="p-4 flex items-center justify-between gap-4 bg-[#070d19]/65">
                        <div className="flex items-center gap-2 flex-1">
                          {storySteps.map((step, idx) => (
                            <button
                              key={step.step}
                              type="button"
                              aria-label={step.title[lang]}
                              onClick={() => setActiveStoryIndex(idx)}
                              className={`h-1.5 flex-1 rounded-full transition-all duration-300 cursor-pointer ${
                                idx === activeStoryIndex
                                  ? 'bg-emerald-400'
                                  : idx < activeStoryIndex
                                  ? 'bg-emerald-500/45'
                                  : 'bg-white/12 hover:bg-white/25'
                              }`}
                            />
                          ))}
                        </div>
                        <MagneticPull>
                          <a
                            href="#rules-explorer"
                            onClick={() => handleSelectSection(activeStory.sectionId)}
                            className="btn-tactile btn-sweep-dark btn-glow-trace px-3.5 py-1.5 rounded-lg border border-white/12 bg-[#0d1628] text-xs font-semibold text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <span>{activeStory.badge[lang]}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 btn-arrow-diag" />
                          </a>
                        </MagneticPull>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        );

      case 'rules':
        return (
          <section
            key="sec-rules"
            id="rules-explorer"
            className="reveal-section bg-[#081020]/70 py-12 sm:py-16"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div key={`rules-hdr-${lang}`} className="slide-enter-up">
                  <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-white tracking-tight">
                    {copy.rulesHeading}
                  </h2>
                  <p className="mt-1.5 text-sm sm:text-base text-slate-300">{copy.rulesSub}</p>
                </div>

                <div
                  key={`count-${filteredRules.length}-${lang}`}
                  className="text-xs font-medium font-mono-num text-emerald-400 whitespace-nowrap slide-enter-up"
                >
                  {lang === 'bn'
                    ? `${toLocaleNumber(filteredRules.length, 'bn')}টি নিয়ম প্রদর্শিত হচ্ছে`
                    : `Showing ${filteredRules.length} of ${rulesList.length} rules`}
                </div>
              </div>

              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-[#0d1628] border border-white/10 rounded-2xl p-3 sm:p-4">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setRulesAnimKey((k) => k + 1);
                    }}
                    placeholder={copy.searchPlaceholder}
                    aria-label={copy.searchPlaceholder}
                    className="w-full pl-10 pr-9 py-2 text-sm bg-[#070d19] border border-white/12 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition-colors"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setRulesAnimKey((k) => k + 1);
                      }}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#070d19] border border-white/8 rounded-xl overflow-x-auto max-w-full min-w-0">
                  <button
                    type="button"
                    onClick={() => handleSelectSection('all')}
                    className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      activeSection === 'all'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {copy.allFilter} ({toLocaleNumber(rulesList.length, lang)})
                  </button>
                  {COURT_SECTIONS.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleSelectSection(sec.id)}
                      className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        activeSection === sec.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {sec.shortTitle[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rules-stage" data-exiting={rulesExiting ? 'true' : 'false'}>
                {groupedSections.length === 0 ? (
                  <div className="bg-[#0d1628] border border-white/10 rounded-2xl p-10 text-center space-y-3 slide-enter-up">
                    <p className="text-base font-bold text-white">{copy.emptyTitle}</p>
                    <p className="text-sm text-slate-400">{copy.emptyDesc}</p>
                    <MagneticPull>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="btn-tactile btn-sweep btn-glow-trace mt-2 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        {copy.resetBtn}
                      </button>
                    </MagneticPull>
                  </div>
                ) : (
                  <div key={rulesAnimKey} className="space-y-10">
                    {groupedSections.map(({ section, rules }) => (
                      <div key={section.id} className="space-y-4">
                        <div className="reveal-section flex items-baseline justify-between border-b border-white/10 pb-2.5">
                          <h3 className="text-lg sm:text-xl font-bold font-display text-white">
                            {toLocaleNumber(section.order, lang, 2)}. {section.title[lang]}
                          </h3>
                          <span className="text-xs font-medium font-mono-num text-slate-400">
                            {toLocaleNumber(rules.length, lang)}{' '}
                            {lang === 'bn' ? 'টি নিয়ম' : 'rules'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {rules.map((rule: EditableCourtRule, idx: number) => {
                            const isExpanded = expandedRuleId === rule.id;
                            return (
                              <article
                                key={rule.id}
                                id={`rule-card-${rule.id}`}
                                onPointerMove={handleCardPointerMove}
                                style={{ '--card-idx': idx, '--stagger': idx % 6 } as React.CSSProperties}
                                className="spotlight-dark-card stagger-item rule-card-enter rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
                              >
                                <div>
                                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                                    <span className={SECTION_LABEL_COLOR[rule.sectionId]}>
                                      {copy.rulePrefix} {toLocaleNumber(rule.id, lang, 2)}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>{section.shortTitle[lang]}</span>
                                  </div>

                                  <h4 className="mt-2 text-base sm:text-lg font-bold text-white">
                                    {rule.title[lang]}
                                  </h4>
                                  <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                                    {rule.description[lang]}
                                  </p>
                                </div>

                                <div className="pt-2.5 border-t border-white/8">
                                  <button
                                    type="button"
                                    aria-expanded={isExpanded}
                                    onClick={() => setExpandedRuleId(isExpanded ? null : rule.id)}
                                    className="w-full flex items-center justify-between text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                                  >
                                    <span>{copy.moreNote}</span>
                                    <ChevronDown
                                      className={`w-4 h-4 transition-transform duration-300 ${
                                        isExpanded ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </button>

                                  <div className="accordion-panel" data-open={isExpanded}>
                                    <div className="accordion-inner">
                                      <p className="mt-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                                        {rule.guidance?.[lang]}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        );

      case 'checklist':
        return (
          <section
            key="sec-checklist"
            id="pre-match-checklist"
            className="reveal-section border-t border-white/10 py-12 sm:py-16"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="max-w-2xl reveal-section">
                <p className="text-xs font-semibold text-emerald-400">{copy.toolkitKicker}</p>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-display text-white tracking-tight text-balance">
                  {copy.toolkitTitle}
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div
                  className="lg:col-span-6 min-w-0 stagger-item rounded-2xl border border-white/10 bg-[#0d1628] overflow-hidden flex flex-col"
                  style={{ '--stagger': 0 } as React.CSSProperties}
                >
                  <div className="relative h-48 border-b border-white/10">
                    <ProgressiveImage
                      src={resolveImage('equipmentShowcase', content.images)}
                      alt={
                        lang === 'bn'
                          ? 'ব্যাডমিন্টন র‍্যাকেট এবং প্রাকৃতিক ফেদার শাটলকক'
                          : 'Carbon badminton rackets and feather shuttlecocks on court surface'
                      }
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0d1628] via-[#0d1628]/25 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-5 right-5 flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold font-display text-white">
                        {copy.checklistTitle}
                      </span>
                      <span
                        key={checklistDoneCount}
                        className="text-xs font-mono-num font-bold text-emerald-400 whitespace-nowrap slide-enter-up"
                      >
                        {lang === 'bn'
                          ? `${toLocaleNumber(checklistDoneCount, 'bn')}/${toLocaleNumber(checklistItems.length, 'bn')}টি প্রস্তুত`
                          : `${checklistDoneCount} of ${checklistItems.length} ready`}
                      </span>
                    </div>
                  </div>

                  <div className="h-1 bg-white/8 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 origin-left transition-transform duration-300"
                      style={{
                        transform: `scaleX(${
                          checklistItems.length > 0 ? checklistDoneCount / checklistItems.length : 0
                        })`,
                      }}
                    />
                  </div>

                  <div className="p-5 space-y-2.5 flex-1">
                    {checklistItems.map((item, idx) => {
                      const checked = Boolean(checkedItems[item.id]);
                      return (
                        <label
                          key={item.id}
                          style={{ '--stagger': idx } as React.CSSProperties}
                          className="stagger-item flex items-start gap-3 p-2.5 rounded-xl border border-white/8 bg-[#070d19]/50 hover:border-emerald-400/35 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCheckedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-all duration-200 ${
                              checked
                                ? 'bg-emerald-500 border-emerald-500 text-slate-950 scale-105'
                                : 'border-slate-500 bg-transparent text-transparent scale-100'
                            }`}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                          <span
                            className={`text-xs sm:text-sm leading-snug transition-colors ${
                              checked ? 'text-slate-200' : 'text-slate-400'
                            }`}
                          >
                            {item.label[lang]}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div
                  className="lg:col-span-6 min-w-0 stagger-item rounded-2xl border border-white/10 bg-[#0d1628] overflow-hidden flex flex-col"
                  style={{ '--stagger': 1 } as React.CSSProperties}
                >
                  <div className="relative h-48 border-b border-white/10">
                    <ProgressiveImage
                      src={resolveImage('courtSurface', content.images)}
                      alt={
                        lang === 'bn'
                          ? 'মাঠের লাইন ও ফ্লাডলাইট প্যানোরামা'
                          : 'Illuminated outdoor badminton court surface lines'
                      }
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0d1628] via-[#0d1628]/30 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-5 right-5">
                      <div className="text-xs font-mono-num font-semibold text-emerald-400">
                        {copy.venueCardSub}
                      </div>
                      <h3 className="text-lg font-extrabold font-display text-white mt-0.5">
                        {copy.venueCardTitle}
                      </h3>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                    <p className="text-sm text-slate-300 leading-relaxed">{copy.venueSummary}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 bg-[#070d19] border border-white/10 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-white/10">
                      <div className="p-4">
                        <div className="text-xs text-slate-400">{copy.venueHoursLabel}</div>
                        <div className="mt-1 text-base font-extrabold font-mono-num text-white">
                          {copy.venueHoursVal}
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-400">{copy.venueCurfewLabel}</div>
                        <div className="mt-1 text-base font-extrabold font-mono-num text-emerald-400">
                          {copy.venueCurfewVal}
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-400">{copy.venueFeeLabel}</div>
                        <div className="mt-1 text-base font-extrabold font-mono-num text-amber-400">
                          {copy.kpi1Val}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#070d19] border border-white/10 rounded-xl p-4 sm:p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{copy.lineCallTitle}</span>
                        </span>
                        <div className="inline-flex items-center gap-1 bg-[#0d1628] border border-white/10 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => setLineCallView('disputed')}
                            className={`btn-tactile px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                              lineCallView === 'disputed'
                                ? 'bg-emerald-500 text-slate-950'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {copy.lineDisputed}
                          </button>
                          <button
                            type="button"
                            onClick={() => setLineCallView('clear')}
                            className={`btn-tactile px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                              lineCallView === 'clear'
                                ? 'bg-emerald-500 text-slate-950'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {copy.lineClear}
                          </button>
                        </div>
                      </div>
                      <p
                        key={`${lineCallView}-${lang}`}
                        className="text-xs sm:text-sm text-slate-300 leading-relaxed slide-enter-up"
                      >
                        {lineCallView === 'disputed' ? copy.lineDisputedAns : copy.lineClearAns}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'faq':
        return (
          <section
            key="sec-faq"
            id="faq"
            className="reveal-section border-t border-white/10 bg-[#081020]/65 py-12 sm:py-16"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div key={`faq-hdr-${lang}`} className="max-w-2xl slide-enter-up">
                  <p className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{copy.faqKicker}</span>
                  </p>
                  <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-display text-white tracking-tight text-balance">
                    {copy.faqTitle}
                  </h2>
                  <p className="mt-1.5 text-sm sm:text-base text-slate-300 leading-relaxed">
                    {copy.faqSub}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-[#0d1628] border border-white/10 rounded-xl overflow-x-auto max-w-full shrink-0">
                  {(
                    [
                      { id: 'all', label: copy.faqAll },
                      { id: 'reservations', label: copy.faqReservations },
                      { id: 'tournaments', label: copy.faqTournaments },
                      { id: 'general', label: copy.faqGeneral },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={`faq-filter-${tab.id}`}
                      onClick={() => setFaqCategory(tab.id)}
                      className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        faqCategory === tab.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                {filteredFaqs.map((faq: CourtFaq, idx: number) => {
                  const isOpen = expandedFaqId === faq.id;
                  return (
                    <article
                      key={faq.id}
                      data-testid={faq.id}
                      onPointerMove={handleCardPointerMove}
                      style={{ '--stagger': idx % 6 } as React.CSSProperties}
                      className="spotlight-dark-card stagger-item rounded-2xl p-5 sm:p-6"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedFaqId(isOpen ? null : faq.id)}
                        className="w-full text-left flex items-start justify-between gap-4 cursor-pointer"
                      >
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>{faq.tag[lang]}</span>
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                            {faq.question[lang]}
                          </h3>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 mt-1 shrink-0 text-emerald-400 transition-transform duration-300 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <div className="accordion-panel" data-open={isOpen}>
                        <div className="accordion-inner">
                          <p className="mt-3 pt-3 border-t border-white/8 text-xs sm:text-sm text-slate-300 leading-relaxed">
                            {faq.answer[lang]}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'companion':
        return (
          <section
            key="sec-companion"
            id="companion-app"
            className="reveal-section max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-14"
          >
            <div className="rounded-2xl border border-white/10 bg-[#0d1628] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-emerald-400">{copy.companionEyebrow}</p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-white tracking-tight text-balance">
                    {copy.companionTitle}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                    {copy.companionDesc}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <MagneticPull>
                    <a
                      href="#/game"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenArena('lobby');
                      }}
                      className="btn-tactile btn-sweep btn-glow-trace px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <Swords className="w-4 h-4 btn-icon-tilt" />
                      <span>{copy.companionBtn}</span>
                      <ArrowUpRight className="w-4 h-4 btn-arrow-diag" />
                    </a>
                  </MagneticPull>

                  <MagneticPull>
                    <a
                      href="#/game/leaderboard"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenArena('leaderboard');
                      }}
                      className="btn-tactile btn-sweep-dark btn-glow-trace px-4 py-2.5 rounded-lg border border-white/14 bg-[#070d19] text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Trophy className="w-4 h-4 text-amber-400 btn-icon-tilt" />
                      <span>{copy.companionLeaderboard}</span>
                    </a>
                  </MagneticPull>

                  <MagneticPull>
                    <a
                      href="#/game/locker"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenArena('locker');
                      }}
                      className="btn-tactile btn-sweep-dark btn-glow-trace px-4 py-2.5 rounded-lg border border-white/14 bg-[#070d19] text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <span>{copy.companionLocker}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 btn-arrow-diag" />
                    </a>
                  </MagneticPull>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[240px]">
                <ProgressiveImage
                  src={resolveImage('doublesRally', content.images)}
                  alt={
                    lang === 'bn'
                      ? 'ফ্লাডলাইটের নিচে ব্যাডমিন্টন নেট শট ও শাটলকক'
                      : 'Feather shuttlecock gliding above white badminton net under night floodlights'
                  }
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0d1628] via-transparent to-transparent hidden lg:block pointer-events-none" />
              </div>
            </div>
          </section>
        );

      case 'footer':
        return null;
    }
  };

  return (
    <div className="min-h-screen stadium-grid-bg text-slate-100 flex flex-col relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[520px] ambient-floodlight-loop -z-0"
      />

      <div
        aria-hidden="true"
        className="fixed right-[-140px] top-[18vh] w-[420px] h-[420px] rounded-full border border-emerald-400/[0.06] pointer-events-none -z-0 will-change-transform hidden lg:block"
        style={{
          transform: `translate3d(0, ${(-scrollProgress * 60).toFixed(1)}px, 0) rotate(${(
            scrollProgress * 36
          ).toFixed(1)}deg) scale(${(1 + scrollProgress * 0.08).toFixed(3)})`,
        }}
      >
        <div className="absolute inset-8 rounded-full border border-dashed border-amber-400/[0.07]" />
      </div>

      <div className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-transparent pointer-events-none">
        <div
          className="h-full bg-emerald-400 scroll-progress-bar"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      <header className="sticky top-0 z-40 bg-[#070d19]/88 border-b border-white/10 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 md:gap-8">
          <a
            href="#rules-top"
            className="text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5 min-w-0"
          >
            <img
              src={resolveImage('brandLogo', content.images)}
              alt="Loser's Squad Court"
              referrerPolicy="no-referrer"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover shrink-0 border border-white/15"
            />
            <span className="font-display truncate max-w-[140px] sm:max-w-none">{copy.brand}</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            {isSectionEnabled('walkthrough') && (
              <a
                href="#club-walkthrough"
                className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navStory}
              </a>
            )}
            {isSectionEnabled('rules') && (
              <a
                href="#rules-explorer"
                className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navRules}
              </a>
            )}
            {isSectionEnabled('checklist') && (
              <a
                href="#pre-match-checklist"
                className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navToolkit}
              </a>
            )}
            {isSectionEnabled('faq') && (
              <a
                href="#faq"
                className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navFaq}
              </a>
            )}
            {isSectionEnabled('companion') && (
              <a
                href="#companion-app"
                className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navGameApp}
              </a>
            )}
          </nav>

          <div className="flex items-center shrink-0">
            <MagneticPull>
              <a
                href="#/game"
                data-testid="enter-arena-btn"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenArena('lobby');
                }}
                className="btn-tactile btn-sweep btn-glow-trace px-3 sm:px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 btn-icon-tilt" />
                <span>{copy.gameCta}</span>
                <ArrowUpRight className="w-3.5 h-3.5 hidden sm:inline btn-arrow-diag" />
              </a>
            </MagneticPull>
          </div>
        </div>
      </header>

      <main id="rules-top" className="relative z-10 flex-1 w-full">
        {sectionOrder
          .filter((sec) => sec.enabled && sec.id !== 'footer')
          .map((sec) => renderSection(sec.id))}
      </main>

      {isSectionEnabled('footer') && (
        <footer className="reveal-section relative z-10 border-t border-white/10 bg-[#050a14]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold font-display text-white">{copy.footerTitle}</div>
              <p className="text-xs text-slate-400 mt-0.5">{copy.footerSub}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <a
                href={`${import.meta.env.BASE_URL}privacy.html`}
                className="hover:text-white transition-colors"
              >
                Privacy
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`${import.meta.env.BASE_URL}terms.html`}
                className="hover:text-white transition-colors"
              >
                Terms
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`${import.meta.env.BASE_URL}data-deletion.html`}
                className="hover:text-white transition-colors"
              >
                Data Deletion
              </a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
