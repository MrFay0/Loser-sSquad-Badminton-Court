import {
  CATALOG_ITEMS,
  CRATE_DEFINITIONS,
  CatalogItem,
  CrateDefinition,
  DEFAULT_VIP_MILESTONES,
  getItemMilestone,
} from './catalog';
import {
  COURT_FAQS,
  COURT_RULES,
  CourtFaq,
  CourtRule,
  Lang,
  SectionId,
} from '../courtRules';
import { PRE_MATCH_CHECKLIST, ReadinessItem } from '../courtZones';

export type SiteSectionId =
  | 'hero'
  | 'walkthrough'
  | 'rules'
  | 'checklist'
  | 'faq'
  | 'companion'
  | 'footer';

export type SiteImageKey =
  | 'brandLogo'
  | 'heroFloodlight'
  | 'equipmentShowcase'
  | 'doublesRally'
  | 'courtSurface';

export interface SiteSectionMeta {
  id: SiteSectionId;
  enabled: boolean;
  label: Record<Lang, string>;
}

export interface SiteStoryStep {
  step: string;
  sectionId: SectionId;
  imageKey: SiteImageKey;
  customImageUrl?: string;
  imageAlt: Record<Lang, string>;
  kicker: Record<Lang, string>;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  badge: Record<Lang, string>;
}

export interface EditableCourtRule extends CourtRule {
  guidance: Record<Lang, string>;
}

export type SiteCopyStrings = {
  brand: string;
  navStory: string;
  navRules: string;
  navToolkit: string;
  navFaq: string;
  navGameApp: string;
  gameCta: string;
  eyebrow: string;
  title: string;
  tagline: string;
  primaryCta: string;
  checklistCta: string;
  staticScheduleNote: string;
  heroCaptionTitle: string;
  heroCaptionSub: string;
  kpi1Label: string;
  kpi1Val: string;
  kpi1Note: string;
  kpi2Label: string;
  kpi2Val: string;
  kpi2Note: string;
  kpi3Label: string;
  kpi3Val: string;
  kpi3Note: string;
  kpi4Label: string;
  kpi4Val: string;
  kpi4Note: string;
  storyKicker: string;
  storyTitle: string;
  scrubQuote: string;
  rulesHeading: string;
  rulesSub: string;
  searchPlaceholder: string;
  allFilter: string;
  rulePrefix: string;
  moreNote: string;
  emptyTitle: string;
  emptyDesc: string;
  resetBtn: string;
  toolkitKicker: string;
  toolkitTitle: string;
  checklistTitle: string;
  venueCardTitle: string;
  venueCardSub: string;
  venueSummary: string;
  venueHoursLabel: string;
  venueHoursVal: string;
  venueCurfewLabel: string;
  venueCurfewVal: string;
  venueFeeLabel: string;
  lineCallTitle: string;
  lineDisputed: string;
  lineClear: string;
  lineDisputedAns: string;
  lineClearAns: string;
  faqKicker: string;
  faqTitle: string;
  faqSub: string;
  faqAll: string;
  faqReservations: string;
  faqTournaments: string;
  faqGeneral: string;
  companionEyebrow: string;
  companionTitle: string;
  companionDesc: string;
  companionBtn: string;
  companionLeaderboard: string;
  companionLocker: string;
  footerTitle: string;
  footerSub: string;
};

export interface SiteContentConfig {
  images: Record<SiteImageKey, string>;
  sections: SiteSectionMeta[];
  copy: Record<Lang, SiteCopyStrings>;
  storySteps: SiteStoryStep[];
  rules: EditableCourtRule[];
  checklist: ReadinessItem[];
  faqs: CourtFaq[];
  updatedAt?: string;
}

