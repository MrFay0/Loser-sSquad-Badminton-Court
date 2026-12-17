export type Lang = 'bn' | 'en';

export type SectionId = 'fees' | 'conduct' | 'age-curfew' | 'care-belongings';

export interface CourtSection {
  id: SectionId;
  order: number;
  title: Record<Lang, string>;
  shortTitle: Record<Lang, string>;
}

export interface CourtRule {
  id: number;
  sectionId: SectionId;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
  keywords: string[];
}

export const COURT_SECTIONS: CourtSection[] = [
  {
    id: 'fees',
    order: 1,
    title: {
      bn: 'ফি ও খেলার শর্তাবলী',
      en: 'Fees & Match Conditions',
    },
    shortTitle: {
      bn: 'ফি ও শর্তাবলী',
      en: 'Fees & Match',
    },
  },
  {
    id: 'conduct',
    order: 2,
    title: {
      bn: 'আচরণ ও শৃঙ্খলা',
      en: 'Conduct & Discipline',
    },
    shortTitle: {
      bn: 'আচরণ ও শৃঙ্খলা',
      en: 'Conduct',
    },
  },
  {
    id: 'age-curfew',
    order: 3,
    title: {
      bn: 'বয়স, সময় ও নিষেধাজ্ঞা',
      en: 'Age, Curfew & Restrictions',
    },
    shortTitle: {
      bn: 'বয়স ও সময়',
      en: 'Age & Curfew',
    },
  },
  {
    id: 'care-belongings',
    order: 4,
    title: {
      bn: 'পরিচ্ছন্নতা, সামগ্রী ও ব্যক্তিগত জিনিসপত্র',
      en: 'Cleanliness, Care & Belongings',
    },
    shortTitle: {
      bn: 'পরিচ্ছন্নতা ও সামগ্রী',
      en: 'Care & Cleanliness',
    },
  },
];

