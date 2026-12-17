import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ClipboardCheck,
  Gamepad2,
  Search,
  ShieldCheck,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  COURT_RULES,
  COURT_SECTIONS,
  CourtRule,
  Lang,
  SectionId,
  filterRules,
  toLocaleNumber,
} from '../courtRules';
import { PRE_MATCH_CHECKLIST } from '../courtZones';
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
}

interface StoryStep {
  step: string;
  sectionId: SectionId;
  image: string;
  imageAlt: Record<Lang, string>;
  kicker: Record<Lang, string>;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  badge: Record<Lang, string>;
}

const STORY_STEPS: StoryStep[] = [
  {
    step: '01',
    sectionId: 'fees',
    image: equipmentImg,
    imageAlt: {
      bn: 'ব্যাডমিন্টন র‍্যাকেট ও প্রাকৃতিক ফেদার শাটলকক',
      en: 'Carbon badminton rackets and feather shuttlecocks on court surface',
    },
    kicker: { bn: 'অধ্যায় ০১ · প্রবেশ ফি ও শাটল', en: 'Chapter 01 · Fee & Equipment' },
    title: {
      bn: '৫০০ টাকা মাঠ ফি ও নিজস্ব শাটল বাধ্যতামূলক',
      en: '500 BDT Ground Upkeep & Personal Shuttles',
    },
    summary: {
      bn: 'প্রথমবার খেলার আগে নির্ধারিত কোষাধ্যক্ষের কাছে ৫০০ টাকা জমা দিন এবং প্রতি ম্যাচে নিজস্ব ফেদার বা নাইলন শাটল সাথে রাখুন।',
      en: 'Submit the one-time 500 BDT maintenance fee before your opening match and bring personal feather or nylon shuttles for your sets.',
    },
    badge: { bn: 'নিয়ম ০১ – ০২', en: 'Rules 01 – 02' },
  },
  {
    step: '02',
    sectionId: 'conduct',
    image: doublesRallyImg,
    imageAlt: {
      bn: 'ফ্লাডলাইটের নিচে ব্যাডমিন্টন নেট শট ও শাটলকক',
      en: 'Feather shuttlecock gliding above badminton net under night floodlights',
    },
    kicker: { bn: 'অধ্যায় ০২ · সিরিয়াল ও সৌহার্দ্য', en: 'Chapter 02 · Rotation & Fair Play' },
    title: {
      bn: '১৫ পয়েন্ট সেট, সিরিয়াল বোর্ড ও লেট নীতি',
      en: '15-Point Rotation, Sideline Order & Let Calls',
    },
    summary: {
      bn: 'সাইডলাইনের সিরিয়াল মেনে মাঠে নামুন, নির্ধারিত সময়ের মধ্যে ১৫ পয়েন্টের ম্যাচ শেষ করুন এবং লাইন-কলে সন্দেহ হলেই তর্ক ছাড়া "লেট" খেলুন।',
      en: 'Follow the sideline serial board, finish 15-point sets promptly, stay outside the active boundary while waiting, and call Let on close lines.',
    },
    badge: { bn: 'নিয়ম ০৩ – ০৯', en: 'Rules 03 – 09' },
  },
  {
    step: '03',
    sectionId: 'age-curfew',
    image: clubFloodlightImg,
    imageAlt: {
      bn: 'রাতে ফ্লাডলাইটে আলোকিত লুজার্স স্কোয়াড ব্যাডমিন্টন কোর্ট',
      en: "Loser's Squad outdoor green badminton court under evening floodlights",
    },
    kicker: { bn: 'অধ্যায় ০৩ · বয়সসীমা ও নিরাপত্তা', en: 'Chapter 03 · Curfew & Zero Tolerance' },
    title: {
      bn: 'ধূমপানমুক্ত পরিবেশ ও রাত ১০টার বয়সসীমা',
      en: 'Smoke-Free Grounds & 10:00 PM Youth Curfew',
    },
    summary: {
      bn: '২৫ বছরের কম বয়সী ও মাঠ সীমানায় যেকোনো ধূমপান বা মাদক সম্পূর্ণ নিষিদ্ধ, এবং রাত ১০:০০ টার পর ১৬ বছরের কম বয়সীদের খেলা বন্ধ থাকে।',
      en: 'Zero tolerance for smoking, vaping, or intoxicants inside the grounds, and under-16 players wrap up their games before 10:00 PM.',
    },
    badge: { bn: 'নিয়ম ১০ – ১১', en: 'Rules 10 – 11' },
  },
  {
    step: '04',
    sectionId: 'care-belongings',
    image: heroCourtImg,
    imageAlt: {
      bn: 'অ্যাক্রিলিক ব্যাডমিন্টন কোর্টের আলোকিত লাইন ও নেট',
      en: 'Illuminated outdoor acrylic badminton court surface lines',
    },
    kicker: { bn: 'অধ্যায় ০৪ · কোর্টের যত্ন ও সুরক্ষা', en: 'Chapter 04 · Court Care & Gear' },
    title: {
      bn: 'নেট ও অ্যাক্রিলিক সারফেসের যত্ন এবং পরিচ্ছন্নতা',
      en: 'Protect the Net, Clean Surface & Zip Valuables',
    },
    summary: {
      bn: 'নেটে ভর দেওয়া বা পোল টানা থেকে বিরত থাকুন, ভাঙা শাটল ও বোতল ডাস্টবিনে ফেলুন এবং মোবাইল-মানিব্যাগ নিজ ব্যাগে সুরক্ষিত রাখুন।',
      en: 'Keep weight off the net and poles, dispose of shuttles and bottles in waste bins, and zip phones or wallets inside your bag.',
    },
    badge: { bn: 'নিয়ম ১২ – ১৪', en: 'Rules 12 – 14' },
  },
];

