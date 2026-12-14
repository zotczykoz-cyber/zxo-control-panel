// Texts of the main process (dialogs, notifications, starter files). English is the source language:
// T("Push") looks the sentence up in electron/i18n/<language>.json and falls back to the English text itself.
const DICT = {};
for (const lang of ["pl", "es", "fr"]) {
  try {
    DICT[lang] = require(`./i18n/${lang}.json`);
  } catch {
    DICT[lang] = {};
  }
}
const LANGUAGES = ["en", "pl", "es", "fr"];
let language = "en";

const setLanguage = (lang) => (language = LANGUAGES.includes(lang) ? lang : "en");
/** T("Delete {name}?", { name }) → the sentence in the chosen language with the values filled in. */
const T = (text, vars) => {
  const found = (DICT[language] && DICT[language][text]) || text;
  return vars ? found.replace(/\{(\w+)\}/g, (all, key) => (key in vars ? String(vars[key]) : all)) : found;
};

module.exports = { T, setLanguage, LANGUAGES, language: () => language };
