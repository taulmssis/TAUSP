// Aggregates every message module into one flat dictionary per language.
//
// A module is `{ ns, en: {...}, az: {...} }`; its keys are prefixed with `ns.` so
// `users.js` (ns 'users') key `title` is used as t('users.title'). Both languages
// live in the same file so a reviewer can see EN and AZ side by side, and
// scripts/check-i18n.mjs fails the build when the two key sets drift.
//
// Wire values (enum names, role names, API fields) are NEVER translated - modules
// only hold display text.

import common from './common';
import enums from './enums';
import nav from './nav';
import topbar from './topbar';
import entity from './entity';
import home from './home';
import profile from './profile';
import password from './password';
import users from './users';
import faculties from './faculties';
import departments from './departments';
import universities from './universities';
import gpaPolicies from './gpaPolicies';
import courses from './courses';
import sections from './sections';
import semesters from './semesters';
import registrationWindow from './registrationWindow';
import instructors from './instructors';
import students from './students';
import audit from './audit';
import announcements from './announcements';

const modules = [
    common, enums, nav, topbar, entity, home, profile, password, users, faculties,
    departments, universities, gpaPolicies, courses, sections, semesters,
    registrationWindow, instructors, students, audit, announcements,
];

function flatten(lang) {
    const out = {};
    for (const mod of modules) {
        for (const [key, value] of Object.entries(mod[lang] || {})) {
            out[`${mod.ns}.${key}`] = value;
        }
    }
    return out;
}

const messages = { en: flatten('en'), az: flatten('az') };

export default messages;
export { modules };