export const COURT_RULES: CourtRule[] = [
  {
    id: 1,
    sectionId: 'fees',
    title: {
      bn: 'কোর্ট নির্মাণ ও রক্ষণাবেক্ষণ ফি',
      en: 'Court Construction & Maintenance Fee',
    },
    description: {
      bn: 'খেলতে হলে কোর্ট তৈরি ও রক্ষণাবেক্ষণের জন্য ৫০০ টাকা ফি প্রদান করতে হবে।',
      en: 'Players must pay a 500 BDT fee for court construction and ongoing maintenance.',
    },
    keywords: ['500', '৫০০', 'fee', 'ফি', 'taka', 'টাকা', 'bdt', 'maintenance'],
  },
  {
    id: 2,
    sectionId: 'fees',
    title: {
      bn: 'নিজস্ব শাটল/ফেদার',
      en: 'Bring Your Own Shuttlecock',
    },
    description: {
      bn: 'প্রত্যেকে খেলার জন্য নিজস্ব ফেদার (শাটলকক) সাথে আনবেন।',
      en: 'Every player must bring their own feather or shuttlecock to play.',
    },
    keywords: ['shuttle', 'feather', 'শাটল', 'ফেদার', 'শাটলকক'],
  },
  {
    id: 3,
    sectionId: 'fees',
    title: {
      bn: 'পর্যায়ক্রমে খেলার সুযোগ',
      en: 'Play in Rotation / Turn Order',
    },
    description: {
      bn: 'সিরিয়াল অনুযায়ী পর্যায়ক্রমে সবাই খেলার সুযোগ পাবেন।',
      en: 'Everyone will get their turn to play in order according to the serial queue.',
    },
    keywords: ['serial', 'turn', 'queue', 'সিরিয়াল', 'পর্যায়ক্রমে'],
  },
  {
    id: 4,
    sectionId: 'fees',
    title: {
      bn: 'ম্যাচের পয়েন্ট',
      en: 'Match Scoring Format',
    },
    description: {
      bn: 'প্রতিটি ম্যাচ ১৫ পয়েন্টে অনুষ্ঠিত হবে।',
      en: 'Every match will be played to 15 points.',
    },
    keywords: ['15', '১৫', 'point', 'points', 'পয়েন্ট', 'ম্যাচ'],
  },
  {
    id: 5,
    sectionId: 'fees',
    title: {
      bn: 'নির্দিষ্ট সময়ের মধ্যে খেলা',
      en: 'Finish Within Scheduled Time',
    },
    description: {
      bn: 'নির্ধারিত সময়ের মধ্যে খেলা শেষ করতে হবে।',
      en: 'Matches must be completed within the allocated time slot.',
    },
    keywords: ['time', 'নির্ধারিত', 'সময়', 'শেষ'],
  },
  {
    id: 6,
    sectionId: 'conduct',
    title: {
      bn: 'শৃঙ্খলা ও চিল্লাচিল্লি নিষেধ',
      en: 'No Disorder or Shouting',
    },
    description: {
      bn: 'খেলার সময় কোনো প্রকার বিশৃঙ্খলা, তর্ক বা চিল্লাচিল্লি করা সম্পূর্ণ নিষিদ্ধ।',
      en: 'Any form of disorder, arguing, or shouting during play is strictly prohibited.',
    },
    keywords: ['shouting', 'argue', 'discipline', 'শৃঙ্খলা', 'চিল্লাচিল্লি', 'তর্ক'],
  },
  {
    id: 7,
    sectionId: 'conduct',
    title: {
      bn: 'সৌজন্যমূলক আচরণ',
      en: 'Courteous Sportsmanship',
    },
    description: {
      bn: 'সকলের সাথে শালীন, সহনশীল ও সৌজন্যমূলক আচরণ বজায় রাখুন।',
      en: 'Maintain polite, respectful, and patient behavior with everyone.',
    },
    keywords: ['polite', 'respect', 'behavior', 'আচরণ', 'সৌজন্যমূলক', 'শালীন'],
  },
  {
    id: 8,
    sectionId: 'conduct',
    title: {
      bn: 'কোর্টের বাইরে অবস্থান',
      en: 'Stay Outside the Playing Court',
    },
    description: {
      bn: 'দর্শক এবং অপেক্ষারত খেলোয়াড়রা অবশ্যই কোর্টের বাইরে অবস্থান করবেন।',
      en: 'Spectators and waiting players must remain outside the court area.',
    },
    keywords: ['spectator', 'outside', 'waiting', 'দর্শক', 'অপেক্ষারত', 'বাইরে'],
  },
  {
    id: 9,
    sectionId: 'conduct',
    title: {
      bn: 'লাইন কল ও তর্ক এড়ানো',
      en: 'Line Calls & Replay (Let)',
    },
    description: {
      bn: 'ফেদার "ইন" না "আউট" তা নিয়ে মতভেদ হলে তর্ক না করে পয়েন্টটি পুনরায় খেলতে হবে (লেট)।',
      en: 'If there is disagreement over whether a shuttle is "in" or "out", replay the point (let) without arguing.',
    },
    keywords: ['in', 'out', 'let', 'line', 'ইন', 'আউট', 'লেট', 'লাইন'],
  },
  {
    id: 10,
    sectionId: 'age-curfew',
    title: {
      bn: 'ধূমপান নিষেধাজ্ঞা (২৫ বছরের কম বয়সীদের জন্য)',
      en: 'Smoking & Intoxicants Ban (Under 25)',
    },
    description: {
      bn: '২৫ বছরের কম বয়সীদের মাঠে ধূমপান করা সম্পূর্ণ নিষিদ্ধ এবং মাঠের ভেতর মাদকদ্রব্য সেবন নিষিদ্ধ।',
      en: 'Smoking by anyone under 25 is strictly prohibited on the grounds, and all intoxicants are banned inside the court premises.',
    },
    keywords: ['25', '২৫', 'smoking', 'drugs', 'ধূমপান', 'মাদক', 'মাদকদ্রব্য'],
  },
  {
    id: 11,
    sectionId: 'age-curfew',
    title: {
      bn: 'সময় ও বয়সসীমা',
      en: 'Curfew & Age Limit',
    },
    description: {
      bn: 'রাত ১০:০০ টার পর ১৬ বছরের কম বয়সীদের মাঠে অবস্থান করা নিষেধ।',
      en: 'Anyone under 16 years old is not allowed to stay on the grounds after 10:00 PM.',
    },
    keywords: ['10', '16', '১০', '১৬', 'curfew', 'রাত', 'বয়সসীমা'],
  },
  {
    id: 12,
    sectionId: 'care-belongings',
    title: {
      bn: 'কোর্ট ও সামগ্রীর যত্ন',
      en: 'Care for Court & Equipment',
    },
    description: {
      bn: 'কোর্ট, নেট, পোল এবং খেলার অন্যান্য সামগ্রী যত্নসহকারে ব্যবহার করতে হবে।',
      en: 'The court, net, poles, and all playing equipment must be used with proper care.',
    },
    keywords: ['net', 'pole', 'equipment', 'নেট', 'পোল', 'যত্ন', 'সামগ্রী'],
  },
  {
    id: 13,
    sectionId: 'care-belongings',
    title: {
      bn: 'পরিচ্ছন্নতা ও বর্জ্য ব্যবস্থাপনা',
      en: 'Cleanliness & Waste Disposal',
    },
    description: {
      bn: 'কোর্ট ও আশেপাশের পরিবেশ পরিষ্কার রাখুন এবং ময়লা নির্ধারিত স্থানে ফেলুন।',
      en: 'Keep the court and surrounding area clean, and dispose of trash in designated bins.',
    },
    keywords: ['clean', 'trash', 'waste', 'পরিষ্কার', 'ময়লা', 'পরিচ্ছন্নতা'],
  },
  {
    id: 14,
    sectionId: 'care-belongings',
    title: {
      bn: 'ব্যক্তিগত জিনিসপত্র',
      en: 'Personal Belongings',
    },
    description: {
      bn: 'ব্যাগ, ফোন ও মানিব্যাগ কোর্টের বাইরে নিরাপদ স্থানে রাখুন—কোনো কিছু হারালে বা চুরি হলে আয়োজক বা কোর্ট কর্তৃপক্ষ দায়ী থাকবে না।',
      en: 'Keep bags, phones, and wallets in a safe spot outside the court—organizers or management are not liable for any lost or stolen items.',
    },
    keywords: ['bag', 'phone', 'wallet', 'ব্যাগ', 'ফোন', 'মানিব্যাগ', 'চুরি'],
  },
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toLocaleNumber(num: number, lang: Lang, minDigits = 1): string {
  const padded = String(num).padStart(minDigits, '0');
  if (lang === 'en') return padded;
  return padded.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function filterRules(
  rules: CourtRule[],
  sectionFilter: SectionId | 'all',
  query: string
): CourtRule[] {
  const normalized = query.trim().toLowerCase();
  return rules.filter((rule) => {
    if (sectionFilter !== 'all' && rule.sectionId !== sectionFilter) {
      return false;
    }
    if (!normalized) return true;
    const haystack = [
      String(rule.id),
      toLocaleNumber(rule.id, 'bn'),
      rule.title.bn,
      rule.title.en,
      rule.description.bn,
      rule.description.en,
      ...rule.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export type FaqCategory = 'reservations' | 'tournaments' | 'general';

export interface CourtFaq {
  id: string;
  category: FaqCategory;
  question: Record<Lang, string>;
  answer: Record<Lang, string>;
  tag: Record<Lang, string>;
}

export const COURT_FAQS: CourtFaq[] = [
  {
    id: 'faq-reservation-serial',
    category: 'reservations',
    tag: { bn: 'কোর্ট বুকিং', en: 'Reservations' },
    question: {
      bn: 'খেলার জন্য কি আগে থেকে অনলাইন বা ফোনে কোর্ট বুকিং দিতে হয়?',
      en: 'Do players need to reserve a court in advance before arriving?',
    },
    answer: {
      bn: 'না, সাধারণ সন্ধ্যার সেশনের জন্য কোনো অগ্রিম বুকিংয়ের প্রয়োজন নেই। সন্ধ্যা ৬:০০ থেকে রাত ১১:৩০ পর্যন্ত ফ্লাডলাইট স্লটে কোর্টের সাইডলাইন সিরিয়াল বোর্ডে নাম লিখে নিয়ম ০৩ অনুযায়ী পর্যায়ক্রমে সবাই খেলার সুযোগ পান।',
      en: 'No advance online booking is required for regular evening play. During floodlit hours (6:00 PM – 11:30 PM), write your name on the courtside serial board and pairs rotate onto the court in fair turn order (Rule 03).',
    },
  },
  {
    id: 'faq-reservation-squad-slot',
    category: 'reservations',
    tag: { bn: 'গ্রুপ স্লট', en: 'Squad Slots' },
    question: {
      bn: 'দলীয় অনুশীলন বা প্রীতি ম্যাচের জন্য কি আলাদা কোর্ট স্লট নেওয়া যায়?',
      en: 'Can a squad reserve dedicated practice or friendly challenge slots?',
    },
    answer: {
      bn: 'হ্যাঁ, নির্দিষ্ট দিনের প্রীতি সিরিজ বা প্র্যাকটিস ম্যাচের জন্য সন্ধ্যা ৬:০০ টার আগে পরিচালনা কমিটির কোষাধ্যক্ষ বা দায়িত্বশীল সদস্যের সাথে সমন্বয় করে প্রাথমিক স্লট নির্ধারণ করা যায়, তবে তা নিয়মিত সিরিয়াল প্লেয়ারদের অধিকার ব্যাহত না করে পরিচালিত হয়।',
      en: 'Yes—squads planning friendly challenge series or practice drills can coordinate early evening windows with the Ground Committee before 6:00 PM, ensuring regular serial-queue players still receive smooth rotations.',
    },
  },
  {
    id: 'faq-tournament-schedule',
    category: 'tournaments',
    tag: { bn: 'টুর্নামেন্ট সময়সূচী', en: 'Tournaments' },
    question: {
      bn: 'ক্লাবের টুর্নামেন্টগুলো কবে হয় এবং সময়সূচী কীভাবে জানা যায়?',
      en: 'When are club tournaments held and how are schedules announced?',
    },
    answer: {
      bn: 'বার্ষিক উইন্টার ফ্লাডলাইট চ্যাম্পিয়নশিপ (ডিসেম্বর–ফেব্রুয়ারি) এবং ত্রৈমাসিক নকআউট টুর্নামেন্ট সাধারণত প্রতি শুক্র ও শনিবার সন্ধ্যা ৬:৩০ থেকে রাত ১১:০০ টা পর্যন্ত অনুষ্ঠিত হয়। ফিক্সচার ও ড্র নোটিশ বোর্ড ও ক্লাব গ্রুপে ৩ দিন আগে প্রকাশ করা হয়।',
      en: 'The annual Winter Floodlight Championship (Dec–Feb) and quarterly club knockouts run Friday & Saturday evenings from 6:30 PM to 11:00 PM. Official draws and match schedules are posted by the committee at least 3 days prior.',
    },
  },
  {
    id: 'faq-tournament-format',
    category: 'tournaments',
    tag: { bn: 'টুর্নামেন্ট নিয়ম', en: 'Format & Entry' },
    question: {
      bn: 'টুর্নামেন্টে ম্যাচের ফরম্যাট, এন্ট্রি ও শাটল নিয়ম কী?',
      en: 'What match format, entry eligibility, and shuttle rules apply in tournaments?',
    },
    answer: {
      bn: 'গ্রুপ পর্বের সব ম্যাচ ১৫ পয়েন্টে (১৪-১৪ ডিউসে ২ পয়েন্ট ব্যবধান, সর্বোচ্চ ২১ পয়েন্ট) এবং সেমিফাইনাল-ফাইনাল বেস্ট অব থ্রি (১৫ পয়েন্ট × ৩ সেট) ফরম্যাটে খেলা হয়। অংশগ্রহণকারীদের ৫০০ টাকা কোর্ট ফি পরিশোধ থাকতে হবে এবং মানসম্মত ফেদার শাটল আনতে হবে।',
      en: 'Group matches follow 15-point sets (win-by-2 at 14-14, capped at 21), while semifinals and finals use best-of-three 15-point sets. Players must have settled the 500 BDT ground maintenance fee and use tournament-grade shuttles.',
    },
  },
  {
    id: 'faq-rain-reschedule',
    category: 'tournaments',
    tag: { bn: 'আবহাওয়া ও রিশিডিউল', en: 'Weather Policy' },
    question: {
      bn: 'বৃষ্টি বা ভেজা কোর্টের কারণে নির্ধারিত ম্যাচ বাতিল হলে কী হয়?',
      en: 'What happens if rain or damp weather interrupts a scheduled evening or tournament fixture?',
    },
    answer: {
      bn: 'আউটডোর অ্যাক্রিলিক কোর্টে নিরাপত্তা সবার আগে—বৃষ্টি বা কুয়াশায় কোর্ট পিচ্ছিল হলে খেলা সাময়িক স্থগিত থাকে। ফিক্সড ম্যাচ ও টুর্নামেন্ট রাউন্ডগুলো পরবর্তী শুষ্ক সন্ধ্যার প্রথম স্লটে আগের স্কোর থেকেই পুনঃনির্ধারিত হয়।',
      en: 'Player safety comes first on our outdoor acrylic surface. If rain or heavy dew makes lines slick, play pauses immediately and interrupted tournament fixtures resume from their saved score in the next dry evening slot.',
    },
  },
  {
    id: 'faq-curfew-guests',
    category: 'general',
    tag: { bn: 'অতিথি ও বয়সসীমা', en: 'Guests & Curfew' },
    question: {
      bn: 'অতিথি খেলোয়াড় কি খেলতে পারেন এবং অনূর্ধ্ব-১৬ খেলোয়াড়দের সময়সীমা কী?',
      en: 'Can guest players join a match, and how strictly is the youth curfew enforced?',
    },
    answer: {
      bn: 'নিয়মিত সদস্যের রেফারেন্সে অতিথি খেলোয়াড় ট্রায়াল ম্যাচ খেলতে পারেন, তবে ধারাবাহিক খেলার জন্য ৫০০ টাকা রক্ষণাবেক্ষণ ফি প্রযোজ্য। রাত ১০:০০ টার পর ১৬ বছরের কম বয়সীদের কোর্ট এলাকায় অবস্থান সম্পূর্ণ নিষিদ্ধ (নিয়ম ১১)।',
      en: 'Guest players accompanied by a regular member may join trial rotations, while ongoing play requires the 500 BDT court maintenance contribution. Rule 11 is strictly enforced: players under 16 conclude all matches before 10:00 PM.',
    },
  },
];

export function filterFaqs(
  faqs: CourtFaq[],
  category: FaqCategory | 'all'
): CourtFaq[] {
  if (category === 'all') return faqs;
  return faqs.filter((item) => item.category === category);
}

