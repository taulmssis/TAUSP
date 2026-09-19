import React from 'react';
import { useLanguage, SUPPORTED_LANGS } from '../i18n/LanguageContext';
import './LanguageSwitcher.css';

// EN | AZ toggle for the topbar. The choice is persisted by LanguageProvider
// (localStorage key "tau.lang") and applies immediately - no reload.
export default function LanguageSwitcher() {
    const { lang, setLang, t } = useLanguage();

    return (
        <div className="ls-switch" role="group" aria-label={t('common.lang.label')}>
            {SUPPORTED_LANGS.map((code) => (
                <button
                    key={code}
                    type="button"
                    className={`ls-btn ${lang === code ? 'is-active' : ''}`}
                    aria-pressed={lang === code}
                    title={t('common.lang.switchTo', { name: t(`common.lang.${code}`) })}
                    onClick={() => setLang(code)}
                >
                    {code.toUpperCase()}
                </button>
            ))}
        </div>
    );
}
