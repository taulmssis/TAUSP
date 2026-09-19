// Locale-aware formatting helpers, bound to the active locale by LanguageContext
// (`const { fmt } = useLanguage()`). Everything here is display-only: values sent to
// the API (ISO dates, enum names, numbers) are never passed through these.

function toDate(value) {
    if (value instanceof Date) return value;
    if (value == null || value === '') return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}

export function makeFormatters(locale, t) {
    const f = {
        // 19 Sep 2026 / 19 sen 2026
        date(value, options = { day: '2-digit', month: 'short', year: 'numeric' }) {
            const d = toDate(value);
            return d ? d.toLocaleDateString(locale, options) : '';
        },

        // 19 Sep 2026, 14:30
        dateTime(value) {
            const d = toDate(value);
            return d ? d.toLocaleString(locale, {
                day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
            }) : '';
        },

        // 14:30 (24-hour in both languages)
        time(value) {
            const d = toDate(value);
            return d ? d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
        },

        // "September 2026" / "sentyabr 2026"
        monthYear(value) {
            const d = toDate(value);
            return d ? d.toLocaleDateString(locale, { month: 'long', year: 'numeric' }) : '';
        },

        // "Saturday, 19 September" / "şənbə, 19 sentyabr"
        longDate(value) {
            const d = toDate(value);
            return d ? d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }) : '';
        },

        // 3.5 / 3,5 - pass Intl.NumberFormat options for decimals
        number(value, options) {
            if (value == null || value === '' || Number.isNaN(Number(value))) return '';
            return new Intl.NumberFormat(locale, options).format(Number(value));
        },

        // GPA-style fixed decimals: 3.14 / 3,14
        fixed(value, digits = 2) {
            return f.number(value, { minimumFractionDigits: digits, maximumFractionDigits: digits });
        },

        // "just now" / "5m ago" / "3h ago" / "2d ago" / date - same thresholds as utils/time.js
        relativeTime(value) {
            const d = toDate(value);
            if (!d) return '';
            const diffMinutes = Math.round((Date.now() - d.getTime()) / 60000);
            if (diffMinutes < 1) return t('common.time.justNow');
            if (diffMinutes < 60) return t('common.time.minutesAgo', { n: diffMinutes });
            const diffHours = Math.round(diffMinutes / 60);
            if (diffHours < 24) return t('common.time.hoursAgo', { n: diffHours });
            const diffDays = Math.round(diffHours / 24);
            if (diffDays < 7) return t('common.time.daysAgo', { n: diffDays });
            return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
        },

        // Locale-aware, case/diacritic-tolerant helpers for sorting and searching.
        // 'az' matters: default casing maps I->i, Azerbaijani maps I->ı and İ->i.
        compare(a, b) {
            return String(a ?? '').localeCompare(String(b ?? ''), locale);
        },
        lower(value) {
            return String(value ?? '').toLocaleLowerCase(locale);
        },
        includes(haystack, needle) {
            return f.lower(haystack).includes(f.lower(needle));
        },
    };
    return f;
}
