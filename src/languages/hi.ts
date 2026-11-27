import type { ConsentBarLanguage } from '../texts';

/** Hindi (हिन्दी) interface texts. Have a native speaker review them before production use. */
export const hi: ConsentBarLanguage = {
  code: 'hi',
  name: "हिन्दी",
  englishName: 'Hindi',
  dir: 'ltr',
  texts: {
    bannerTitle: "आपकी निजता के विकल्प",
    bannerText: "हम आपके निजी डेटा का उपयोग केवल उन्हीं उद्देश्यों के लिए करते हैं जिनकी आप अनुमति देते हैं। आप कभी भी अपनी सहमति बदल सकते हैं या वापस ले सकते हैं।",
    acceptAll: "सभी स्वीकार करें",
    rejectAll: "सभी अस्वीकार करें",
    choose: "चुनें",
    preferencesTitle: "निजता की प्राथमिकताएँ",
    preferencesText: "चुनें कि हम आपके निजी डेटा का उपयोग किन उद्देश्यों के लिए कर सकते हैं।",
    save: "विकल्प सहेजें",
    close: "बंद करें",
    alwaysOn: "हमेशा चालू",
    dataUsed: "उपयोग होने वाला डेटा",
    noticeTitle: "इस सूचना के बारे में",
    fiduciary: "डेटा न्यासी",
    privacyPolicy: "निजता नीति",
    withdrawHelp: "सहमति वापस लेने के लिए किसी उद्देश्य को बंद करें और विकल्प सहेजें।",
    grievance: "शिकायत और प्रश्न",
    board: "भारतीय डेटा संरक्षण बोर्ड में शिकायत करें",
    language: "भाषा",
    privacyChoices: "निजता के विकल्प",
  },
};

export default hi;
