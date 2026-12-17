import { Lang } from './courtRules';

export interface ReadinessItem {
  id: string;
  ruleId: number;
  label: Record<Lang, string>;
}

export const PRE_MATCH_CHECKLIST: ReadinessItem[] = [
  {
    id: 'fee',
    ruleId: 1,
    label: {
      bn: '৫০০ টাকা কোর্ট নির্মাণ ও রক্ষণাবেক্ষণ ফি জমা দেওয়া হয়েছে',
      en: '500 BDT court maintenance fee settled with committee',
    },
  },
  {
    id: 'shuttle',
    ruleId: 2,
    label: {
      bn: 'নিজস্ব ফেদার বা নাইলন শাটলকক সাথে আনা হয়েছে',
      en: 'Personal shuttlecock packed for your rotation set',
    },
  },
  {
    id: 'serial',
    ruleId: 3,
    label: {
      bn: 'সাইডলাইন সিরিয়াল বোর্ডে নাম লেখা সম্পন্ন হয়েছে',
      en: 'Name logged cleanly on the sideline serial queue',
    },
  },
  {
    id: 'shoes',
    ruleId: 12,
    label: {
      bn: 'পরিষ্কার কোর্ট জুতা ও নিজস্ব ব্যাগ বাউন্ডারির বাইরে রাখা হয়েছে',
      en: 'Clean shoes worn & valuables zipped outside the lines',
    },
  },
  {
    id: 'curfew',
    ruleId: 11,
    label: {
      bn: 'বয়সসীমা (রাত ১০:০০) ও ধূমপানমুক্ত শৃঙ্খলা যাচাই করা হয়েছে',
      en: '10:00 PM youth curfew & smoke-free ground rules verified',
    },
  },
];
