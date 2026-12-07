// ITT Pacer: a Sauce for Zwift mod window that shows the target power for where you are on a time trial course,
// from a plan file (docs/plan-format.md). Plans you open are kept in this window's storage and listed under "Plan".
// A classic script, not a module, so the demo also runs when pacer.html is opened straight from disk.
'use strict';
(() => {
const PF = window.ITTPlanFile;
const EXAMPLES = window.ITT_EXAMPLE_PLANS || [];
const STORE = 'itt-pacer-plans-v1', CURRENT = 'itt-pacer-current-v1';
const HR_SUSTAIN_S = 15;   // HR over the alarm level this long before the alarm
const HR_QUIET_S = 120;    // after +5 / −5 / Fallback or a tap on the alarm, give HR this long to respond
const SYNC_MAX_M = 1000;   // Sync snaps to a section start only if one is this close
const SYNC_UNDO_S = 8;     // after a Sync, the button reads Undo for this long
const NOTE_S = 6;          // how long a Sync note stays in the message line
const $ = id => document.getElementById(id);
const fmt = s => PF.formatClock(Math.abs(s));
const dist = m => (m = Math.max(0, m)) >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

let plan = null, planId = null, live = false;
let adj = 0, fallback = false, shiftM = 0, autoShiftM = 0;
let buf = [], t0 = null, sawStart = false, finished = false, finishT = null;
let SCALE = 1;   // race seconds per real second (20 in the demo)
let hrBuf = [], hrMaxSince = null, hrQuietUntil = 0, decisionPeak = null;
let synced = false, undo = null, undoTimer = null, note = null;   // Sync: a manual sync turns the finish alignment off

// ---------- plans ----------
function loadStore() { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (e) { return []; } }
function saveStore(list) { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch (e) { /* kept for this session only */ } }
let mine = loadStore();
const allPlans = () => [...mine.map(p => ({id: 'my:' + p.file, file: p.file, text: p.text, mine: true})),
                        ...EXAMPLES.map(p => ({id: 'ex:' + p.file, file: p.file, text: p.text, mine: false}))];
const findPlan = id => allPlans().find(p => p.id === id);

function usePlan(id) {
    const entry = findPlan(id);
    if (!entry) return false;
    const p = PF.parse(entry.text);
    if (p.errors.length) return false;
    plan = p; planId = id;
    adj = 0; fallback = false; shiftM = 0; synced = false; clearUndo(); note = null; quietHR(0);
    $('adj').textContent = '±0 W'; $('fb').classList.remove('on');
    $('fb').disabled = !p.sections.some(s => s.fallback !== s.w);
    $('vs').textContent = '';
    try { localStorage.setItem(CURRENT, id); } catch (e) { /* ignore */ }
    $('sec').textContent = p.title;
    rerender();
    return true;
}
function summary(entry) {
    const p = PF.parse(entry.text), S = p.sections, st = p.settings;
    let h = `<b>${esc(p.title)}</b><br>${esc(entry.file)}${entry.mine ? '' : ' (example)'}<br>`;
    if (p.errors.length) return h + p.errors.map(e => `<div class="err">${esc(e)}</div>`).join('');
    const ws = S.map(s => s.w), last = S[S.length - 1];
    h += `${S.length} rows, ${(st.finishKm ?? last.b).toFixed(1)} km` + (p.hasClock ? `, plan time <b>${fmt(last.clock)}</b>` : ', no clock (no ahead/behind)') +
        `. Targets <b>${Math.min(...ws)}–${Math.max(...ws)} W</b>` + (S.some(s => s.fallback !== s.w) ? ', has Fallback' : ', no Fallback') +
        (st.hrAlarmBpm || S.some(s => s.hrMax) ? `, HR alarm ${st.hrAlarmBpm ?? 'per row'}` : '') + '.';
    return h + p.warnings.map(w => `<div class="warn">${esc(w)}</div>`).join('');
}
function fillList(selectId) {
    const sel = $('p_list'), all = allPlans();
    sel.innerHTML = '';
    for (const [label, items] of [['Your plans', all.filter(p => p.mine)], ['Examples', all.filter(p => !p.mine)]]) {
        if (!items.length) continue;
        const g = document.createElement('optgroup'); g.label = label;
        for (const p of items) { const o = document.createElement('option'); o.value = p.id; o.textContent = PF.parse(p.text).title + ' · ' + p.file; g.appendChild(o); }
        sel.appendChild(g);
    }
    if (selectId && findPlan(selectId)) sel.value = selectId;
    showSelected();
}
function showSelected() {
    const entry = findPlan($('p_list').value);
    $('p_info').innerHTML = entry ? summary(entry) : 'No plans yet. Open a plan file, or drop one on this window.';
    $('p_use').disabled = !entry || PF.parse(entry.text).errors.length > 0;
    $('p_del').disabled = !entry || !entry.mine;
}
function openPlans() { fillList(planId); $('plans').hidden = false; $('p_list').focus(); }
function closePlans() { if (plan) $('plans').hidden = true; }
function addFile(file) {
    const r = new FileReader();
    r.onload = () => {
        const text = String(r.result);
        mine = [{file: file.name, text}, ...mine.filter(p => p.file !== file.name)];
        saveStore(mine);
        $('plans').hidden = false;
        fillList('my:' + file.name);
    };
    r.readAsText(file);
}
$('p_list').onchange = showSelected;
$('p_open').onclick = () => $('p_file').click();
$('p_file').onchange = e => { const f = e.target.files[0]; if (f) addFile(f); e.target.value = ''; };
$('p_del').onclick = () => {
    const id = $('p_list').value;
    if (!id.startsWith('my:')) return;
    mine = mine.filter(p => 'my:' + p.file !== id); saveStore(mine);
    if (id === planId) { plan = null; planId = null; }
    fillList();
};
$('p_use').onclick = () => { if (usePlan($('p_list').value)) $('plans').hidden = true; };
$('p_cancel').onclick = closePlans;
addEventListener('dragover', e => { e.preventDefault(); $('plans').classList.add('drop'); $('plans').hidden = false; });
addEventListener('dragleave', e => { if (!e.relatedTarget) $('plans').classList.remove('drop'); });
addEventListener('drop', e => { e.preventDefault(); $('plans').classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f) addFile(f); });

// ---------- race ----------
function sectionAt(km) {
    const S = plan.sections;
    for (let i = 0; i < S.length; i++) if (km < S[i].b) return i;
    return S.length - 1;
}
const target = i => (fallback ? plan.sections[i].fallback : plan.sections[i].w) + adj;
function planClock(km) {
    const S = plan.sections, i = sectionAt(km), s = S[i], prev = i ? S[i - 1].clock : 0;
    const f = Math.min(1, Math.max(0, (km - s.a) / (s.b - s.a)));
    return prev + f * (s.clock - prev);
}
function avg(arr, now, windowS) {
    while (arr.length && (now - arr[0][0]) * SCALE > windowS * 1000) arr.shift();
    return arr.length ? arr.reduce((a, b) => a + b[1], 0) / arr.length : null;
}
function quietHR(s) { hrQuietUntil = performance.now() + s * 1000 / SCALE; hrMaxSince = null; }
function readDist(ad) {
    let d = null, total = null;
    if (ad?.remainingMetric === 'distance' && Number.isFinite(ad.remainingEnd) && Number.isFinite(ad.remaining)) {
        d = ad.remainingEnd - ad.remaining; total = ad.remainingEnd;
    } else if (Number.isFinite(ad?.state?.eventDistance) && ad.state.eventDistance > 0) {
        d = ad.state.eventDistance;
    } else if (Number.isFinite(ad?.state?.distance)) {
        d = ad.state.distance;
    }
    if (total != null && total < 200) { total *= 1000; d *= 1000; }   // in case a source reports km
    return {d, total};
}
function msg(text, cls = '', hr = false) {
    const m = $('msg');
    m.textContent = text || ''; m.style.display = text ? 'block' : 'none';
    m.className = cls; m.dataset.hr = hr && text ? '1' : '';
    m.style.cursor = m.dataset.hr ? 'pointer' : '';
    m.title = m.dataset.hr ? 'Tap to hide the HR alarm for 2 minutes' : '';
}

function render(distM, power, totalM, hr) {
    const now = performance.now();
    if (Number.isFinite(power)) buf.push([now, power]);
    if (Number.isFinite(hr) && hr > 30) hrBuf.push([now, hr]);
    if (!plan) { $('sec').textContent = 'No plan: press Plan'; return; }
    const st = plan.settings, finishM = st.finishKm * 1000;
    if (!synced && totalM && Math.abs(totalM - finishM) < 800) autoShiftM = totalM - finishM;
    if (distM == null) return;
    if (distM <= 1) { sawStart = true; t0 = null; finished = false; finishT = null; decisionPeak = null; }
    else if (t0 == null && (sawStart || distM < 150)) t0 = now - (sawStart ? 0 : distM / 10 * 1000);
    const courseM = distM - autoShiftM - shiftM, km = Math.max(0, courseM / 1000);
    const S = plan.sections, i = sectionAt(km), s = S[i], last = i === S.length - 1;
    const el = t0 != null ? (now - t0) / 1000 * SCALE : null;
    if (courseM >= finishM && !finished) { finished = true; finishT = el; }
    const allOut = st.allOutFromKm != null && km >= st.allOutFromKm;
    const tg = target(i);
    $('tgt').textContent = finished ? 'Done' : Math.round(tg);
    $('tgt').className = finished ? 'done' : '';
    $('sec').textContent = distM <= 1 ? 'Start: ' + s.name : (last && allOut && !finished ? s.name + ': empty it' : s.name);
    const p5 = avg(buf, now, 5), pw = $('pw');
    pw.textContent = p5 == null ? '–' : Math.round(p5);
    pw.className = p5 == null || finished ? '' : (Math.abs(p5 - tg) <= 10 ? 'ok' : (p5 > tg ? 'hi' : 'lo'));
    if (finished) {
        $('nxl').textContent = finishT != null ? 'Your time' : 'Done';
        $('nxt').innerHTML = finishT != null ? fmt(finishT) + (plan.hasClock ? `<small> plan ${fmt(S[S.length - 1].clock)}</small>` : '') : '<small>Log your RPE</small>';
        $('nxt').style.color = '';
    } else if (!last) {
        const toGo = (s.b - km) * 1000;
        $('nxl').textContent = 'Next';
        $('nxt').innerHTML = `${Math.round(target(i + 1))}<small> in ${dist(toGo)}</small>`;
        $('nxt').style.color = toGo < 150 ? '#ffd166' : '';
    } else {
        $('nxl').textContent = 'Finish in';
        $('nxt').textContent = dist(finishM - courseM);
        $('nxt').style.color = '';
    }
    $('pg').style.width = (Math.min(1, Math.max(0, (km - s.a) / (s.b - s.a))) * 100).toFixed(1) + '%';
    const sh = autoShiftM + shiftM;
    $('km').textContent = `km ${km.toFixed(2)}` + (Math.abs(sh) >= 1 ? ` (${synced ? 'sync' : 'align'} ${sh > 0 ? '+' : '−'}${Math.abs(sh).toFixed(0)} m)` : '');
    if (plan.hasClock && el != null && distM > 1 && !finished) {
        const d = el - planClock(km);
        $('vs').textContent = Math.abs(d) < 2 ? 'on plan' : (d < 0 ? `ahead ${fmt(d)}` : `behind ${fmt(d)}`);
    }

    // Heart rate: 10-s average, and the plan's alarm level (per row, or for the whole plan).
    const h = avg(hrBuf, now, 10), max = s.hrMax ?? st.hrAlarmBpm ?? null;
    $('hr').textContent = h == null ? '–' : Math.round(h);
    $('hre').textContent = max ? `· alarm ${Math.round(max)}` : '';
    const over = max != null && h != null && Math.round(h) > max;
    $('hr').className = over ? 'red' : '';
    const dk = st.decisionKm;
    if (dk != null && h != null && km < dk && i === sectionAt(dk - 0.001)) decisionPeak = Math.max(decisionPeak ?? 0, h);
    if (over && !allOut && !finished && distM > 1 && now >= hrQuietUntil) hrMaxSince ??= now; else hrMaxSince = null;
    const alarm = hrMaxSince != null && (now - hrMaxSince) / 1000 * SCALE >= HR_SUSTAIN_S;
    const hasFb = !$('fb').disabled;
    if (note && now > note.until) note = null;

    if (alarm) msg(`HR ${Math.round(h)} over ${Math.round(max)}: press ${fallback || !hasFb ? '−5' : 'Fallback'}`, 'alarm', true);
    else if (note) msg(note.text);
    else if (finished) msg('');
    else if (st.firstMinuteMaxW && distM > 1 && ((el != null && el < 60) || km < 0.5)) msg(`First minute: max ${st.firstMinuteMaxW + adj} W`);
    else if (st.halfwayKm != null && km >= st.halfwayKm && km < st.halfwayKm + 0.7 && !fallback && adj === 0) msg(hasFb ? 'Halfway: easy? +5. Hard? Fallback' : 'Halfway: easy? +5. Hard? −5');
    else if (dk != null && km >= dk && km < dk + 0.3 && !fallback && hasFb) msg(decisionPeak == null ? 'Felt like 9/10? Press Fallback' : `Peak HR ${Math.round(decisionPeak)}. 9/10? Fallback`);
    else msg('');
}

function bump(d) { adj += d; $('adj').textContent = (adj > 0 ? '+' : adj < 0 ? '−' : '±') + Math.abs(adj) + ' W'; quietHR(HR_QUIET_S); rerender(); }
function toggleFallback() { if ($('fb').disabled) return; fallback = !fallback; $('fb').classList.toggle('on', fallback); quietHR(HR_QUIET_S); rerender(); }
function shift(d) { shiftM += d; rerender(); }

// Sync: press it as you reach a spot where a row starts (the start line, the foot of a climb). The nearest row start
// within 1 km snaps to where you are now, and the finish alignment stops moving the plan. Syncing to the start line
// also restarts the plan's clock. For 8 s the button reads Undo.
function setNote(text) { note = {text, until: performance.now() + NOTE_S * 1000}; }
function clearUndo() { undo = null; clearTimeout(undoTimer); $('sync').textContent = 'Sync'; $('sync').classList.remove('on'); }
function sync() {
    if (undo) {
        ({shiftM, synced, t0, sawStart, finished, finishT, decisionPeak} = undo);
        clearUndo(); setNote('Sync undone'); rerender(); return;
    }
    const distM = lastArgs[0];
    if (!plan || distM == null) { setNote('Sync: no distance from Zwift yet'); msg(note.text); return; }
    const courseM = distM - autoShiftM - shiftM;
    let best = null;
    for (const s of plan.sections) { const d = s.a * 1000 - courseM; if (!best || Math.abs(d) < Math.abs(best.d)) best = {s, d}; }
    if (Math.abs(best.d) > SYNC_MAX_M) { setNote('Sync: no row starts within 1 km'); rerender(); return; }
    undo = {shiftM, synced, t0, sawStart, finished, finishT, decisionPeak};
    shiftM = distM - autoShiftM - best.s.a * 1000 - 1;   // 1 m into the row
    synced = true;
    if (best.s.a * 1000 < plan.settings.finishKm * 1000) { finished = false; finishT = null; }
    const moved = Math.round(best.d);
    if (best.s.a === 0) {
        t0 = performance.now(); sawStart = true; decisionPeak = null;
        setNote('Synced to the start: clock from now');
    } else {
        setNote(`Synced: km ${moved >= 0 ? '+' : '−'}${Math.abs(moved)} m`);
    }
    $('sync').textContent = 'Undo'; $('sync').classList.add('on');
    clearTimeout(undoTimer); undoTimer = setTimeout(() => { clearUndo(); rerender(); }, SYNC_UNDO_S * 1000);
    rerender();
}
let lastArgs = [null, null, null];
const rerender = () => render(lastArgs[0], null, lastArgs[2]);
$('up').onclick = () => bump(5);
$('dn').onclick = () => bump(-5);
$('fb').onclick = toggleFallback;
$('kb').onclick = () => shift(50);
$('kf').onclick = () => shift(-50);
$('sync').onclick = sync;
$('cfg').onclick = () => ($('plans').hidden ? openPlans() : closePlans());
$('close').onclick = () => window.close();
$('msg').onclick = () => { if ($('msg').dataset.hr) { quietHR(HR_QUIET_S); rerender(); } };
addEventListener('keydown', e => {
    if (!$('plans').hidden) { if (e.key === 'Escape') closePlans(); else if (e.key === 'Enter' && !$('p_use').disabled) $('p_use').click(); return; }
    if (e.key === 'ArrowUp') bump(5); else if (e.key === 'ArrowDown') bump(-5);
    else if (e.key === 'f' || e.key === 'F') toggleFallback();
    else if (e.key === 'p' || e.key === 'P') openPlans();
    else if (e.key === '[') shift(50); else if (e.key === ']') shift(-50);
    else if (e.key === 's' || e.key === 'S') sync();
});

function onData(ad) {
    const {d, total} = readDist(ad);
    lastArgs = [d, null, total];
    render(d, ad?.state?.power, total, ad?.state?.heartrate);
}

// Demo (opened outside Sauce): the race at 20x speed with made-up power and HR.
// ?km=12 holds one spot; ?hr=185 sets the HR; ?plans opens the Plan panel.
function demo() {
    $('src').textContent = 'demo';
    const q = new URLSearchParams(location.search), fixed = parseFloat(q.get('km')), hrFix = parseFloat(q.get('hr'));
    let start = performance.now(), lastPlan = plan;
    SCALE = Number.isFinite(fixed) ? 1 : 20;
    const kmAt = sec => {
        const S = plan.sections, end = S[S.length - 1].b;
        if (!plan.hasClock) return Math.min(end, sec * 11 / 1000);   // about 40 km/h
        for (let i = 0; i < S.length; i++) { const prev = i ? S[i - 1].clock : 0; if (sec <= S[i].clock) return S[i].a + (sec - prev) / (S[i].clock - prev) * (S[i].b - S[i].a); }
        return end;
    };
    const tick = () => {
        if (!plan) return;
        const now = performance.now();
        if (plan !== lastPlan) { lastPlan = plan; start = now; }   // a new plan restarts the demo
        const sec = (now - start) / 1000 * SCALE;
        if (sec < 1) { t0 = now; sawStart = true; finished = false; finishT = null; }
        let km;
        if (Number.isFinite(fixed)) { km = fixed; t0 = now - ((plan.hasClock ? planClock(km) : km * 1000 / 11) + 6) * 1000; }
        else km = kmAt(sec);
        const tg = target(sectionAt(km));
        lastArgs = [km * 1000, null, null];
        const hr = Number.isFinite(hrFix) ? hrFix : 150 + 0.06 * tg + 6 * Math.sin(sec / 300);
        render(km * 1000, tg + 14 * Math.sin(now / 900), null, hr);
    };
    t0 = start; sawStart = true;
    tick(); setInterval(tick, 250);
    if (q.has('plans')) openPlans();
}

async function start() {
    let saved = null;
    try { saved = localStorage.getItem(CURRENT); } catch (e) { /* ignore */ }
    let common = null;
    try { common = await import('/pages/src/common.mjs'); } catch (e) { common = null; }   // Sauce's own helpers
    live = !!common?.subscribe;
    if (!(saved && usePlan(saved)) && !live && EXAMPLES.length) usePlan('ex:' + EXAMPLES[0].file);   // the demo runs an example
    if (!plan) openPlans();
    if (live) {
        $('src').textContent = 'live';
        try { const ad = await common.rpc.getAthleteData('watching'); if (ad) onData(ad); } catch (e) { /* first update comes from the subscription */ }
        common.subscribe('athlete/watching', onData, {persistent: true});
    } else {
        demo();
    }
}
start();
})();
