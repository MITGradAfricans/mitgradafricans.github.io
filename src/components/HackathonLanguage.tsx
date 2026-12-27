import React, { createContext, useContext, useState } from "react";
import {
  HackathonText,
  hackathonText,
  Language,
} from "../constants/hackathonText";

const STORAGE_KEY = "hackathon-language";

/** A message that follows the language button after it is shown. */
export type Message = { text: (t: HackathonText) => string } | null;

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: "en", setLanguage: () => {} });

function firstLanguage(): Language {
  try {
    const chosen = localStorage.getItem(STORAGE_KEY);
    if (chosen === "en" || chosen === "fr") return chosen;
  } catch {
    // Some private windows block storage. Use the browser's language instead.
  }
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
}

export function HackathonLanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [language, setLanguageState] = useState(firstLanguage);

  const setLanguage = (chosen: Language) => {
    setLanguageState(chosen);
    try {
      localStorage.setItem(STORAGE_KEY, chosen);
    } catch {
      // The choice still applies until the page is reloaded.
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useHackathonText() {
  const { language } = useContext(LanguageContext);
  return { language, t: hackathonText[language] };
}

export function LanguageSwitch() {
  const { language, setLanguage } = useContext(LanguageContext);
  return (
    <div
      className="hackathon-language"
      role="group"
      aria-label="Langue / Language"
    >
      {(
        [
          ["fr", "Français"],
          ["en", "English"],
        ] as const
      ).map(([code, name]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={language === code}
          onClick={() => setLanguage(code)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
