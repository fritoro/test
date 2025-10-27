import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en.json";
import it from "../locales/it.json";
import fr from "../locales/fr.json";

// Get language from localStorage or default to 'en'
const savedLanguage = localStorage.getItem('preferredLanguage') || 'en';

i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      it: { translation: it },
      fr: { translation: fr },
    },
    lng: savedLanguage, // Load from localStorage for non-logged-in users
    fallbackLng: "en", // fallback language if translation not found
    interpolation: {
      escapeValue: false, // react already escapes
    },
    react: {
      useSuspense: false, // Disable suspense to prevent flash of translation keys
    },
  });

export default i18n;