const DEFAULT_RULE_GUIDANCE: Record<number, Record<Lang, string>> = {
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

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  images: {
    brandLogo: '',
    heroFloodlight: '',
    equipmentShowcase: '',
    doublesRally: '',
    courtSurface: '',
  },
  sections: [
    { id: 'hero', enabled: true, label: { bn: 'হিরো ও প্রধান ব্যানার', en: 'Hero & Floodlight Banner' } },
    { id: 'walkthrough', enabled: true, label: { bn: 'মাঠের ৪টি স্তম্ভ (স্ক্রলিটেলিং)', en: '4 Club Pillars Walkthrough' } },
    { id: 'rules', enabled: true, label: { bn: '১৪টি অফিশিয়াল নিয়মাবলী', en: 'Official Court Rules' } },
    { id: 'checklist', enabled: true, label: { bn: 'প্রি-ম্যাচ চেকলিস্ট ও লাইন-কল', en: 'Checklist & Line-Call Protocol' } },
    { id: 'faq', enabled: true, label: { bn: 'সচরাচর জিজ্ঞাসিত প্রশ্ন (FAQ)', en: 'Frequently Asked Questions' } },
    { id: 'companion', enabled: true, label: { bn: 'PlayBadminton গেম পোর্টাল ব্যানার', en: 'Game App Portal Section' } },
    { id: 'footer', enabled: true, label: { bn: 'ফুটার ও কমিটি তথ্য', en: 'Footer & Committee' } },
  ],
  copy: {
    bn: {
      brand: 'ব্যাডমিন্টন খেলার মাঠ',
      navStory: 'মাঠ পরিচিতি',
      navRules: 'নিয়মাবলী',
      navToolkit: 'চেকলিস্ট',
      navFaq: 'প্রশ্নোত্তর',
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
      allFilter: 'সব',
      rulePrefix: 'নিয়ম',
      moreNote: 'মাঠের বাস্তব নির্দেশনা',
      emptyTitle: 'কোনো নিয়ম খুঁজে পাওয়া যায়নি',
      emptyDesc: 'অন্য কীওয়ার্ড লিখুন অথবা সব বিভাগ সিলেক্ট করুন।',
      resetBtn: 'ফিল্টার রিসেট করুন',
      toolkitKicker: 'খেলার প্রস্তুতি ও মাঠের নীতি',
      toolkitTitle: 'প্রি-ম্যাচ চেকলিস্ট ও কোর্ট নির্দেশিকা',
      checklistTitle: 'কোর্টে নামার আগে জরুরি যাচাই',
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
      faqKicker: 'সচরাচর জিজ্ঞাসিত প্রশ্ন · কোর্ট ও টুর্নামেন্ট',
      faqTitle: 'কোর্ট বুকিং ও টুর্নামেন্ট সময়সূচী সংক্রান্ত প্রশ্নোত্তর',
      faqSub: 'কোর্ট সিরিয়াল, গ্রুপ স্লট, উইন্টার টুর্নামেন্ট সময়সূচী ও আবহাওয়া নীতি সম্পর্কে নিয়মিত প্রশ্নগুলোর উত্তর।',
      faqAll: 'সব প্রশ্ন',
      faqReservations: 'কোর্ট রিজার্ভেশন',
      faqTournaments: 'টুর্নামেন্ট সময়সূচী',
      faqGeneral: 'অতিথি ও নিয়ম',
      companionEyebrow: 'পৃথক অনলাইন গেম অ্যাপ্লিকেশন (#/game)',
      companionTitle: 'মাঠের বাইরেও খেলুন PlayBadminton অনলাইন অ্যারেনায়',
      companionDesc:
        'এই ওয়েবসাইটটি কেবল মাঠ পরিচালনা, নিয়মাবলী ও শৃঙ্খলার জন্য নিবেদিত। ১v১ ম্যাচ, স্কিল শট, র‍্যাকেট আনলক এবং লিডারবোর্ডের জন্য আলাদা গেম অ্যাপ চালু করুন।',
      companionBtn: 'PlayBadminton অ্যাপ খুলুন',
      companionLeaderboard: 'লিডারবোর্ড',
      companionLocker: 'লকার ও র‍্যাকেট',
      footerTitle: "Loser's Squad Badminton Court · পরিচালনা কমিটি",
      footerSub: 'মাঠের পরিচ্ছন্নতা, নিরাপত্তা ও সৌহার্দ্য বজায় রাখতে সকলের সহযোগিতা কাম্য।',
    },
    en: {
      brand: "Loser's Squad Court",
      navStory: 'Standards',
      navRules: 'Rules',
      navToolkit: 'Checklist',
      navFaq: 'FAQ',
      navGameApp: 'Game App',
      gameCta: 'PlayBadminton App',
      eyebrow: "Official Club Website · Loser's Squad Badminton Court",
      title: 'Badminton Court Rules',
      tagline:
        'Follow ground guidelines together for clean, fair, and safe evening matches. Review all official court regulations, evening floodlight hours, and pre-match standards.',
      primaryCta: 'Explore Rules',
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
      rulesHeading: 'Official Court Regulations',
      rulesSub: 'Filter by category or search bilingual keywords instantly.',
      searchPlaceholder: 'Search rules (e.g. 500, shuttle, let, curfew, smoking)...',
      allFilter: 'All',
      rulePrefix: 'Rule',
      moreNote: 'Practical field guidance',
      emptyTitle: 'No matching rules found',
      emptyDesc: 'Try a different keyword or reset the active section filter.',
      resetBtn: 'Reset Filters',
      toolkitKicker: 'Match Readiness & Ground Standards',
      toolkitTitle: 'Pre-Match Checklist & Line-Call Protocol',
      checklistTitle: 'Quick Checks Before Stepping on Court',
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
      faqKicker: 'Frequently Asked Questions · Court & Tournaments',
      faqTitle: 'Court Reservations & Tournament Schedules',
      faqSub: 'Quick answers about serial rotation, squad practice windows, seasonal knockouts, and rain postponements.',
      faqAll: 'All Topics',
      faqReservations: 'Court Reservations',
      faqTournaments: 'Tournament Schedules',
      faqGeneral: 'Guests & Curfew',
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
    },
  },
  storySteps: [
    {
      step: '01',
      sectionId: 'fees',
      imageKey: 'equipmentShowcase',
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
      imageKey: 'doublesRally',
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
      imageKey: 'heroFloodlight',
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
      imageKey: 'courtSurface',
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
  ],
  rules: COURT_RULES.map((rule) => ({
    ...rule,
    guidance: DEFAULT_RULE_GUIDANCE[rule.id] ?? { bn: '', en: '' },
  })),
  checklist: PRE_MATCH_CHECKLIST.map((c) => ({ ...c, label: { ...c.label } })),
  faqs: COURT_FAQS.map((f) => ({
    ...f,
    question: { ...f.question },
    answer: { ...f.answer },
    tag: { ...f.tag },
  })),
};

export interface GemMoneyPack {
  id: string;
  name: Record<Lang, string>;
  description: Record<Lang, string>;
  gems: number;
  bonusGems: number;
  moneyPriceUsd: number;
  badge?: Record<Lang, string>;
  accentColor: string;
}

export interface CoinExchangePack {
  id: string;
  name: Record<Lang, string>;
  description: Record<Lang, string>;
  coins: number;
  bonusCoins: number;
  gemCost: number;
  badge?: Record<Lang, string>;
  accentColor: string;
}

export interface DynamicShopConfig {
  items: CatalogItem[];
  crates: CrateDefinition[];
  gemPacks: GemMoneyPack[];
  coinPacks: CoinExchangePack[];
  updatedAt?: string;
}

export const DEFAULT_GEM_MONEY_PACKS: GemMoneyPack[] = [
  {
    id: 'gem_pack_starter',
    name: { bn: 'ক্লাব স্টার্টার জেমস', en: 'Club Starter Pouch' },
    description: { bn: 'দ্রুত একটি নতুন র‍্যাকেট বা ক্রেট খোলার জন্য সেরা প্যাক', en: 'Quick boost for crates & rare court gear' },
    gems: 120,
    bonusGems: 15,
    moneyPriceUsd: 1.99,
    badge: { bn: 'জনপ্রিয়', en: 'STARTER' },
    accentColor: '#0284c7',
  },
  {
    id: 'gem_pack_pro',
    name: { bn: 'টুর্নামেন্ট প্রো জেম ভল্ট', en: 'Tournament Pro Vault' },
    description: { bn: 'এপিক র‍্যাকেট ও ট্রেইল আনলকের জন্য সবচেয়ে জনপ্রিয়', en: 'Most popular pack for Epic & Legendary drops' },
    gems: 550,
    bonusGems: 90,
    moneyPriceUsd: 4.99,
    badge: { bn: 'সেরা ভ্যালু', en: 'BEST VALUE' },
    accentColor: '#7c3aed',
  },
  {
    id: 'gem_pack_champion',
    name: { bn: 'চ্যাম্পিয়ন্স গোল্ড চেস্ট', en: 'Champions Chest' },
    description: { bn: 'সম্পূর্ণ স্কোয়াড গিয়ার ও মিথিক ক্রেটের বড় সংগ্রহ', en: 'Heavy supply for full pro loadouts & vaults' },
    gems: 1400,
    bonusGems: 260,
    moneyPriceUsd: 9.99,
    badge: { bn: '+২৬০ বোনাস', en: '+260 BONUS' },
    accentColor: '#d97706',
  },
  {
    id: 'gem_pack_legend',
    name: { bn: 'সোভেরেইন গ্র্যান্ড মাস্টার প্যাক', en: 'Sovereign Grand Bundle' },
    description: { bn: 'সকল প্রো লকার গিয়ার ও মিথিক ভল্ট আনলকের সর্বোচ্চ বান্ডেল', en: 'Ultimate tournament vault with maximum bonus gems' },
    gems: 3500,
    bonusGems: 850,
    moneyPriceUsd: 19.99,
    badge: { bn: 'হাই ভ্যালু', en: 'MEGA PACK' },
    accentColor: '#f59e0b',
  },
];

export const DEFAULT_COIN_EXCHANGE_PACKS: CoinExchangePack[] = [
  {
    id: 'coin_ex_small',
    name: { bn: 'কোর্ট কয়েন ব্যাগ', en: 'Court Coin Bag' },
    description: { bn: 'জেমস দিয়ে দ্রুত ৫০০ কয়েন সংগ্রহ করুন', en: 'Instant coin top-up for club shop gear' },
    coins: 500,
    bonusCoins: 50,
    gemCost: 25,
    accentColor: '#d97706',
  },
  {
    id: 'coin_ex_medium',
    name: { bn: 'নাইট সিরিজ কয়েন কেস', en: 'Night Series Coin Case' },
    description: { bn: 'রেয়ার ও এপিক র‍্যাকেটের জন্য সেরা বিনিময়', en: 'Strong exchange rate for rare & epic rackets' },
    coins: 1500,
    bonusCoins: 250,
    gemCost: 60,
    badge: { bn: '+২৫০ ফ্রি', en: '+250 FREE' },
    accentColor: '#ea580c',
  },
  {
    id: 'coin_ex_large',
    name: { bn: 'লকার মাস্টার গোল্ড ট্রে', en: 'Locker Master Hoard' },
    description: { bn: 'একসাথে ৫,০০০ কয়েন + ১,০০০ বোনাস কয়েন!', en: 'Stock up with 5,000 Coins + 1,000 extra bonus' },
    coins: 5000,
    bonusCoins: 1000,
    gemCost: 175,
    badge: { bn: 'সর্বোচ্চ বোনাস', en: 'MAX BONUS' },
    accentColor: '#f59e0b',
  },
];

export function createDefaultShopConfig(): DynamicShopConfig {
  return {
    items: CATALOG_ITEMS.map((item) => ({
      ...item,
      name: { ...item.name },
      description: { ...item.description },
      limitedTag: item.limitedTag ? { ...item.limitedTag } : undefined,
      perk: item.perk ? { ...item.perk } : undefined,
      perkLabel: item.perkLabel ? { ...item.perkLabel } : undefined,
    })),
    crates: CRATE_DEFINITIONS.map((c) => ({
      ...c,
      name: { ...c.name },
      description: { ...c.description },
      odds: { ...c.odds },
    })),
    gemPacks: DEFAULT_GEM_MONEY_PACKS.map((g) => ({
      ...g,
      name: { ...g.name },
      description: { ...g.description },
      badge: g.badge ? { ...g.badge } : undefined,
    })),
    coinPacks: DEFAULT_COIN_EXCHANGE_PACKS.map((c) => ({
      ...c,
      name: { ...c.name },
      description: { ...c.description },
      badge: c.badge ? { ...c.badge } : undefined,
    })),
  };
}

export function cloneDefaultSiteContent(): SiteContentConfig {
  return {
    images: { ...DEFAULT_SITE_CONTENT.images },
    sections: DEFAULT_SITE_CONTENT.sections.map((s) => ({
      ...s,
      label: { ...s.label },
    })),
    copy: {
      bn: { ...DEFAULT_SITE_CONTENT.copy.bn },
      en: { ...DEFAULT_SITE_CONTENT.copy.en },
    },
    storySteps: DEFAULT_SITE_CONTENT.storySteps.map((st) => ({
      ...st,
      imageAlt: { ...st.imageAlt },
      kicker: { ...st.kicker },
      title: { ...st.title },
      summary: { ...st.summary },
      badge: { ...st.badge },
    })),
    rules: DEFAULT_SITE_CONTENT.rules.map((r) => ({
      ...r,
      title: { ...r.title },
      description: { ...r.description },
      guidance: { ...r.guidance },
      keywords: [...r.keywords],
    })),
    checklist: DEFAULT_SITE_CONTENT.checklist.map((c) => ({
      ...c,
      label: { ...c.label },
    })),
    faqs: DEFAULT_SITE_CONTENT.faqs.map((f) => ({
      ...f,
      question: { ...f.question },
      answer: { ...f.answer },
      tag: { ...f.tag },
    })),
  };
}

export function normalizeSiteContent(raw?: Partial<SiteContentConfig> | null): SiteContentConfig {
  const base = cloneDefaultSiteContent();
  if (!raw || typeof raw !== 'object') return base;

  const images = { ...base.images };
  if (raw.images && typeof raw.images === 'object') {
    for (const k of Object.keys(base.images) as SiteImageKey[]) {
      const val = raw.images[k];
      if (typeof val === 'string') images[k] = val.trim().slice(0, 500);
    }
  }

  const copy = {
    bn: { ...base.copy.bn, ...(raw.copy?.bn ?? {}) },
    en: { ...base.copy.en, ...(raw.copy?.en ?? {}) },
  };

  let sections = base.sections;
  if (Array.isArray(raw.sections) && raw.sections.length > 0) {
    const known = new Map(base.sections.map((s) => [s.id, s]));
    const parsed: SiteSectionMeta[] = [];
    for (const entry of raw.sections) {
      if (entry && known.has(entry.id)) {
        const def = known.get(entry.id)!;
        parsed.push({
          id: def.id,
          enabled: typeof entry.enabled === 'boolean' ? entry.enabled : def.enabled,
          label: entry.label ?? def.label,
        });
        known.delete(entry.id);
      }
    }
    for (const rest of known.values()) parsed.push(rest);
    sections = parsed;
  }

  const storySteps =
    Array.isArray(raw.storySteps) && raw.storySteps.length > 0 ? raw.storySteps : base.storySteps;
  const rules = Array.isArray(raw.rules) && raw.rules.length > 0 ? raw.rules : base.rules;
  const checklist =
    Array.isArray(raw.checklist) && raw.checklist.length > 0 ? raw.checklist : base.checklist;
  const faqs = Array.isArray(raw.faqs) && raw.faqs.length > 0 ? raw.faqs : base.faqs;

  return {
    images,
    sections,
    copy,
    storySteps,
    rules,
    checklist,
    faqs,
    updatedAt: raw.updatedAt,
  };
}

export function normalizeShopConfig(raw?: Partial<DynamicShopConfig> | null): DynamicShopConfig {
  const base = createDefaultShopConfig();
  if (!raw || typeof raw !== 'object') return base;
  const rawItems = Array.isArray(raw.items) && raw.items.length > 0 ? raw.items : base.items;
  const items: CatalogItem[] = rawItems.map((item) => {
    const isVip =
      item.currency === 'money' ||
      item.currency === 'milestone' ||
      Boolean(item.isLimited) ||
      Boolean(DEFAULT_VIP_MILESTONES[item.id]);
    if (!isVip) return item;
    const ms = getItemMilestone(item) ?? DEFAULT_VIP_MILESTONES[item.id];
    const catalogDef = CATALOG_ITEMS.find((c) => c.id === item.id);
    const hasLegacyBn = Boolean(item.description?.bn && item.description.bn.includes('রিয়েল-মানি'));
    const hasLegacyEn = Boolean(
      item.description?.en && /real[- ]?money/i.test(item.description.en)
    );
    const description =
      hasLegacyBn || hasLegacyEn
        ? catalogDef?.description ?? {
            bn: hasLegacyBn
              ? item.description.bn.replace(/রিয়েল-মানি স্পেশাল\s*[—-]?\s*/g, 'VIP মাইলস্টোন — ')
              : item.description.bn,
            en: hasLegacyEn
              ? item.description.en.replace(/limited real[- ]?money special\s*[—-]?\s*/gi, 'Free VIP Milestone — ')
              : item.description.en,
          }
        : item.description;
    return {
      ...item,
      description,
      currency: 'milestone',
      price: 0,
      isLimited: true,
      limitedTag:
        item.limitedTag?.en && !item.limitedTag.en.includes('$')
          ? item.limitedTag
          : { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
      milestone: ms ?? {
        metric: 'wins',
        target: 10,
        label: { bn: '১০টি ম্যাচ জিতুন', en: 'Win 10 Matches' },
      },
    };
  });
  return {
    items,
    crates: Array.isArray(raw.crates) && raw.crates.length > 0 ? raw.crates : base.crates,
    gemPacks: Array.isArray(raw.gemPacks) && raw.gemPacks.length > 0 ? raw.gemPacks : base.gemPacks,
    coinPacks:
      Array.isArray(raw.coinPacks) && raw.coinPacks.length > 0 ? raw.coinPacks : base.coinPacks,
    updatedAt: raw.updatedAt,
  };
}