const RULE_GUIDANCE: Record<number, Record<Lang, string>> = {
  1: {
    bn: 'কোর্টের লাইট, নেট, পোল ও রঙ সংরক্ষণের জন্য প্রথমবার খেলার আগে কমিটির নির্ধারিত কোষাধ্যক্ষের কাছে ৫০০ টাকা জমা দিন।',
    en: 'Submit the 500 BDT maintenance fee to the ground treasurer before your opening session; it covers floodlights, net upkeep, and court painting.',
  },
  2: {
    bn: 'কমিটির পক্ষ থেকে শাটল সরবরাহ করা হয় না—প্রতি জোড়া বা খেলোয়াড়কে নিজেদের ম্যাচের জন্য পর্যাপ্ত শাটল সাথে আনতে হবে।',
    en: 'The court committee does not supply shuttles—each player or pair should carry fresh feather or nylon shuttles for their rotation.',
  },
  3: {
    bn: 'কোর্টের সাইডলাইনে নাম বা সিরিয়াল লিখে অপেক্ষা করুন; ম্যাচ শেষ হলেই পরবর্তী সিরিয়ালের খেলোয়াড়রা মাঠে নামবেন।',
    en: 'Log your name on the courtside serial queue; as soon as a 15-point set finishes, the next waiting pair steps onto the court.',
  },
  4: {
    bn: '১৪-১৪ সমতায় ২ পয়েন্ট ব্যবধানে জয় নির্ধারণ হবে, তবে দীর্ঘ অপেক্ষা এড়াতে ২১ পয়েন্টে ম্যাচ চূড়ান্তভাবে শেষ ধরা হয়।',
    en: 'Standard games run to 15 points with win-by-2 on deuce, capped cleanly to keep the evening serial queue moving smoothly.',
  },
  5: {
    bn: 'সন্ধ্যা ৬:০০ থেকে রাত ১১:৩০ পর্যন্ত ফ্লাডলাইট স্লট চালু থাকে—অযথা ওয়ার্ম-আপ দীর্ঘ না করে সময়মতো ম্যাচ শেষ করুন।',
    en: 'Floodlights operate within fixed evening hours—keep warm-ups brief so every group finishes within their scheduled turn.',
  },
  6: {
    bn: 'উচ্চস্বরে গালাগালি, চিৎকার বা র‍্যাকেট ছুঁড়ে ফেলা নিষিদ্ধ; শৃঙ্খলা ভঙ্গে কমিটির সিদ্ধান্তে সাময়িক নিষেধাজ্ঞা প্রযোজ্য।',
    en: 'Loud arguing, abusive language, or racket throwing is forbidden and may result in temporary ground suspension by the committee.',
  },
  7: {
    bn: 'নতুন ও জুনিয়র খেলোয়াড়দের উৎসাহ দিন এবং প্রতিটি ম্যাচ শেষে প্রতিপক্ষের সাথে সৌজন্য বিনিময় করুন।',
    en: 'Encourage newer players on the grounds and greet opponents respectfully before and after every match.',
  },
  8: {
    bn: 'খেলারত জোড়া ছাড়া অন্য সবার সাইড-বেঞ্চ বা বাউন্ডারি লাইনের বাইরে অবস্থান করা বাধ্যতামূলক, যাতে দুর্ঘটনা না ঘটে।',
    en: 'Only active players may stand inside the perimeter lines; waiting players stay behind the sidelines to prevent collisions.',
  },
  9: {
    bn: 'সার্ভিস বা ব্যাকলাইনে "ইন" না "আউট" নিয়ে সামান্য সন্দেহ হলেই সাথে সাথে "লেট" ঘোষণা করে পয়েন্ট পুনরায় খেলুন।',
    en: 'Whenever a sideline or baseline landing is too close to call cleanly, immediately call a Let and replay the rally.',
  },
  10: {
    bn: 'কোর্ট সীমানার ভেতর ধূমপান, ভ্যাপ বা যেকোনো নেশাজাতীয় দ্রব্য আনা ও ব্যবহার সম্পূর্ণভাবে নিষিদ্ধ।',
    en: 'Zero tolerance applies to cigarettes, vapes, or intoxicants inside the playing perimeter and spectator area.',
  },
  11: {
    bn: 'রাত ১০:০০ টার ঠিক আগে ১৬ বছরের কম বয়সী খেলোয়াড়দের খেলা শেষ করে বাড়ি ফেরার নির্দেশ দেওয়া হয়।',
    en: 'Players under 16 conclude their sets before 10:00 PM so younger members return home safely on schedule.',
  },
  12: {
    bn: 'নেটে ভর দেওয়া, পোল টানাটানি বা ভেজা জুতায় কোর্টে নামা থেকে বিরত থাকুন।',
    en: 'Never lean on the net tape, pull the support poles, or step onto the acrylic surface wearing muddy outdoor shoes.',
  },
  13: {
    bn: 'ভাঙা ফেদার, পানির বোতল ও টিস্যু খেলা শেষে সাথে সাথেই পাশের নির্ধারিত ডাস্টবিনে ফেলুন।',
    en: 'Place broken shuttles, empty water bottles, and wrappers directly into the courtside waste bins after your match.',
  },
  14: {
    bn: 'মোবাইল, ঘড়ি ও মানিব্যাগ নিজস্ব ব্যাগে রেখে চেন আটকান এবং পরিচিত কারো কাছে বা নিরাপদ স্থানে রাখুন।',
    en: 'Zip valuables securely inside your kit bag and keep them beside your group outside the active court zone.',
  },
};

