import React, { useMemo, useState } from 'react';
import { Gamepad2, ShieldCheck, Trophy, Users } from 'lucide-react';
import { COURT_RULES, COURT_SECTIONS, Lang, SectionId, toLocaleNumber } from '../courtRules';

interface CourtRulesViewProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onOpenArena: (initialTab?: 'lobby' | 'locker' | 'shop' | 'leaderboard') => void;
  playerName?: string;
}

const SECTION_STYLE: Record<SectionId, { tag: string; tint: string }> = {
  fees: { tag: 'text-emerald-800 bg-emerald-50 border-emerald-200', tint: 'bg-emerald-700' },
  conduct: { tag: 'text-sky-800 bg-sky-50 border-sky-200', tint: 'bg-sky-700' },
  'age-curfew': { tag: 'text-amber-800 bg-amber-50 border-amber-200', tint: 'bg-amber-700' },
  'care-belongings': { tag: 'text-slate-800 bg-slate-100 border-slate-300', tint: 'bg-slate-700' },
};

export const CourtRulesView: React.FC<CourtRulesViewProps> = ({
  lang,
  onChangeLang,
  onOpenArena,
  playerName,
}) => {
  const [activeSection, setActiveSection] = useState<SectionId | 'all'>('all');

  const visibleSections = useMemo(() => {
    if (activeSection === 'all') return COURT_SECTIONS;
    return COURT_SECTIONS.filter((s) => s.id === activeSection);
  }, [activeSection]);

  const copy =
    lang === 'bn'
      ? {
          brand: 'ব্যাডমিন্টন খেলার মাঠ',
          navRules: 'নিয়মাবলী',
          navArena: 'অনলাইন এরিনা',
          navRanks: 'লিডারবোর্ড',
          navShop: 'শপ ও ক্রেট',
          playCta: 'অনলাইন PvP খেলুন',
          eyebrow: 'অফিশিয়াল মাঠ পরিচালনা নির্দেশিকা',
          title: 'ব্যাডমিন্টন খেলার মাঠের নিয়মাবলী',
          tagline: 'সবাই মিলে নিয়ম মানি, সুন্দর পরিবেশে খেলা খেলি',
          badge1Label: 'মাঠের ফি',
          badge1Val: '৫০০ টাকা',
          badge2Label: 'ম্যাচ ফরম্যাট',
          badge2Val: '১৫ পয়েন্ট',
          badge3Label: 'সময়সীমা',
          badge3Val: 'রাত ১০:০০টার পর ১৬ বছরের কম বয়সীরা নিষেধ',
          badge4Label: 'শৃঙ্খলা বিধি',
          badge4Val: '২৫ বছরের কম বয়সীদের ধূমপান ও সব ধরনের মাদক নিষিদ্ধ',
          arenaCardTitle: 'অনলাইন PvP ব্যাডমিন্টন এরিনা',
          arenaCardSub:
            'অপেক্ষার সময় রিয়েল-টাইম অনলাইন PvP ম্যাচ খেলুন, ক্যারেক্টার কাস্টমাইজ করুন, ক্রেট খুলুন এবং লিডারবোর্ডে শীর্ষে উঠুন।',
          enterArenaBtn: 'গেম লবিতে প্রবেশ করুন',
          allFilter: 'সব নিয়ম (১৪)',
          sectionPrefix: 'বিভাগ',
          rulePrefix: 'নিয়ম',
          committeeTitle: "পরিচালনা কমিটি · Loser's Squad",
          committeeSub: 'মাঠের শৃঙ্খলা, নিরাপত্তা ও সৌহার্দ্য বজায় রাখতে সকলের সহযোগিতা একান্ত কাম্য।',
        }
      : {
          brand: 'Badminton Court',
          navRules: 'Court Rules',
          navArena: 'Online Arena',
          navRanks: 'Leaderboard',
          navShop: 'Shop & Crates',
          playCta: 'Play Online PvP',
          eyebrow: 'Official Ground Guidelines',
          title: 'Badminton Court Rules & Regulations',
          tagline: 'Let us follow the rules together and play in a friendly atmosphere',
          badge1Label: 'Court Fee',
          badge1Val: '500 BDT',
          badge2Label: 'Match Format',
          badge2Val: '15 Points',
          badge3Label: 'Curfew',
          badge3Val: 'No under-16s after 10:00 PM',
          badge4Label: 'Discipline',
          badge4Val: 'Under-25 No Smoking & No Intoxicants',
          arenaCardTitle: 'Online PvP Badminton Arena',
          arenaCardSub:
            'Play real-time online PvP matches while waiting for your turn, customize your fighter, open crates, and climb the global leaderboard.',
          enterArenaBtn: 'Enter Game Lobby',
          allFilter: 'All Rules (14)',
          sectionPrefix: 'Section',
          rulePrefix: 'Rule',
          committeeTitle: "Management Committee · Loser's Squad",
          committeeSub:
            'Your cooperation helps keep our local badminton court clean, safe, and welcoming for everyone.',
        };

  return (
    <div className="min-h-screen bg-[#f3f6f5] text-slate-900 flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-white/95 border-b border-slate-200 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <a
            href="#rules-top"
            className="text-base font-bold text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <img
              src={`${import.meta.env.BASE_URL}app-icon-1024.jpg`}
              alt="PlayBadminton"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover shadow-xs"
            />
            <span>{copy.brand}</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <a href="#rules-list" className="hover:text-[#0d7a5f] whitespace-nowrap shrink-0">
              {copy.navRules}
            </a>
            <button
              type="button"
              onClick={() => onOpenArena('lobby')}
              className="hover:text-[#0d7a5f] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navArena}
            </button>
            <button
              type="button"
              onClick={() => onOpenArena('leaderboard')}
              className="hover:text-[#0d7a5f] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navRanks}
            </button>
            <button
              type="button"
              onClick={() => onOpenArena('shop')}
              className="hover:text-[#0d7a5f] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navShop}
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => onChangeLang('bn')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  lang === 'bn' ? 'bg-[#0b162c] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  lang === 'en' ? 'bg-[#0b162c] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              data-testid="enter-arena-btn"
              onClick={() => onOpenArena('lobby')}
              className="px-3.5 py-2 rounded-lg bg-[#0d7a5f] hover:bg-[#095c48] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>{copy.playCta}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="rules-top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xs">
            <div>
              <p className="text-xs font-bold text-[#0d7a5f] uppercase tracking-wider">{copy.eyebrow}</p>
              <h1 className="mt-2 text-2xl sm:text-4xl font-extrabold text-slate-950 leading-tight text-balance">
                {copy.title}
              </h1>
              <p className="mt-3 text-base sm:text-lg text-slate-600 font-medium">{copy.tagline}</p>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3">
                <div className="text-xs font-semibold text-emerald-800">{copy.badge1Label}</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">{copy.badge1Val}</div>
              </div>
              <div className="bg-sky-50/70 border border-sky-200 rounded-xl px-4 py-3">
                <div className="text-xs font-semibold text-sky-800">{copy.badge2Label}</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">{copy.badge2Val}</div>
              </div>
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-3">
                <div className="text-xs font-semibold text-amber-800">{copy.badge3Label}</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">{copy.badge3Val}</div>
              </div>
              <div className="bg-rose-50/70 border border-rose-200 rounded-xl px-4 py-3">
                <div className="text-xs font-semibold text-rose-800">{copy.badge4Label}</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">{copy.badge4Val}</div>
              </div>
            </div>
          </div>

          {/* Arena Spotlight Card */}
          <div className="lg:col-span-5 bg-[#0b162c] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div>
              <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold">
                <span>Online PvP · Ranked · Shop · Crates</span>
                {playerName ? <span>{playerName}</span> : null}
              </div>
              <h2 className="mt-3 text-2xl font-extrabold font-display tracking-tight">{copy.arenaCardTitle}</h2>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{copy.arenaCardSub}</p>

              <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
                <button
                  type="button"
                  onClick={() => onOpenArena('lobby')}
                  className="bg-white/10 hover:bg-white/15 border border-white/10 rounded-xl p-3 cursor-pointer transition-colors"
                >
                  <Users className="w-4 h-4 text-emerald-400 mx-auto" />
                  <span className="mt-1.5 block text-xs font-semibold">Online PvP</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenArena('locker')}
                  className="bg-white/10 hover:bg-white/15 border border-white/10 rounded-xl p-3 cursor-pointer transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-sky-400 mx-auto" />
                  <span className="mt-1.5 block text-xs font-semibold">Custom Hero</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenArena('leaderboard')}
                  className="bg-white/10 hover:bg-white/15 border border-white/10 rounded-xl p-3 cursor-pointer transition-colors"
                >
                  <Trophy className="w-4 h-4 text-amber-400 mx-auto" />
                  <span className="mt-1.5 block text-xs font-semibold">Leaderboard</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenArena('lobby')}
              className="mt-6 w-full py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>{copy.enterArenaBtn}</span>
            </button>
          </div>
        </section>

        {/* Section Filter Bar */}
        <section id="rules-list" className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('all')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                activeSection === 'all'
                  ? 'bg-[#0b162c] text-white border-[#0b162c]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {copy.allFilter}
            </button>
            {COURT_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                  activeSection === sec.id
                    ? 'bg-[#0d7a5f] text-white border-[#0d7a5f]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {sec.shortTitle[lang]}
              </button>
            ))}
          </div>

          <div className="space-y-8">
            {visibleSections.map((section) => {
              const rules = COURT_RULES.filter((r) => r.sectionId === section.id);
              const style = SECTION_STYLE[section.id];
              return (
                <div key={section.id} className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-slate-200 pb-2.5">
                    <h2 className="text-xl font-bold text-slate-900">
                      {copy.sectionPrefix} {toLocaleNumber(section.order, lang)}: {section.title[lang]}
                    </h2>
                    <span className="text-xs font-semibold text-slate-500">
                      {toLocaleNumber(rules.length, lang)} {lang === 'bn' ? 'টি নিয়ম' : 'rules'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {rules.map((rule) => (
                      <article
                        key={rule.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:shadow-md transition-shadow"
                      >
                        <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                          <span className={`inline-block w-2 h-2 rounded-full ${style.tint}`} />
                          <span>
                            {copy.rulePrefix} {toLocaleNumber(rule.id, lang, 2)} · {section.shortTitle[lang]}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-slate-900">{rule.title[lang]}</h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{rule.description[lang]}</p>
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            <div className="text-sm font-bold text-slate-900">{copy.committeeTitle}</div>
            <div className="text-xs text-slate-500 mt-0.5">{copy.committeeSub}</div>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 text-xs text-slate-500">
            <a href={`${import.meta.env.BASE_URL}privacy.html`} className="hover:text-slate-900 underline-offset-2 hover:underline">
              {lang === 'bn' ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'}
            </a>
            <a href={`${import.meta.env.BASE_URL}terms.html`} className="hover:text-slate-900 underline-offset-2 hover:underline">
              {lang === 'bn' ? 'শর্তাবলী' : 'Terms'}
            </a>
            <a href={`${import.meta.env.BASE_URL}data-deletion.html`} className="hover:text-slate-900 underline-offset-2 hover:underline">
              {lang === 'bn' ? 'ডেটা ডিলিট' : 'Data Deletion'}
            </a>
            <span className="text-slate-400">·</span>
            <span>{lang === 'bn' ? 'ব্যাডমিন্টন খেলার মাঠ' : 'Local Badminton Court'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
