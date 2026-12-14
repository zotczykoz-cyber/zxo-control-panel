/// <reference types="vite/client" />
import type { Language } from "./api";

// Texts of the window. English is the source language: t("Servers") looks the sentence up in
// src/i18n/<language>/*.json and falls back to the English text itself, so a missing translation is never blank.
// To add a language: a folder next to "pl" with the same files, and one line in LANGUAGES.
export const LANGUAGES: { id: Language; name: string }[] = [
  { id: "en", name: "English" },
  { id: "pl", name: "Polski" },
  { id: "es", name: "Español" },
  { id: "fr", name: "Français" },
];
const LOCALES: Record<Language, string> = { en: "en-GB", pl: "pl-PL", es: "es-ES", fr: "fr-FR" };

const files = import.meta.glob<Record<string, string>>("./i18n/*/*.json", { eager: true, import: "default" });
const DICT: Record<string, Record<string, string>> = {};
for (const [file, entries] of Object.entries(files)) {
  const lang = file.split("/")[2];
  DICT[lang] = { ...DICT[lang], ...entries };
}

let language: Language = "en";
export const setLanguage = (lang: Language) => {
  language = LANGUAGES.some((l) => l.id === lang) ? lang : "en";
  document.documentElement.lang = language;
};
export const getLanguage = () => language;
/** The locale for dates and numbers in the chosen language. */
export const locale = () => LOCALES[language];

/** t("{n} of {all} running", { n, all }) → the sentence in the chosen language with the values filled in. */
export function t(text: string, vars?: Record<string, string | number>) {
  const found = DICT[language]?.[text] ?? text;
  return vars ? found.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key]) : all)) : found;
}