const SECTION_LABEL_COLOR: Record<SectionId, string> = {
  fees: 'text-emerald-400',
  conduct: 'text-sky-400',
  'age-curfew': 'text-amber-400',
  'care-belongings': 'text-slate-300',
};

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
}) => {
  const [activeSection, setActiveSection] = useState<SectionId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rulesExiting, setRulesExiting] = useState(false);
  const [rulesAnimKey, setRulesAnimKey] = useState(0);
  const [expandedRuleId, setExpandedRuleId] = useState<number | null>(1);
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

  // Scroll-linked reading progress bar, layered parallax depth, and scroll-scrubbed statement progress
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

  // Bidirectional scroll fade & slide reveals (elements fade/slide IN and OUT)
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
  }, [lang, activeSection, searchQuery]);

  // Sticky scrollytelling step observer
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
  }, []);

  useEffect(() => {
    return () => {
      if (filterTimerRef.current !== null) {
        window.clearTimeout(filterTimerRef.current);
      }
    };
  }, []);

  const filteredRules = useMemo(
    () => filterRules(COURT_RULES, activeSection, searchQuery),
    [activeSection, searchQuery]
  );
  const groupedSections = useMemo(
    () =>
      COURT_SECTIONS.map((sec) => ({
        section: sec,
        rules: filteredRules.filter((r) => r.sectionId === sec.id),
      })).filter((g) => g.rules.length > 0),
    [filteredRules]
  );

  const checklistDoneCount = useMemo(
    () => PRE_MATCH_CHECKLIST.filter((item) => checkedItems[item.id]).length,
    [checkedItems]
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

  const copy =
    lang === 'bn'
      ? {
          brand: 'ব্যাডমিন্টন খেলার মাঠ',
          navStory: 'মাঠ পরিচিতি',
          navRules: 'নিয়মাবলী',
          navToolkit: 'চেকলিস্ট',
          navGameApp: 'গেম অ্যাপ',
          gameCta: 'PlayBadminton অ্যাপ',
          eyebrow: "অফিশিয়াল মাঠ ওয়েবসাইট · Loser's Squad Badminton Court",
          title: 'ব্যাডমিন্টন খেলার মাঠের নিয়মাবলী',
          tagline:
            'সবাই মিলে নিয়ম মানি, সুন্দর পরিবেশে খেলা খেলি। সন্ধ্যা ৬:০০ থেকে রাত ১১:৩০ পর্যন্ত ফ্লাডলাইট স্লটে শৃঙ্খল ও প্রাণবন্ত খেলা নিশ্চিত করতে ১৪টি অফিশিয়াল বিধিমালা জানুন।',
          primaryCta: '১৪টি নিয়ম দেখুন',
          checklistCta: 'প্রস্তুতি চেকলিস্ট',
          staticScheduleNote: 'ফ্লাডলাইট স্লট: সন্ধ্যা ৬:০০ – রাত ১১:৩০ · রাত ১০:০০ এর পর ১৬ বছরের কম নিষেধ',
          heroCaptionTitle: 'অ্যাক্রিলিক নাইট কোর্ট · সন্ধ্যা ৬:০০ – ১১:৩০',
          heroCaptionSub: 'নিজস্ব শাটলকক ও নন-মার্কিং জুতা বাধ্যতামূলক',
          kpi1Label: 'রক্ষণাবেক্ষণ ফি',
          kpi1Val: '৳৫০০',
          kpi1Note: 'এককালীন নির্মাণ ও আলোর খরচ',
          kpi2Label: 'ম্যাচ ফরম্যাট',
          kpi2Val: '১৫ পয়েন্ট',
          kpi2Note: 'নির্ধারিত সময়ের মধ্যে শেষ',
          kpi3Label: 'রাতের বয়সসীমা',
          kpi3Val: '১০:০০ PM',
          kpi3Note: '১৬ বছরের কম খেলোয়াড় নিষেধ',
          kpi4Label: 'ধূমপান ও মাদক',
          kpi4Val: '< ২৫ বছর',
          kpi4Note: 'মাঠের সীমানায় সম্পূর্ণ নিষিদ্ধ',
          storyKicker: 'কোর্টের ৪টি মূল স্তম্ভ · স্ক্রল করে পড়ুন',
          storyTitle: 'মাঠে নামার আগে শৃঙ্খলা ও সৌহার্দ্যের পূর্ণ রূপরেখা',
          scrubQuote:
            'একটি সুন্দর ব্যাডমিন্টন কোর্ট টিকে থাকে খেলোয়াড়দের পারস্পরিক সম্মান, পরিচ্ছন্নতা এবং সময়ানুবর্তিতার ওপর।',
          rulesHeading: 'মাঠের ১৪টি অফিশিয়াল বিধিমালা',
          rulesSub: 'কীওয়ার্ড বা বিভাগ সিলেক্ট করে দ্রুত নিয়ম খুঁজে নিন এবং বিস্তারিত নির্দেশনা পড়ুন।',
          searchPlaceholder: 'নিয়ম খুঁজুন (যেমন: ৫০০, শাটল, লেট, রাত ১০, smoking)...',
          showingCount: (n: number) => `${toLocaleNumber(n, 'bn')}টি নিয়ম প্রদর্শিত হচ্ছে`,
          allFilter: 'সব (১৪)',
          rulePrefix: 'নিয়ম',
          moreNote: 'মাঠের বাস্তব নির্দেশনা',
          emptyTitle: 'কোনো নিয়ম খুঁজে পাওয়া যায়নি',
          emptyDesc: 'অন্য কীওয়ার্ড লিখুন অথবা সব বিভাগ সিলেক্ট করুন।',
          resetBtn: 'ফিল্টার রিসেট করুন',
          toolkitKicker: 'খেলার প্রস্তুতি ও মাঠের নীতি',
          toolkitTitle: 'প্রি-ম্যাচ চেকলিস্ট ও কোর্ট নির্দেশিকা',
          checklistTitle: 'কোর্টে নামার আগে ৫টি জরুরি যাচাই',
          checklistProgress: (done: number, total: number) =>
            `${toLocaleNumber(done, 'bn')}/${toLocaleNumber(total, 'bn')}টি প্রস্তুত`,
          venueCardTitle: 'সন্ধ্যার কোর্ট ও সিরিয়াল শৃঙ্খলা',
          venueCardSub: 'অ্যাক্রিলিক আউটডোর কোর্ট · সন্ধ্যা ৬:০০ – রাত ১১:৩০',
          venueSummary:
            'খেলারত জোড়া ছাড়া সবাই বাউন্ডারি লাইনের বাইরে সাইডলাইনে সিরিয়াল অনুযায়ী অপেক্ষা করবেন এবং খেলার পর নির্ধারিত ডাস্টবিন ব্যবহার করবেন।',
          venueHoursLabel: 'খেলার সময়',
          venueHoursVal: '৬:০০ – ১১:৩০ PM',
          venueCurfewLabel: 'বয়সসীমা',
          venueCurfewVal: '১০:০০ PM',
          venueFeeLabel: 'মাঠ ফি',
          lineCallTitle: 'লাইন-কল নীতি (নিয়ম ০৯)',
          lineDisputed: 'মতভেদ হলে',
          lineClear: 'স্পষ্ট আউট হলে',
          lineDisputedAns: 'কোনো তর্ক ছাড়াই পয়েন্টটি "লেট" (Let) হিসেবে পুনরায় খেলুন।',
          lineClearAns: 'প্রতিপক্ষের কল সম্মান করুন এবং পরবর্তী সার্ভিসে মনোযোগ দিন।',
          companionEyebrow: 'পৃথক অনলাইন গেম অ্যাপ্লিকেশন (#/game)',
          companionTitle: 'মাঠের বাইরেও খেলুন PlayBadminton অনলাইন অ্যারেনায়',
          companionDesc:
            'এই ওয়েবসাইটটি কেবল মাঠ পরিচালনা, নিয়মাবলী ও শৃঙ্খলার জন্য নিবেদিত। ১v১ ম্যাচ, স্কিল শট, র‍্যাকেট আনলক এবং লিডারবোর্ডের জন্য আলাদা গেম অ্যাপ চালু করুন।',
          companionBtn: 'PlayBadminton অ্যাপ খুলুন',
          companionLeaderboard: 'লিডারবোর্ড',
          companionLocker: 'লকার ও র‍্যাকেট',
          footerTitle: "Loser's Squad Badminton Court · পরিচালনা কমিটি",
          footerSub: 'মাঠের পরিচ্ছন্নতা, নিরাপত্তা ও সৌহার্দ্য বজায় রাখতে সকলের সহযোগিতা কাম্য।',
        }
      : {
          brand: "Loser's Squad Court",
          navStory: 'Standards',
          navRules: 'Rules',
          navToolkit: 'Checklist',
          navGameApp: 'Game App',
          gameCta: 'PlayBadminton App',
          eyebrow: "Official Club Website · Loser's Squad Badminton Court",
          title: 'Badminton Court Rules',
          tagline:
            'Follow ground guidelines together for clean, fair, and safe evening matches. Review all 14 official court regulations, evening floodlight hours, and pre-match standards.',
          primaryCta: 'Explore 14 Rules',
          checklistCta: 'Pre-Match Checklist',
          staticScheduleNote: 'Evening Floodlights: 6:00 PM – 11:30 PM · Under-16 Curfew: 10:00 PM',
          heroCaptionTitle: 'Acrylic Night Court · 6:00 PM – 11:30 PM',
          heroCaptionSub: 'Personal shuttles & clean non-marking court shoes required',
          kpi1Label: 'Maintenance Fee',
          kpi1Val: '500 BDT',
          kpi1Note: 'Court upkeep & floodlights',
          kpi2Label: 'Match Format',
          kpi2Val: '15 Points',
          kpi2Note: 'Finish sets within slot',
          kpi3Label: 'Youth Curfew',
          kpi3Val: '10:00 PM',
          kpi3Note: 'No under-16s after 10 PM',
          kpi4Label: 'Substance Ban',
          kpi4Val: 'Under 25',
          kpi4Note: 'Zero smoking & intoxicants',
          storyKicker: '4 Core Club Pillars · Scroll Walkthrough',
          storyTitle: 'How every evening session runs cleanly on our grounds',
          scrubQuote:
            'A great neighborhood court runs on mutual respect, punctual 15-point rotations, clean acrylic lines, and safe floodlit play.',
          rulesHeading: '14 Official Court Regulations',
          rulesSub: 'Filter by category or search bilingual keywords instantly.',
          searchPlaceholder: 'Search rules (e.g. 500, shuttle, let, curfew, smoking)...',
          showingCount: (n: number) => `Showing ${n} of 14 rules`,
          allFilter: 'All (14)',
          rulePrefix: 'Rule',
          moreNote: 'Practical field guidance',
          emptyTitle: 'No matching rules found',
          emptyDesc: 'Try a different keyword or reset the active section filter.',
          resetBtn: 'Reset Filters',
          toolkitKicker: 'Match Readiness & Ground Standards',
          toolkitTitle: 'Pre-Match Checklist & Line-Call Protocol',
          checklistTitle: '5 Quick Checks Before Stepping on Court',
          checklistProgress: (done: number, total: number) => `${done} of ${total} ready`,
          venueCardTitle: 'Evening Court & Rotation Discipline',
          venueCardSub: 'Acrylic Outdoor Grounds · 6:00 PM – 11:30 PM',
          venueSummary:
            'Only active players stand inside the boundary lines. Waiting players rotate by sideline serial order and keep waste bins and equipment bays tidy.',
          venueHoursLabel: 'Court hours',
          venueHoursVal: '6:00 – 11:30 PM',
          venueCurfewLabel: 'Youth curfew',
          venueCurfewVal: '10:00 PM',
          venueFeeLabel: 'Court fee',
          lineCallTitle: 'Line-Call Protocol (Rule 09)',
          lineDisputed: 'Close / Disputed',
          lineClear: 'Clear Call',
          lineDisputedAns: 'Call an immediate Let and replay the point with zero argument.',
          lineClearAns: 'Respect the line call courteously and move to the next serve.',
          companionEyebrow: 'Separate Interactive Game App (#/game)',
          companionTitle: 'Play outside the grounds in the standalone PlayBadminton app',
          companionDesc:
            'This official club website focuses strictly on real-world rules, schedules, and ground standards. Launch the separate PlayBadminton web app for 1v1 matches, gear unlocks, and leaderboards.',
          companionBtn: 'Open PlayBadminton App',
          companionLeaderboard: 'Leaderboard',
          companionLocker: 'Locker & Gear',
          footerTitle: "Loser's Squad Badminton Court · Management Committee",
          footerSub:
            'Your cooperation keeps our local outdoor badminton grounds safe, clean, and welcoming for every squad.',
        };

  const activeStory = STORY_STEPS[activeStoryIndex] ?? STORY_STEPS[0];

  return (
    <div className="min-h-screen stadium-grid-bg text-slate-100 flex flex-col relative overflow-x-clip">
      {/* Ambient Floodlight Background Loop + Subtle Parallax Drift */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[520px] ambient-floodlight-loop -z-0"
      />

      {/* Scroll-scrubbed subtle decorative geometric stadium rings for layered depth */}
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

      {/* Hairline scroll-linked reading progress bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-transparent pointer-events-none">
        <div
          className="h-full bg-emerald-400 scroll-progress-bar"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#070d19]/88 border-b border-white/10 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#rules-top"
            className="text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5 min-w-0"
          >
            <img
              src={`${import.meta.env.BASE_URL}app-icon-1024.jpg`}
              alt="Loser's Squad Court"
              referrerPolicy="no-referrer"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover shrink-0 border border-white/15"
            />
            <span className="font-display truncate max-w-[140px] sm:max-w-none">{copy.brand}</span>
          </a>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#club-walkthrough"
              className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navStory}
            </a>
            <a
              href="#rules-explorer"
              className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navRules}
            </a>
            <a
              href="#pre-match-checklist"
              className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navToolkit}
            </a>
            <a
              href="#companion-app"
              className="nav-underline-link hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navGameApp}
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action with full Button Animations */}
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
        {/* Section 1: Atmospheric Floodlight Hero */}
        <section className="border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              {/* Editorial Proposition Column (slides & fades in from left, reveals bidirectionally) */}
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

                  {/* Full headline uses floodlit gradient shimmer style across the entire text */}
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

              {/* Parallax Depth Floodlight Stadium Visual (slides in from right) */}
              <div className="lg:col-span-6 slide-enter-right">
                <div className="relative h-68 sm:h-84 lg:h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#0d1628] border border-white/10">
                  <ProgressiveImage
                    src={clubFloodlightImg}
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

            {/* Staggered 4-Column Club Standards Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-white/10 rounded-2xl bg-[#0d1628] divide-y sm:divide-y-0 sm:divide-x divide-white/10">
              <div
                className="p-5 sm:p-6 stagger-item"
                style={{ '--stagger': 0 } as React.CSSProperties}
              >
                <div className="text-xs font-medium text-slate-400">{copy.kpi1Label}</div>
                <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-white">
                  {copy.kpi1Val}
                </div>
                <div className="mt-1 text-xs text-slate-400">{copy.kpi1Note}</div>
              </div>
              <div
                className="p-5 sm:p-6 stagger-item"
                style={{ '--stagger': 1 } as React.CSSProperties}
              >
                <div className="text-xs font-medium text-slate-400">{copy.kpi2Label}</div>
                <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-emerald-400">
                  {copy.kpi2Val}
                </div>
                <div className="mt-1 text-xs text-slate-400">{copy.kpi2Note}</div>
              </div>
              <div
                className="p-5 sm:p-6 stagger-item"
                style={{ '--stagger': 2 } as React.CSSProperties}
              >
                <div className="text-xs font-medium text-slate-400">{copy.kpi3Label}</div>
                <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-amber-400">
                  {copy.kpi3Val}
                </div>
                <div className="mt-1 text-xs text-slate-400">{copy.kpi3Note}</div>
              </div>
              <div
                className="p-5 sm:p-6 stagger-item"
                style={{ '--stagger': 3 } as React.CSSProperties}
              >
                <div className="text-xs font-medium text-slate-400">{copy.kpi4Label}</div>
                <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-rose-400">
                  {copy.kpi4Val}
                </div>
                <div className="mt-1 text-xs text-slate-400">{copy.kpi4Note}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Sticky Scrollytelling + Scroll-Scrubbed Word Highlighting */}
        <section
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
              {/* Word-by-word scroll-scrubbed highlighting tied directly to scroll distance */}
              <ScrollScrubStatement
                text={copy.scrubQuote}
                progress={scrubProgress}
                className="text-base sm:text-xl font-medium leading-relaxed pt-1"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Scrolling Story Chapters */}
              <div className="lg:col-span-6 space-y-5">
                {STORY_STEPS.map((item, idx) => {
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

              {/* Pinned Sticky Visual Frame changing step-by-step on scroll */}
              <div className="lg:col-span-6 lg:sticky lg:top-24 min-w-0 reveal-section">
                <div className="rounded-2xl border border-white/12 bg-[#0d1628] overflow-hidden">
                  <div className="relative h-72 sm:h-96 overflow-hidden border-b border-white/10 bg-[#081020]">
                    {STORY_STEPS.map((step, idx) => {
                      const state =
                        idx === activeStoryIndex
                          ? 'active'
                          : idx < activeStoryIndex
                          ? 'past'
                          : 'upcoming';
                      return (
                        <div key={step.step} className="scrolly-slide" data-state={state}>
                          <ProgressiveImage
                            src={step.image}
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
                          {toLocaleNumber(STORY_STEPS.length, lang, 2)}
                        </span>
                      </div>
                      <h4 className="mt-1 text-lg sm:text-xl font-extrabold font-display text-white">
                        {activeStory.title[lang]}
                      </h4>
                    </div>
                  </div>

                  {/* Step Indicator Scrub Bar */}
                  <div className="p-4 flex items-center justify-between gap-4 bg-[#070d19]/65">
                    <div className="flex items-center gap-2 flex-1">
                      {STORY_STEPS.map((step, idx) => (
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
            </div>
          </div>
        </section>

        {/* Section 3: Interactive Bilingual Rules Explorer */}
        <section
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
                {copy.showingCount(filteredRules.length)}
              </div>
            </div>

            {/* Search & Segmented Category Filter Bar */}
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
                  {copy.allFilter}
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

            {/* Rules Exit / Enter Stage Container */}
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
                        {rules.map((rule: CourtRule, idx: number) => {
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
                                      {RULE_GUIDANCE[rule.id]?.[lang]}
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

        {/* Section 4: Pre-Match Checklist & Line-Call Protocol */}
        <section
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
              {/* Left: Equipment Photography + Staggered Interactive Pre-Match Checklist */}
              <div
                className="lg:col-span-6 min-w-0 stagger-item rounded-2xl border border-white/10 bg-[#0d1628] overflow-hidden flex flex-col"
                style={{ '--stagger': 0 } as React.CSSProperties}
              >
                <div className="relative h-48 border-b border-white/10">
                  <ProgressiveImage
                    src={equipmentImg}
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
                      {copy.checklistProgress(checklistDoneCount, PRE_MATCH_CHECKLIST.length)}
                    </span>
                  </div>
                </div>

                {/* ScaleX Readiness Bar */}
                <div className="h-1 bg-white/8 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${checklistDoneCount / PRE_MATCH_CHECKLIST.length})`,
                    }}
                  />
                </div>

                <div className="p-5 space-y-2.5 flex-1">
                  {PRE_MATCH_CHECKLIST.map((item, idx) => {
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

              {/* Right: Venue Standards & Rule 09 Line Call Protocol */}
              <div
                className="lg:col-span-6 min-w-0 stagger-item rounded-2xl border border-white/10 bg-[#0d1628] overflow-hidden flex flex-col"
                style={{ '--stagger': 1 } as React.CSSProperties}
              >
                <div className="relative h-48 border-b border-white/10">
                  <ProgressiveImage
                    src={heroCourtImg}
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

                  {/* Rule 09 Line Call Protocol Switcher with animated fade/slide swap */}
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

        {/* Section 5: Separated PlayBadminton Game App Portal Banner */}
        <section
          id="companion-app"
          className="reveal-section max-w-6xl mx-auto px-4 sm:px-6 pb-14"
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
                src={doublesRallyImg}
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
      </main>

      {/* Quiet Dark Footer */}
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
    </div>
  );
};
