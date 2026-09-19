import { useCallback } from 'react';
import { useLanguage } from './LanguageContext';
import serverErrors from './serverErrors';

// Turns a failed fetch Response into a message the admin can read.
//
// The backend has no stable error codes - only a coarse `error` (NotFound, Conflict ...)
// plus an English `message` sentence - so Azerbaijani is produced by matching that
// sentence against ./serverErrors (exact strings + a few regex patterns). Anything not
// in the table is shown as the server sent it, so a new backend message degrades to
// English instead of disappearing. The body shapes understood are:
//   ToActionResult      { error, message }            (camelCase)
//   middleware / 429    { Error, Message }            (PascalCase - see audit finding XC-3)
//   framework           ProblemDetails { title, errors: { field: [msg] } }

export async function readApiError(res) {
    let body = null;
    try {
        body = await res.clone().json();
    } catch {
        // empty or non-JSON body (proxy error page, 502 ...)
    }

    let message = null;
    if (body && typeof body === 'object') {
        message = body.message ?? body.Message ?? null;
        if (!message && body.errors && typeof body.errors === 'object') {
            message = Object.values(body.errors).flat().filter(Boolean).join(' ') || null;
        }
        if (!message) message = body.title ?? null;
    }

    return { status: res.status, message };
}

export function localizeServerMessage(lang, message) {
    if (!message || lang !== 'az') return message;

    const exact = serverErrors.exact[message];
    if (exact) return exact;

    for (const [pattern, template] of serverErrors.patterns) {
        const match = message.match(pattern);
        if (match) return template.replace(/\$(\d)/g, (_, i) => match[Number(i)] ?? '');
    }
    return message;
}

// const errorText = useApiError();
// if (!res.ok) alert(t('users.createFailed', { reason: await errorText(res) }));
export function useApiError() {
    const { t, lang } = useLanguage();

    return useCallback(async (res) => {
        const { status, message } = await readApiError(res);
        return message ? localizeServerMessage(lang, message) : t('common.error.status', { status });
    }, [t, lang]);
}
