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
