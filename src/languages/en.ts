import type { ConsentBarLanguage } from '../texts';

/** English (English) interface texts. Have a native speaker review them before production use. */
export const en: ConsentBarLanguage = {
  code: 'en',
  name: "English",
  englishName: 'English',
  dir: 'ltr',
  texts: {
    bannerTitle: "Your privacy choices",
    bannerText: "We use your personal data only for the purposes you allow. You can change or withdraw your consent at any time.",
    acceptAll: "Accept all",
    rejectAll: "Reject all",
    choose: "Choose",
    preferencesTitle: "Privacy preferences",
    preferencesText: "Choose the purposes for which we may use your personal data.",
    save: "Save choices",
    close: "Close",
    alwaysOn: "Always on",
    dataUsed: "Data used",
    noticeTitle: "About this notice",
    fiduciary: "Data Fiduciary",
    privacyPolicy: "Privacy policy",
    withdrawHelp: "To withdraw consent, switch off a purpose and save your choices.",
    grievance: "Grievances and questions",
    board: "Complain to the Data Protection Board of India",
    language: "Language",
    privacyChoices: "Privacy choices",
  },
};

export default en;
