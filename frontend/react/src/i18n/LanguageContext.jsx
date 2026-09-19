import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import messages from './messages';
import { makeFormatters } from './format';

// Minimal in-house i18n (English + Azerbaijani). No third-party dependency.
//
//   const { t, lang, setLang, locale, fmt } = useLanguage();
//   t('users.title')                          -> "User Management" / "İstifadəçilərin idarə edilməsi"
//   t('users.created', { name: 'Ali' })       -> "{name}" placeholders are replaced
//   t('students.courseCount', { count: 3 })   -> picks `students.courseCount_one` / `_other`
//                                                 by Intl.PluralRules, falls back to the bare key
//
// A missing az key falls back to the English text, then to the key itself, so a
// forgotten translation never blanks the UI. Outside a <LanguageProvider> every
// hook returns English, which is what keeps shared components (for example the
// AnnouncementComposer that instructors and coordinators also use) working
// unchanged for roles that are not wrapped in the provider.

export const SUPPORTED_LANGS = ['en', 'az'];
export const DEFAULT_LANG = 'en';
const STORAGE_KEY = 'tau.lang';

const LOCALES = { en: 'en-GB', az: 'az-Latn-AZ' };

function readStoredLang() {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (SUPPORTED_LANGS.includes(stored)) return stored;
    } catch {
        // storage can be blocked (private mode) - fall through to the default
    }
    return DEFAULT_LANG;
}

function interpolate(template, params) {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(params, name) && params[name] != null ? String(params[name]) : match
    );
}

function buildValue(lang, setLang) {
    const locale = LOCALES[lang] || LOCALES[DEFAULT_LANG];
    const dict = messages[lang] || messages[DEFAULT_LANG];
    const fallback = messages[DEFAULT_LANG];
    const plural = new Intl.PluralRules(locale);

    const lookup = (key) => dict[key] ?? fallback[key];

    const t = (key, params) => {
        let template;
        if (params && typeof params.count === 'number') {
            template = lookup(`${key}_${plural.select(params.count)}`);
        }
        if (template === undefined) template = lookup(key);
        if (template === undefined) {
            if (import.meta.env?.DEV) console.warn(`[i18n] missing key "${key}"`);
            return key;
        }
        return interpolate(template, params);
    };

    return { lang, setLang, locale, t, fmt: makeFormatters(locale, t) };
}

const LanguageContext = createContext(buildValue(DEFAULT_LANG, () => {}));

export function LanguageProvider({ children }) {
    const [lang, setLangState] = useState(readStoredLang);

    const setLang = useCallback((next) => {
        if (!SUPPORTED_LANGS.includes(next)) return;
        setLangState(next);
        try {
            window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // preference just won't persist
        }
    }, []);

    // Keep <html lang> in sync: needed for correct Azerbaijani casing
    // (text-transform: uppercase turns "i" into "İ" only when lang="az") and for
    // screen readers. Restored when the provider unmounts (logout / role switch).
    useEffect(() => {
        const root = document.documentElement;
        const previous = root.lang;
        root.lang = lang;
        return () => {
            root.lang = previous;
        };
    }, [lang]);

    const value = useMemo(() => buildValue(lang, setLang), [lang, setLang]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
    return useContext(LanguageContext);
}

export function useT() {
    return useContext(LanguageContext).t;
}
