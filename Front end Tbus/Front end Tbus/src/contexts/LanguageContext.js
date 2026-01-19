import { createContext, useContext, useMemo, useState } from "react";
import { getLanguage, setLanguage, translations } from "../config/translations";

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(getLanguage());

  const changeLanguage = (lang) => {
    // حماية بسيطة: لو حدا بعت قيمة غلط
    const safeLang = translations?.[lang] ? lang : "ar";
    setLanguage(safeLang);
    setLanguageState(safeLang);
  };

  const t = useMemo(() => {
    return (key) => {
      return translations?.[language]?.[key] ?? key;
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
};

