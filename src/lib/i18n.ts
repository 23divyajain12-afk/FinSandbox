import type { Language } from '@shared/types';

export const LANGUAGE_OPTIONS: { code: Language; label: string }[] = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'हिंदी' },
  { code: 'mr-IN', label: 'मराठी' },
  { code: 'ta-IN', label: 'தமிழ்' },
];

type Dict = Record<string, string>;

const en: Dict = {
  appName: 'Finance Sandbox',
  tagline: 'Learn money by trying it.',
  nav_home: 'Home',
  nav_timeTravel: 'Time Travel',
  nav_microSims: '60s Micro-Sims',
  nav_crash: 'Crash Test',
  nav_mentor: 'Voice Mentor',
  nav_schemes: 'Scheme Hunter',
  nav_leaderboard: 'Leaderboard',
  wealthScore: 'WealthScore',
  privacyInspector: 'Privacy Inspector',
  calendarNudges: 'Calendar Nudges',
  clearData: 'Clear local data',
  language: 'Language',
};

const hi: Dict = {
  tagline: 'पैसे को आज़माकर सीखें।',
  nav_home: 'होम',
  nav_timeTravel: 'टाइम ट्रैवल',
  nav_microSims: '60 सेकंड सिमुलेशन',
  nav_crash: 'क्रैश टेस्ट',
  nav_mentor: 'वॉइस मेंटर',
  nav_schemes: 'योजना खोजें',
  nav_leaderboard: 'लीडरबोर्ड',
  wealthScore: 'वेल्थ स्कोर',
  privacyInspector: 'प्राइवेसी इंस्पेक्टर',
  calendarNudges: 'कैलेंडर रिमाइंडर',
  clearData: 'लोकल डेटा हटाएँ',
  language: 'भाषा',
};

const mr: Dict = {
  tagline: 'पैसे वापरून शिका.',
  nav_home: 'होम',
  nav_timeTravel: 'टाइम ट्रॅव्हल',
  nav_microSims: '60 सेकंद सिम्युलेशन',
  nav_crash: 'क्रॅश टेस्ट',
  nav_mentor: 'व्हॉइस मेंटॉर',
  nav_schemes: 'योजना शोधा',
  nav_leaderboard: 'लीडरबोर्ड',
  wealthScore: 'वेल्थ स्कोअर',
  privacyInspector: 'प्रायव्हसी इन्स्पेक्टर',
  calendarNudges: 'कॅलेंडर रिमाइंडर',
  clearData: 'लोकल डेटा हटवा',
  language: 'भाषा',
};

const ta: Dict = {
  tagline: 'பணத்தை முயற்சித்து கற்றுக்கொள்ளுங்கள்.',
  nav_home: 'முகப்பு',
  nav_timeTravel: 'டைம் டிராவல்',
  nav_microSims: '60 விநாடி சிம்யூலேஷன்',
  nav_crash: 'கிராஷ் டெஸ்ட்',
  nav_mentor: 'குரல் வழிகாட்டி',
  nav_schemes: 'திட்டம் தேடு',
  nav_leaderboard: 'லீடர்போர்டு',
  wealthScore: 'வெல்த் ஸ்கோர்',
  privacyInspector: 'தனியுரிமை ஆய்வாளர்',
  calendarNudges: 'நாட்காட்டி நினைவூட்டல்',
  clearData: 'சாதன தரவை அழி',
  language: 'மொழி',
};

const DICTS: Record<Language, Dict> = {
  'en-IN': en,
  'hi-IN': { ...en, ...hi },
  'mr-IN': { ...en, ...mr },
  'ta-IN': { ...en, ...ta },
};

export function t(language: Language, key: string): string {
  return DICTS[language][key] ?? en[key] ?? key;
}
