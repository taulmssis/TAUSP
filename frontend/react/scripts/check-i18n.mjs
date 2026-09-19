// Dev-only sanity check for the EN/AZ message catalogs. Run from frontend/react:
//   node scripts/check-i18n.mjs
// Exit code 1 when a catalog is inconsistent or a t('...') key used in the admin UI is missing.
//
// Checks: (1) EN and AZ have identical key sets, (2) {placeholders} match between EN and AZ,
// (3) no empty strings, (4) every literal t('ns.key') in the scanned sources exists,
// (5) dynamic keys such as t(`enums.role.${x}`) have at least one catalog entry under that prefix.
// Informational: AZ text identical to EN (fine for names/acronyms) and unused keys.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const messagesDir = path.join(root, 'src/i18n/messages');
const scanDirs = ['src/adminPages', 'src/components'].map((d) => path.join(root, d));

const errors = [];
const info = [];
const en = {};
const az = {};

for (const file of fs.readdirSync(messagesDir).filter((f) => f.endsWith('.js') && f !== 'index.js').sort()) {
    const mod = (await import(pathToFileURL(path.join(messagesDir, file)).href)).default;
    if (!mod?.ns) { errors.push(`${file}: missing ns`); continue; }
    const enKeys = Object.keys(mod.en || {});
    const azKeys = Object.keys(mod.az || {});
    for (const k of enKeys) if (!(k in mod.az)) errors.push(`${file}: key "${k}" missing in az`);
    for (const k of azKeys) if (!(k in mod.en)) errors.push(`${file}: key "${k}" missing in en`);
    for (const k of enKeys) {
        const e = mod.en[k];
        const a = mod.az[k];
        if (typeof e !== 'string' || (a !== undefined && typeof a !== 'string')) { errors.push(`${file}: "${k}" must be a string`); continue; }
        if (e.trim() === '') errors.push(`${file}: "${k}" is empty in en`);
        if (a === undefined) continue;
        if (a.trim() === '') errors.push(`${file}: "${k}" is empty in az`);
        const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
        if (ph(e) !== ph(a)) errors.push(`${file}: "${k}" placeholders differ (en: ${ph(e) || '-'}, az: ${ph(a) || '-'})`);
        if (e === a && /[a-z]{4,}/i.test(e) && !/^[A-Z0-9 .,:/()&-]+$/.test(e)) info.push(`${file}: "${k}" az identical to en ("${e}")`);
    }
    for (const k of enKeys) { en[`${mod.ns}.${k}`] = mod.en[k]; az[`${mod.ns}.${k}`] = mod.az[k]; }
}

// Plural variants: key_one/key_other count as a use of `key`.
const catalogKeys = new Set(Object.keys(en));
const has = (key) => catalogKeys.has(key) || ['one', 'other'].some((c) => catalogKeys.has(`${key}_${c}`));

function walk(dir) {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
        const p = path.join(dir, d.name);
        if (d.isDirectory()) return d.name === 'messages' ? [] : walk(p);
        return /\.(jsx?|mjs)$/.test(d.name) ? [p] : [];
    });
}

const used = new Set();
const keyRe = /\b(?:t|tr)\(\s*(['"`])((?:\\.|(?!\1).)*?)\1/g;
for (const file of scanDirs.flatMap(walk)) {
    const src = fs.readFileSync(file, 'utf8');
    for (const m of src.matchAll(keyRe)) {
        const key = m[2];
        const rel = path.relative(root, file);
        if (!/^[a-z][A-Za-z0-9]*\./.test(key)) continue; // not one of ours (e.g. a t() from elsewhere)
        if (key.includes('${')) {
            const prefix = key.slice(0, key.indexOf('${'));
            const hit = [...catalogKeys].some((k) => k.startsWith(prefix));
            if (!hit) errors.push(`${rel}: dynamic key "${key}" has no catalog entries under "${prefix}"`);
            for (const k of catalogKeys) if (k.startsWith(prefix)) used.add(k);
        } else {
            used.add(key);
            if (!has(key)) errors.push(`${rel}: missing key "${key}"`);
        }
    }
}

const usedPlain = new Set([...used].map((k) => k.replace(/_(one|other)$/, '')));
for (const k of catalogKeys) {
    const base = k.replace(/_(one|other)$/, '');
    if (!usedPlain.has(base) && !used.has(k)) info.push(`unused key "${k}"`);
}

console.log(`catalog: ${catalogKeys.size} keys per language, ${used.size} used by scanned sources`);
if (process.argv.includes('--verbose')) info.forEach((m) => console.log(`info: ${m}`));
else console.log(`info: ${info.length} notes (run with --verbose)`);
if (errors.length) {
    errors.forEach((m) => console.error(`ERROR: ${m}`));
    console.error(`${errors.length} problem(s)`);
    process.exit(1);
}
console.log('OK');
