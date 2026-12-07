// ITT Pacer plan files: reads and writes the format described in docs/plan-format.md.
// A plan is a Markdown file: a "# " title, "- key: value" settings, and a table with one row per section.
// Works as a classic browser script (window.ITTPlanFile) and in Node (module.exports).
'use strict';
(function (root) {
    const FORMAT = 'itt-pacer-plan 1';
    const SETTINGS = {   // key in the file -> property, and what it is
        course: ['course', 'text'],
        finish_km: ['finishKm', 'km'],
        first_minute_max_w: ['firstMinuteMaxW', 'W'],
        hr_alarm_bpm: ['hrAlarmBpm', 'bpm'],
        halfway_km: ['halfwayKm', 'km'],
        decision_km: ['decisionKm', 'km'],
        all_out_from_km: ['allOutFromKm', 'km'],
    };
    const REQUIRED = ['from_km', 'to_km', 'target_w'];

    // "m:ss", "h:mm:ss" or plain seconds -> seconds (null if empty, NaN if unreadable)
    function parseClock(s) {
        s = String(s).trim();
        if (!s) return null;
        if (/^\d+(\.\d+)?$/.test(s)) return +s;
        const m = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
        if (!m || +m[2] > 59 || (m[3] != null && +m[3] > 59)) return NaN;
        return m[3] != null ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2];
    }
    function formatClock(s) {
        s = Math.round(s);
        const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0');
        return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
    }
    // Split a Markdown table row into cells. "\|" is a literal pipe inside a cell.
    function cells(line) {
        let t = line.trim();
        if (t.startsWith('|')) t = t.slice(1);
        if (t.endsWith('|') && !t.endsWith('\\|')) t = t.slice(0, -1);
        return t.split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
    }
    const key = s => s.trim().toLowerCase().replace(/[\s-]+/g, '_');
    const num = s => (String(s).trim() === '' ? null : Number(String(s).trim()));

    // Returns {title, settings, sections, hasClock, errors, warnings}. If errors is not empty, don't use the plan.
    function parse(text) {
        const errors = [], warnings = [], raw = {};
        let title = '', header = null, rows = [], tableState = 'before';
        String(text).replace(/^﻿/, '').split(/\r?\n/).forEach((line0, idx) => {
            const n = idx + 1, line = line0.trim();
            if (tableState === 'in' && !line.startsWith('|')) tableState = 'after';
            if (!title && /^#\s+\S/.test(line)) { title = line.replace(/^#\s+/, '').trim(); return; }
            const kv = line.match(/^[-*]\s+([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/);
            if (kv && tableState !== 'in') { if (!(key(kv[1]) in raw)) raw[key(kv[1])] = {value: kv[2].trim(), n}; return; }
            if (!line.startsWith('|') || tableState === 'after') return;
            const c = cells(line);
            if (tableState === 'before') {
                const names = c.map(key);
                if (REQUIRED.every(k => names.includes(k))) { header = names; tableState = 'in'; }
                return;
            }
            if (c.every(x => /^:?-+:?$/.test(x))) return;   // the |---|---| line under the header
            rows.push({c, n});
        });

        // Settings
        const settings = {};
        for (const [k, {value, n}] of Object.entries(raw)) {
            if (k === 'format') {
                if (value.toLowerCase() !== FORMAT) warnings.push(`Line ${n}: format "${value}" isn't "${FORMAT}"; reading it as version 1.`);
                continue;
            }
            const s = SETTINGS[k];
            if (!s) continue;   // other keys are allowed and ignored
            if (s[1] === 'text') { settings[s[0]] = value; continue; }
            if (value === '' || /^(off|none|-)$/i.test(value)) continue;
            const v = Number(value.replace(/\s*(km|w|bpm)$/i, ''));
            if (!Number.isFinite(v) || v < 0) errors.push(`Line ${n}: ${k} "${value}" isn't a number of ${s[1]}.`);
            else settings[s[0]] = v;
        }

        // Table
        if (!header) {
            errors.push('No plan table found. It needs a header row with from_km, to_km and target_w (see docs/plan-format.md).');
            return {title, settings, sections: [], hasClock: false, errors, warnings};
        }
        const col = k => header.indexOf(k);
        const get = (r, k) => (col(k) >= 0 ? (r.c[col(k)] ?? '') : '');
        const sections = [];
        let seen = 0, prevB;   // rows read so far (readable or not), and where the row above ended
        for (const r of rows) {
            const where = `Line ${r.n}`;
            const a = num(get(r, 'from_km')), b = num(get(r, 'to_km')), w = num(get(r, 'target_w'));
            const fb = num(get(r, 'fallback_w')), hr = num(get(r, 'hr_max_bpm')), clock = parseClock(get(r, 'clock'));
            if (a == null && b == null && w == null) continue;   // empty row
            const bad = [];
            if (!Number.isFinite(a) || a < 0) bad.push(`from_km "${get(r, 'from_km')}"`);
            if (!Number.isFinite(b) || b < 0) bad.push(`to_km "${get(r, 'to_km')}"`);
            if (!Number.isFinite(w) || w < 0 || w > 2500) bad.push(`target_w "${get(r, 'target_w')}"`);
            if (fb != null && (!Number.isFinite(fb) || fb < 0 || fb > 2500)) bad.push(`fallback_w "${get(r, 'fallback_w')}"`);
            if (hr != null && (!Number.isFinite(hr) || hr < 60 || hr > 250)) bad.push(`hr_max_bpm "${get(r, 'hr_max_bpm')}"`);
            if (Number.isNaN(clock)) bad.push(`clock "${get(r, 'clock')}" (use m:ss, h:mm:ss or seconds)`);
            const first = seen++ === 0, above = prevB;
            prevB = Number.isFinite(b) ? b : undefined;
            if (bad.length) { errors.push(`${where}: can't read ${bad.join(', ')}.`); continue; }
            if (b <= a) { errors.push(`${where}: to_km ${b} must be more than from_km ${a}.`); continue; }
            const prev = sections[sections.length - 1];
            if (first && a > 0.005) errors.push(`${where}: the first row must start at 0 km, not ${a}.`);
            if (!first && above != null && Math.abs(a - above) > 0.005) errors.push(`${where}: from_km ${a} doesn't follow on from the row above (to_km ${above}).`);
            if (prev && clock != null && prev.clock != null && clock <= prev.clock) errors.push(`${where}: clock ${get(r, 'clock')} must be later than the row above.`);
            sections.push({a, b, w, fallback: fb ?? w, clock, hrMax: hr, name: get(r, 'section') || `${a}–${b} km`, n: r.n});
        }
        if (!sections.length && !errors.length) errors.push('The plan table has no rows.');
        const hasClock = sections.length > 0 && sections.every(s => s.clock != null);
        if (sections.some(s => s.clock != null) && !hasClock) warnings.push('Some rows have no clock, so ahead/behind is off. Give every row a clock, or none.');
        if (!hasClock) sections.forEach(s => { s.clock = null; });
        const last = sections[sections.length - 1];
        if (last) {
            if (settings.finishKm == null) settings.finishKm = last.b;
            else if (Math.abs(settings.finishKm - last.b) > 0.05) warnings.push(`finish_km ${settings.finishKm} isn't where the last row ends (${last.b} km).`);
        }
        return {title: title || settings.course || 'ITT plan', settings, sections, hasClock, errors, warnings};
    }

    // Write a plan file. plan: {title, intro, settings: {key: value}, extra: {key: value}, rows: [{from_km, to_km, target_w,
    // fallback_w, clock (s), hr_max_bpm, section}], notes}. Columns with no values are left out.
    function format(plan) {
        const cols = [['from_km', r => r.from_km.toFixed(3).replace(/0{1,2}$/, '')], ['to_km', r => r.to_km.toFixed(3).replace(/0{1,2}$/, '')],
            ['target_w', r => String(Math.round(r.target_w))], ['fallback_w', r => (r.fallback_w == null ? '' : String(Math.round(r.fallback_w)))],
            ['clock', r => (r.clock == null ? '' : formatClock(r.clock))], ['hr_max_bpm', r => (r.hr_max_bpm == null ? '' : String(Math.round(r.hr_max_bpm)))],
            ['section', r => (r.section || '').replace(/\|/g, '\\|')]]
            .filter(([k, f]) => k === 'section' || REQUIRED.includes(k) || plan.rows.some(r => f(r) !== ''));
        const table = [cols.map(c => c[0]), ...plan.rows.map(r => cols.map(([, f]) => f(r)))];
        const width = cols.map((_, j) => Math.max(...table.map(t => t[j].length)));
        const right = j => cols[j][0] !== 'section';
        const line = t => '| ' + t.map((v, j) => (right(j) ? v.padStart(width[j]) : v.padEnd(width[j]))).join(' | ') + ' |';
        const sep = '|' + width.map((w, j) => (right(j) ? '-'.repeat(w + 1) + ':' : ':' + '-'.repeat(w + 1))).join('|') + '|';
        const out = [`# ${plan.title}`, ''];
        if (plan.intro) out.push(plan.intro, '');
        out.push(`- format: ${FORMAT}`);
        for (const [k, v] of Object.entries({...plan.settings, ...plan.extra})) if (v != null && v !== '') out.push(`- ${k}: ${v}`);
        out.push('', line(table[0]), sep, ...table.slice(1).map(line), '');
        if (plan.notes) out.push(plan.notes.trim(), '');
        return out.join('\n');
    }

    const api = {parse, format, parseClock, formatClock, FORMAT};
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.ITTPlanFile = api;
})(typeof window !== 'undefined' ? window : globalThis);
