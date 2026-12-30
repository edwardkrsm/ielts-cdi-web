'use strict';
/* IELTS Reading, giao diện thi trên máy. Không cần máy chủ: mở index.html là chạy. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), layer = $('#layer');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('ielts-cdi:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ielts-cdi:' + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem('ielts-cdi:' + k); } catch { } }
};
const ROM = 'i ii iii iv v vi vii viii ix x xi xii xiii xiv xv'.split(' ');
const NUMW = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'];
const KIND = { tfng: 'True / False / Not Given', ynng: 'Yes / No / Not Given', gap: 'Điền từ', bank: 'Điền từ theo danh sách', head: 'Nối tiêu đề (headings)', para: 'Tìm thông tin trong đoạn', match: 'Nối thông tin', ends: 'Nối nửa câu', mcq: 'Trắc nghiệm một đáp án', multi: 'Trắc nghiệm nhiều đáp án' };
const LIM = { 1: 'ONE WORD ONLY', 2: 'NO MORE THAN TWO WORDS', 3: 'NO MORE THAN THREE WORDS', '1n': 'ONE WORD AND/OR A NUMBER', '2n': 'NO MORE THAN TWO WORDS AND/OR A NUMBER', '3n': 'NO MORE THAN THREE WORDS AND/OR A NUMBER' };
const VERB = { notes: 'Complete the notes.', sum: 'Complete the summary.', table: 'Complete the table.', flow: 'Complete the flow-chart.', sent: 'Complete the sentences.', qa: 'Answer the questions.', diagram: 'Label the diagram.' };
const svg = (p, v = 24, x = '') => `<svg viewBox="0 0 ${v} ${v}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${p}</svg>`;
const I = {
  wifi: svg('<path d="M2 9a15 15 0 0 1 20 0M5.5 12.8a10 10 0 0 1 13 0M9 16.4a5 5 0 0 1 6 0" stroke-width="3"/><circle cx="12" cy="20" r="1.2" fill="currentColor"/>'),
  bell: svg('<path d="M6 10a6 6 0 0 1 12 0c0 6 2.5 7 2.5 8h-17C3.500 17 6 16 6 10zM10 21h4M12 2v2" stroke-width="1.8"/>'),
  menu: svg('<path d="M3 5.500h18M3 12h18M3 18.500h18" stroke-width="3.6" stroke-linecap="butt"/>'),
  note: svg('<path d="M19 13v6.500a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 3 19.500v-13A1.500 1.500 0 0 1 4.500 5H12" stroke-width="1.900"/><path d="M10 11l8.500-8.500 3.500 3.500L13.500 14.500 9 15.500z" fill="currentColor" stroke-width="1"/>'),
  grip: svg('<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>'),
  left: svg('<path d="M21 12H4M11 4l-8 8 8 8" stroke-width="4" stroke-linecap="butt"/>'),
  right: svg('<path d="M3 12h17M13 4l8 8-8 8" stroke-width="4" stroke-linecap="butt"/>'),
  tick: svg('<path d="M4 13l5.500 5.500L21 6.500" stroke-width="5" stroke-linecap="butt"/>'),
  go: svg('<path d="M7 3l9 9-9 9" stroke-width="5" stroke-linecap="butt"/>', 24, 'class="go"'),
  send: svg('<path d="M2 12L22 2l-4 19-7-6zM22 2L9 14v7l3.500-4.500" stroke-width="1.700"/>'),
  half: svg('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
  zoom: svg('<circle cx="10" cy="10" r="7"/><path d="M15.500 15.500L22 22" stroke-width="4"/><path d="M10 7v6M7 10h6"/>'),
  close: svg('<path d="M5 5l14 14M19 5L5 19" stroke-width="2.600"/>'),
  key: svg('<rect x="2" y="6" width="20" height="13" rx="1"/><path d="M5 10h.01M8.500 10h.01M12 10h.01M15.500 10h.01M19 10h.01M5 13h.01M19 13h.01M8 16h8"/>'),
  home: svg('<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>')
};

/* ---------- cài đặt hiển thị ---------- */
const pref = Object.assign({ contrast: 'bw', size: 'r', left: 50 }, store.get('pref', {}));
function applyPref() { document.body.dataset.contrast = pref.contrast; document.body.dataset.size = pref.size; document.documentElement.style.setProperty('--left', pref.left + '%'); store.set('pref', pref); }
applyPref();

/* ---------- dữ liệu ---------- */
window.CDI_TESTS = window.CDI_TESTS || {};
function load(id) {
  return new Promise((ok, no) => {
    if (CDI_TESTS[id]) return ok(CDI_TESTS[id]);
    const s = document.createElement('script'); s.src = 'data/' + encodeURIComponent(id) + '.js';
    s.onload = () => CDI_TESTS[id] ? ok(CDI_TESTS[id]) : no(new Error('trống')); s.onerror = () => no(new Error('không đọc được tệp'));
    document.head.append(s);
  });
}
const normal = s => String(s ?? '').toLowerCase().replace(/[‘’`]/g, "'").replace(/(\d),(?=\d{3})/g, '$1').replace(/[-–—]/g, ' ').replace(/[£$€]/g, '').replace(/[.,;:!?"“”()]+/g, ' ').replace(/\s+/g, ' ').trim();
const BAND = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]];
const band = n => { const b = BAND.find(x => n >= x[0]); return b ? b[1].toFixed(1) : 'dưới 2.5'; };
const mmss = s => `${Math.floor(s / 60)} phút ${String(Math.floor(s % 60)).padStart(2, '0')} giây`;

/* ---------- trạng thái bài làm ---------- */
let T = null, S = null, tick = 0, pick = null, Qmap = {};
const live = m => { $('#live').textContent = m; };
function indexQuestions() {
  Qmap = {};
  T.parts.forEach((p, pi) => p.groups.forEach(g => { for (let q = g.a; q <= g.z; q++) Qmap[q] = { q, g, i: q - g.a, pi }; }));
}
const partsOf = () => S.parts;
const qsOfPart = pi => { const g = T.parts[pi].groups; const o = []; for (let q = g[0].a; q <= g[g.length - 1].z; q++) o.push(q); return o; };
const allQs = () => partsOf().flatMap(qsOfPart);
function multiSlots(g) { // câu chọn nhiều đáp án: xếp lựa chọn đúng vào đúng ô của nó
  const sel = S.ans['m' + g.a] || [], key = g.ans, slots = key.map(k => sel.includes(k) ? k : null), rest = sel.filter(x => !key.includes(x));
  return slots.map(x => x ?? rest.shift() ?? '');
}
const given = q => { const { g, i } = Qmap[q]; return g.type === 'multi' ? multiSlots(g)[i] : (S.ans[q] ?? ''); };
const answered = q => { const { g, i } = Qmap[q]; return g.type === 'multi' ? (S.ans['m' + g.a] || []).length > i : normal(S.ans[q]) !== '' || !!String(S.ans[q] ?? '').trim(); };
function correct(q) {
  const { g, i } = Qmap[q], v = given(q); if (!v) return false;
  if (g.type !== 'gap') return v === g.ans[i];
  const strip = s => normal(s).replace(/^(the|a|an) /, '');
  return g.ans[i].split('/').some(a => normal(a) === normal(v) || strip(a) === strip(v));
}
const save = () => { if (S && !S.done) store.set('t:' + S.id, S); };

/* ---------- trang chủ ---------- */
const F = { q: '', st: '', k: '' };
function home() {
  stopClock(); T = S = null; layer.innerHTML = ''; document.title = 'IELTS Reading trên máy tính';
  const hist = store.get('hist', []);
  app.innerHTML = `<div class="home"><header><span class="mark" aria-label="IELTS">IELTS</span><h1>Academic Reading trên máy tính</h1></header>
  <p class="lead">${CDI_INDEX.length} đề, mỗi đề 3 phần và 40 câu. Bấm <b>Làm bài</b> để thi cả đề, hoặc bấm tên một bài đọc để luyện riêng phần đó. Bài làm tự lưu trên trình duyệt này.</p>
  <div class="tools"><label>Tìm theo mã đề hoặc tên bài đọc<input id="fq" type="search" value="${esc(F.q)}"></label>
  <label>Trạng thái<select id="fs"><option value="">Tất cả</option><option value="new">Chưa làm</option><option value="doing">Đang làm dở</option><option value="done">Đã nộp</option></select></label>
  <label>Có dạng câu hỏi<select id="fk"><option value="">Tất cả các dạng</option>${Object.entries(KIND).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><output id="cnt"></output></div>
  <div id="rows"></div></div>`;
  $('#fs').value = F.st; $('#fk').value = F.k;
  const draw = () => {
    const w = F.q.trim().toLowerCase(), rows = CDI_INDEX.filter(t => {
      const cur = store.get('t:' + t.id), h = hist.some(x => x.id === t.id);
      if (w && !(t.id.toLowerCase().includes(w) || t.parts.some(p => p.t.toLowerCase().includes(w)))) return false;
      if (F.st === 'new' && (cur || h) || F.st === 'doing' && !cur || F.st === 'done' && !h) return false;
      return !F.k || t.parts.some(p => p.k.includes(F.k));
    });
    $('#cnt').textContent = rows.length + ' đề';
    $('#rows').innerHTML = rows.map(t => {
      const cur = store.get('t:' + t.id), h = hist.filter(x => x.id === t.id), last = h[h.length - 1];
      const st = [];
      if (last) st.push(`${last.parts.length === 3 ? `Band <b>${band(last.score)}</b> · ` : `Phần ${last.parts[0] + 1} · `}<b>${last.score}/${last.total}</b><br><button class="lk" data-rv="${esc(last.key)}">Xem lại bài nộp</button>`);
      if (cur) st.push(`Đang làm dở${cur.timed ? `, còn ${Math.ceil(cur.left / 60)} phút` : ''}`);
      return `<div class="row"><b>${esc(t.id)}</b><ol>${t.parts.map((p, i) => `<li><button data-id="${esc(t.id)}" data-p="${i}"><small>Phần ${i + 1}${F.k && p.k.includes(F.k) ? ' · có dạng này' : ''}</small>${esc(p.t)}</button></li>`).join('')}</ol><div class="st">${st.join('<br>') || 'Chưa làm'}</div><button class="btn go ${cur ? 'pri' : ''}" data-id="${esc(t.id)}">${cur ? 'Làm tiếp' : 'Làm bài'}</button></div>`;
    }).join('') || '<p class="none">Không có đề nào khớp. Thử bỏ bớt bộ lọc.</p>';
  };
  draw();
  $('#fq').oninput = e => { F.q = e.target.value; draw(); };
  $('#fs').onchange = e => { F.st = e.target.value; draw(); };
  $('#fk').onchange = e => { F.k = e.target.value; draw(); };
  $('#rows').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rv) { location.hash = '#/result/' + encodeURIComponent(b.dataset.rv); return; }
    startDialog(b.dataset.id, b.dataset.p);
  };
}
function startDialog(id, p) {
  const t = CDI_INDEX.find(x => x.id === id), cur = store.get('t:' + id);
  if (cur && p === undefined) { location.hash = '#/test/' + encodeURIComponent(id); return; }
  const d = document.createElement('dialog');
  d.innerHTML = `<form method="dialog"><h2>Đề ${esc(id)}</h2>${cur ? '<p>Đề này đang có bài làm dở. Bắt đầu bài mới sẽ xoá bài dở đó.</p>' : ''}
  <fieldset><legend>Phạm vi</legend><label class="opt"><input type="radio" name="s" value="all" ${p === undefined ? 'checked' : ''}>Cả đề, 40 câu</label>${t.parts.map((x, i) => `<label class="opt"><input type="radio" name="s" value="${i}" ${+p === i && p !== undefined ? 'checked' : ''}><span>Phần ${i + 1}: ${esc(x.t)}</span></label>`).join('')}</fieldset>
  <fieldset><legend>Thời gian</legend><label class="opt"><input type="radio" name="m" value="1" checked><span id="tm"></span></label><label class="opt"><input type="radio" name="m" value="0">Không giới hạn</label></fieldset>
  <div class="acts" style="margin-bottom:0"><button class="btn pri" value="ok">Bắt đầu</button>${cur ? '<button class="btn" value="go">Làm tiếp bài dở</button>' : ''}<button class="btn" value="">Huỷ</button></div></form>`;
  layer.append(d);
  const lab = () => { $('#tm', d).textContent = d.querySelector('[name=s]:checked').value === 'all' ? '60 phút, hết giờ tự nộp như thi thật' : '20 phút, hết giờ tự nộp'; };
  lab(); d.onchange = lab;
  d.onclose = () => {
    const v = d.returnValue, s = d.querySelector('[name=s]:checked').value, timed = d.querySelector('[name=m]:checked').value === '1'; d.remove();
    if (v === 'ok') {
      const parts = s === 'all' ? [0, 1, 2] : [+s];
      store.set('t:' + id, { id, parts, timed, total: parts.length * 1200, left: parts.length * 1200, used: 0, ans: {}, hl: [], cur: t.parts[parts[0]].n[0], msgs: [] });
    }
    if (v) location.hash = '#/test/' + encodeURIComponent(id);
  };
  d.showModal();
}

/* ---------- phòng thi ---------- */
async function openTest(id) {
  const s = store.get('t:' + id); if (!s) { location.hash = '#/'; return; }
  app.innerHTML = '<p class="none">Đang mở đề…</p>';
  T = await load(id); S = s; S.msgs = S.msgs || []; indexQuestions(); shell(); startClock();
}
async function openReview(key) {
  const h = store.get('hist', []).find(x => x.key === key); if (!h) { location.hash = '#/'; return; }
  T = await load(h.id); stopClock(); S = Object.assign({ hl: [], msgs: [] }, h, { done: true, cur: h.cur || CDI_INDEX.find(t => t.id === h.id).parts[h.parts[0]].n[0] }); indexQuestions();
}
function shell() {
  layer.innerHTML = '';
  document.title = `Đề ${S.id} · IELTS Reading`;
  app.innerHTML = `<div class="exam ${S.done ? 'done' : ''}">
  <header class="top"><a class="mark" href="#/" aria-label="IELTS, về trang chủ">IELTS</a><div class="who"><b>Test taker ID</b><span id="clock"></span></div>
  <div class="icons">${S.done ? `<a class="btn" style="padding:7px 14px;font-size:15px" href="#/result/${encodeURIComponent(S.key)}">Kết quả</a>` : ''}<span class="ic" title="Connected">${I.wifi}</span><button class="ic" id="bBell" aria-label="Notifications" title="Notifications">${I.bell}</button><button class="ic" id="bMenu" aria-label="Options" title="Options">${I.menu}</button><button class="ic" id="bNote" aria-label="Notes" title="Notes">${I.note}</button></div></header>
  <div class="partbox" id="pbox"></div>
  <main class="split"><section class="pane pl" id="L" tabindex="0" aria-label="Reading passage"></section><section class="pane pr" id="R" tabindex="0" aria-label="Questions"></section>
  <button class="grip" id="grip" role="separator" aria-orientation="vertical" aria-label="Resize panes" aria-valuemin="25" aria-valuemax="75">${I.grip}</button>
  <div class="nav"><button class="p" id="prev" aria-label="Previous question">${I.left}</button><button id="next" aria-label="Next question">${I.right}</button></div></main>
  <nav class="bottom" id="bot" aria-label="Questions"></nav></div>`;
  $('#bBell').onclick = () => side('msgs'); $('#bMenu').onclick = options; $('#bNote').onclick = () => side('notes');
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  grip(); clock(); renderPart(true);
}
const curPart = () => Qmap[S.cur].pi;
let shown = -1;
function renderPart(fresh) {
  const pi = curPart(), p = T.parts[pi], qs = qsOfPart(pi), L = $('#L'), R = $('#R'), keep = fresh ? [0, 0] : [L.scrollTop, R.scrollTop];
  shown = pi;
  $('#pbox').innerHTML = `<b>Part ${pi + 1}</b>Read the text and answer questions ${qs[0]}–${qs[qs.length - 1]}.`;
  L.innerHTML = passage(p); R.innerHTML = groups(p);
  L.scrollTop = keep[0]; R.scrollTop = keep[1];
  paintHighlights(); bottom(); markCur();
}
function passage(p) {
  const head = p.groups.find(g => g.type === 'head'), qtext = JSON.stringify(p.groups.map(g => [g.items, g.stem, g.body, g.options]));
  const drag = p.groups.some(g => ['head', 'match', 'ends', 'bank'].includes(g.type));
  const showLab = p.lab && (!head || p.groups.some(g => g.type === 'para') || /\b(paragraph|section)s? [A-K]\b/i.test(qtext));
  let last = '';
  const paras = p.paras.map(([l, x]) => {
    let pre = '';
    if (l && l !== last) { last = l; if (head && head.pars.includes(l)) pre = gapBox(head.a + head.pars.indexOf(l), head, 'wide'); }
    const fn = /^\s*['*‘’]*\*|^radiocarbon dating/.test(x), h = x.length < 60 && !/[.!?:,;'"”’]$/.test(x) && !fn;
    return `${pre}<p class="${h ? 'h' : ''}${fn ? 'fn' : ''}">${l && showLab ? `<span class="lab">${l}</span>` : ''}${esc(x)}</p>`;
  }).join('');
  return `${drag && !S.done ? `<button class="help" data-help>${I.key}Help</button>` : ''}<h2>${esc(p.title)}</h2>${p.sub ? `<p class="sub">${esc(p.sub)}</p>` : ''}${paras}`;
}
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\b(TWO|THREE|FOUR|NOT|EXCEPT)\b/g, '<b>$1</b>');
const chip = (g, k) => { const t = g.type === 'head' ? g.options[ROM.indexOf(k)] : g.options[k.charCodeAt(0) - 65]; return `<button type="button" class="chip" data-g="${g.a}" data-k="${k}">${esc(t)}</button>`; };
function gapBox(q, g, cls = '') {
  const v = S.ans[q], r = S.done ? (correct(q) ? ' good' : ' wrong') : '';
  return `<span class="gap ${cls}${v ? ' full' : ''}${r}" data-q="${q}" ${S.done ? '' : 'tabindex="0" role="button"'} aria-label="Question ${q}${v ? '' : ', empty gap'}">${v ? chip(g, v) : ['match', 'ends'].includes(g.type) ? '' : `<span class="num" data-n="${q}">${q}</span>`}</span>`;
}
function fill(q, g) {
  if (g.type === 'bank') return gapBox(q, g);
  const r = S.done ? (correct(q) ? ' good' : ' wrong') : '';
  return `<input class="fill${r}" data-q="${q}" value="${esc(S.ans[q] || '')}" placeholder="${q}" aria-label="Question ${q}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${S.done ? 'readonly' : ''}>`;
}
const gaps = (s, g) => rich(s).replace(/\{(\d+)\}/g, (_, n) => fill(+n, g));
function body(g) {
  const out = []; let ul = [], tb = [], flow = g.verb === 'flow';
  const flush = () => {
    if (ul.length) { out.push(`<ul>${ul.map(x => `<li>${gaps(x, g)}</li>`).join('')}</ul>`); ul = []; }
    if (tb.length) {
      const w = Math.max(...tb.map(r => r.length));
      const cell = c => { const b = c.split(/\s*•\s+/); return b.length > 1 ? (b[0] ? gaps(b[0], g) : '') + `<ul>${b.slice(1).map(x => `<li>${gaps(x, g)}</li>`).join('')}</ul>` : gaps(c, g); };
      out.push(`<div class="tw"><table>${tb.map((r, i) => `<tr>${Array.from({ length: w }, (_, j) => i ? `<td>${cell((r[j] || '').trim())}</td>` : `<th>${cell((r[j] || '').trim())}</th>`).join('')}</tr>`).join('')}</table></div>`); tb = [];
    }
  };
  let steps = 0;
  g.body.forEach(l => {
    if (g.verb === 'table' && l.includes('|')) { if (ul.length) flush(); tb.push((l[0] === '|' ? l.slice(1) : l).split('|')); return; }
    if (l.startsWith('- ')) { if (tb.length) flush(); ul.push(l.slice(2)); return; }
    flush();
    if (/^#+ /.test(l)) { out.push(`<h4>${gaps(l.replace(/^#+ /, ''), g)}</h4>`); steps = 0; }
    else if (flow) { out.push((steps++ ? '<div class="arr" aria-hidden="true">↓</div>' : '') + `<div class="step">${gaps(l, g)}</div>`); }
    else out.push(`<p>${gaps(l, g)}</p>`);
  });
  flush();
  return `<div class="body ${flow ? 'flow' : ''}">${g.img ? `<img class="dia" src="${g.img}" width="${g.iw}" height="${g.ih}" alt="Diagram for questions ${g.a}–${g.z}">` : ''}${out.join('')}</div>`;
}
function groups(p) {
  let out = '', i = 0; const G = p.groups;
  while (i < G.length) {
    const g = G[i]; let j = i;
    if (g.type === 'multi') while (G[j + 1] && G[j + 1].type === 'multi' && G[j + 1].z - G[j + 1].a === g.z - g.a) j++;
    const z = G[j].z, title = g.a === z ? `Question ${g.a}` : `Questions ${g.a}–${z}`;
    out += `<section class="qg t-${g.type}"><h3>${title}</h3><div class="ins">${instruct(g, p)}</div>${G.slice(i, j + 1).map(group).join('')}</section>`;
    i = j + 1;
  }
  return out;
}
function instruct(g, p) {
  const span = g.pars ? g.pars.length : 0, more = g.nb ? ' You may use any answer more than once.' : '', n = g.z - g.a + 1;
  const mv = ` Choose the correct answer and move it into the gap.${more}`;
  switch (g.type) {
    case 'tfng': return 'Choose <b>TRUE</b> if the statement agrees with the information given in the text, choose <b>FALSE</b> if the statement contradicts the information, or choose <b>NOT GIVEN</b> if there is no information on this.';
    case 'ynng': return 'Choose <b>YES</b> if the statement agrees with the claims of the writer, choose <b>NO</b> if the statement contradicts the claims of the writer, or choose <b>NOT GIVEN</b> if it is impossible to say what the writer thinks about this.';
    case 'gap': return `${VERB[g.verb] || 'Complete the sentences.'} Write <b>${LIM[g.lim] || LIM[3]}</b> from the text for each answer.`;
    case 'bank': return `Complete the summary using the list of words and phrases below.${mv}`;
    case 'head': { const all = span === (p.lab ? p.lab.charCodeAt(0) - 64 : span); return `${all ? `The text has ${NUMW[span]} sections.` : 'Some sections of the text need a heading.'} Choose the correct heading for each ${all ? 'section' : 'gap'} and move it into the gap.`; }
    case 'para': return `The text has ${NUMW[g.letters.length]} ${g.unit}s, <b>A–${g.letters.slice(-1)}</b>. Which ${g.unit} contains the following information?${g.nb ? ' You may choose any letter more than once.' : ''}`;
    case 'match': case 'ends': return `${esc(g.ins || 'Match each statement with the correct answer.')}${mv}`;
    case 'mcq': return 'Choose the correct answer.';
    case 'multi': return `Choose <b>${NUMW[n].toUpperCase()}</b> correct answers.`;
  }
  return '';
}
const numB = (q, r) => `<span class="num ${r ? 'r' : ''}" data-n="${q}">${r || q}</span>`;
function group(g) {
  const D = S.done ? 'disabled' : '', qs = Array.from({ length: g.z - g.a + 1 }, (_, i) => g.a + i);
  const radio = (q, v, label, b) => { const on = S.ans[q] === v, k = Qmap[q].g.ans[q - g.a] === v; return `<label class="opt ${S.done ? (k ? 'key' : on ? 'mis' : '') : ''}"><input type="radio" name="q${q}" data-q="${q}" value="${v}" ${on ? 'checked' : ''} ${D}>${b ? '' : ''}<span>${rich(label)}</span></label>`; };
  const bank = (ot, wrap) => { const used = new Set(g.nb ? [] : qs.map(q => S.ans[q])); return `<h4>${esc(ot)}</h4><div class="chips ${wrap ? 'wrap' : ''}" data-g="${g.a}">${g.options.map((_, i) => g.type === 'head' ? ROM[i] : String.fromCharCode(65 + i)).filter(k => S.done || !used.has(k)).map(k => chip(g, k)).join('')}</div>`; };
  switch (g.type) {
    case 'tfng': case 'ynng': {
      const O = g.type === 'tfng' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN'];
      return qs.map((q, i) => `<div class="q" data-w="${q}" role="radiogroup" aria-label="Question ${q}"><div class="stem">${numB(q)}<span>${esc(g.items[i])}</span></div>${O.map(o => radio(q, o, o)).join('')}${verdict(q)}</div>`).join('');
    }
    case 'mcq': return qs.map((q, i) => `<div class="q" data-w="${q}" role="radiogroup" aria-label="Question ${q}"><div class="stem">${numB(q)}<span>${rich(g.items[i][0])}</span></div>${g.items[i][1].map((o, k) => radio(q, 'ABCD'[k], o, 1)).join('')}${verdict(q)}</div>`).join('');
    case 'multi': {
      const sel = S.ans['m' + g.a] || [];
      return `<div class="q" data-w="${g.a}"><div class="stem">${numB(g.a, g.a + '–' + g.z)}<span>${rich(g.stem)}</span></div>${g.options.map((o, k) => { const v = String.fromCharCode(65 + k), on = sel.includes(v), key = g.ans.includes(v); return `<label class="opt ${S.done ? (key ? 'key' : on ? 'mis' : '') : ''}"><input type="checkbox" data-m="${g.a}" value="${v}" ${on ? 'checked' : ''} ${D}><span>${esc(o)}</span></label>`; }).join('')}${verdictMulti(g)}</div>`;
    }
    case 'para': return `<table class="grid"><thead><tr><th></th>${[...g.letters].map(l => `<th scope="col">${l}</th>`).join('')}</tr></thead>${qs.map((q, i) => `<tr data-w="${q}"><td><div class="stem">${numB(q)}<span>${esc(g.items[i])}</span></div></td>${[...g.letters].map(l => { const on = S.ans[q] === l, k = g.ans[i] === l; return `<td class="c ${S.done ? (k ? 'opt key' : on ? 'opt mis' : '') : ''}" ${S.done ? 'style="display:table-cell"' : ''}><input type="radio" name="q${q}" data-q="${q}" value="${l}" aria-label="Question ${q}, ${l}" ${on ? 'checked' : ''} ${D}></td>`; }).join('')}</tr>`).join('')}</table>${reviews(qs)}`;
    case 'head': return bank('List of Headings') + reviews(qs);
    case 'match': case 'ends': return `${qs.map((q, i) => `<div class="mrow" data-w="${q}">${numB(q)}<span class="txt">${esc(g.items[i])}</span>${gapBox(q, g)}</div>${verdict(q)}`).join('')}${bank(g.otitle || 'Options')}`;
    case 'bank': return body(g) + bank(g.otitle || 'List of words', g.options.every(o => o.length < 34)) + reviews(qs);
    case 'gap': return body(g) + reviews(qs);
  }
  return '';
}

/* ---------- chấm và giải thích ---------- */
function keyText(q) {
  const { g, i } = Qmap[q], a = g.ans[i];
  if (g.type === 'gap') return a.split('/').join(' / ');
  if (g.type === 'head') return g.options[ROM.indexOf(a)];
  if (['match', 'ends', 'bank', 'multi'].includes(g.type)) return g.options[a.charCodeAt(0) - 65];
  if (g.type === 'mcq') return g.items[i][1]['ABCD'.indexOf(a)];
  if (g.type === 'para') return 'Đoạn ' + a;
  return a;
}
function mineText(q) {
  const { g, i } = Qmap[q], v = given(q); if (!v) return 'bỏ trống';
  if (g.type === 'gap') return v;
  if (g.type === 'head') return g.options[ROM.indexOf(v)];
  if (['match', 'ends', 'bank', 'multi'].includes(g.type)) return g.options[v.charCodeAt(0) - 65];
  if (g.type === 'mcq') return g.items[i][1]['ABCD'.indexOf(v)];
  return g.type === 'para' ? 'Đoạn ' + v : v;
}
const extra = q => { const n = T.notes.filter(x => +x[0] === q), e = T.ex[q]; return (e ? `<div class="ex">${esc(e)}</div>` : '') + n.map(x => `<div class="nk"><b>Lưu ý về đáp án:</b> ${esc(x[1])}</div>`).join(''); };
function verdict(q) {
  if (!S.done) return ''; const ok = correct(q);
  return `<div class="rv ${ok ? 'good' : 'bad'}" data-r="${q}"><p><b class="v">Câu ${q}: ${ok ? 'Đúng' : given(q) ? 'Sai' : 'Bỏ trống'}</b></p>${ok ? '' : given(q) ? `<p>Bạn trả lời: ${esc(mineText(q))}</p>` : ''}<p>Đáp án: <b>${esc(keyText(q))}</b></p>${extra(q)}</div>`;
}
const reviews = qs => S.done ? `<div class="rvs">${qs.map(verdict).join('')}</div>` : '';
function verdictMulti(g) {
  if (!S.done) return ''; const qs = Array.from({ length: g.z - g.a + 1 }, (_, i) => g.a + i), n = qs.filter(correct).length;
  const ex = [...new Set(qs.map(extra))].join('');
  return `<div class="rv ${n === qs.length ? 'good' : 'bad'}" data-r="${g.a}"><p><b class="v">Câu ${g.a}–${g.z}: đúng ${n}/${qs.length}</b></p><p>Đáp án: <b>${qs.map(q => esc(keyText(q))).join('; ')}</b></p>${ex}</div>`;
}

/* ---------- điều hướng ---------- */
function bottom() {
  const pi = curPart();
  $('#bot').innerHTML = partsOf().map(k => {
    const qs = qsOfPart(k), n = qs.filter(answered).length;
    if (k !== pi) return `<button class="bp sm" data-part="${k}">Part ${k + 1}<span>${n} of ${qs.length}</span></button>`;
    return `<div class="bp on"><b class="${n === qs.length ? 'ans' : ''}">Part ${k + 1}</b>${qs.map(q => `<button class="bn ${S.done ? (correct(q) ? 'good' : 'wrong') : answered(q) ? 'ans' : ''} ${same(q) ? 'cur' : ''}" data-go="${q}" aria-label="Question ${q}${answered(q) ? ', answered' : ''}"><span>${q}</span></button>`).join('')}</div>`;
  }).join('') + (S.done ? `<button class="fin" id="fin" aria-label="Kết quả" title="Kết quả">${I.tick}</button>` : `<button class="fin" id="fin" aria-label="Go to submission page" title="Go to submission page">${I.tick}</button>`);
}
const same = q => q === S.cur || (Qmap[q].g === Qmap[S.cur].g && Qmap[q].g.type === 'multi');
function markCur() {
  $$('.num.cur,.exam .cur').forEach(e => e.classList.remove('cur'));
  const g = Qmap[S.cur].g, q = g.type === 'multi' ? g.a : S.cur;
  $$(`.num[data-n="${q}"]`).forEach(e => e.classList.add('cur'));
  $$('.bn').forEach(b => b.classList.toggle('cur', same(+b.dataset.go)));
  const a = allQs(); $('#prev').disabled = S.cur === a[0]; $('#next').disabled = S.cur === a[a.length - 1];
}
function setCur(q) { if (S.cur !== q) { S.cur = q; markCur(); save(); } }
function goto(q) {
  S.cur = q; if (curPart() !== shown) renderPart(true); else { markCur(); } save();
  const g = Qmap[q].g, w = g.type === 'multi' ? g.a : q;
  if (g.type === 'head') { reveal($('#L'), $(`#L .gap[data-q="${q}"]`)); reveal($('#R'), S.done ? $(`[data-r="${q}"]`) : $(`#R .chips[data-g="${g.a}"]`)?.closest('.qg')); $(`#L .gap[data-q="${q}"]`)?.focus({ preventScroll: true }); return; }
  const el = $(`#R input.fill[data-q="${q}"]`) || $(`#R [data-w="${w}"]`) || $(`#R .gap[data-q="${q}"]`);
  reveal($('#R'), g.img && q === g.a ? el?.closest('.body').querySelector('.dia') : S.done && !el?.matches('[data-w]') ? $(`[data-r="${w}"]`) : el);
  const f = el && (el.matches('input.fill,.gap') ? el : el.querySelector('input:checked,input,.gap')); f && f.focus({ preventScroll: true });
}
function reveal(pane, el) {
  if (!el) return; const a = pane.getBoundingClientRect(), b = el.getBoundingClientRect();
  if (b.top < a.top + 6 || b.bottom > a.bottom - 90) pane.scrollTop += b.top - a.top - Math.min(70, a.height * .15);
}
function step(d) {
  const a = allQs(); let i = a.indexOf(S.cur) + d; const g = Qmap[S.cur].g;
  if (g.type === 'multi') i = a.indexOf(d > 0 ? g.z : g.a) + d;
  i = Math.max(0, Math.min(a.length - 1, i)); let q = a[i]; if (Qmap[q].g.type === 'multi') q = Qmap[q].g.a;
  if (Qmap[q].g !== g || g.type !== 'multi') goto(q);
}

/* ---------- trả lời ---------- */
function put(q, k, from) {
  const g = Qmap[q].g; const old = S.ans[q];
  if (from && from !== q) { if (old) S.ans[from] = old; else delete S.ans[from]; }
  S.ans[q] = k; if (!g.nb && !from) for (let x = g.a; x <= g.z; x++) if (x !== q && S.ans[x] === k) delete S.ans[x];
  S.cur = q; pick = null; save(); renderPart(); live(`Question ${q} answered`);
}
function unput(q) { delete S.ans[q]; pick = null; save(); renderPart(); }
function setPick(c) { pick = c ? { g: +c.dataset.g, k: c.dataset.k, from: +c.closest('.gap')?.dataset.q || 0 } : null; $$('.chip.on').forEach(x => x.classList.remove('on')); c && c.classList.add('on'); $('.exam')?.classList.toggle('sel-on', !!pick); }

let drag = null;
document.addEventListener('pointerdown', e => {
  const c = e.target.closest?.('.chip'); if (!c || !S || S.done || e.button) return;
  drag = { c, x: e.clientX, y: e.clientY, g: +c.dataset.g, k: c.dataset.k, from: +c.closest('.gap')?.dataset.q || 0, id: e.pointerId };
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.el) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    drag.el = drag.c.cloneNode(true); drag.el.className = 'chip ghost'; document.body.append(drag.el); drag.c.classList.add('lift'); setPick(null); getSelection().removeAllRanges();
  }
  drag.el.style.left = e.clientX - 20 + 'px'; drag.el.style.top = e.clientY - 16 + 'px';
  $$('.gap.over').forEach(x => x.classList.remove('over')); target(e)?.classList.add('over');
  for (const p of $$('.pane')) { const r = p.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right) { if (e.clientY < r.top + 45) p.scrollTop -= 14; else if (e.clientY > r.bottom - 45) p.scrollTop += 14; } }
});
const target = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gap'); return t && Qmap[t.dataset.q].g.a === drag.g ? t : null; };
document.addEventListener('pointerup', e => {
  if (!drag) return; const d = drag; if (!d.el) { drag = null; return; }
  const t = target(e), back = document.elementFromPoint(e.clientX, e.clientY)?.closest('.chips'); drag = null; d.el.remove(); d.c.classList.remove('lift'); $$('.gap.over').forEach(x => x.classList.remove('over'));
  d.c.dataset.moved = 1; setTimeout(() => delete d.c.dataset.moved, 0);
  if (t) put(+t.dataset.q, d.k, d.from); else if (d.from && back) unput(d.from); else if (d.from) unput(d.from);
});
document.addEventListener('pointercancel', () => { if (drag?.el) { drag.el.remove(); drag.c.classList.remove('lift'); } drag = null; });

app.addEventListener('click', e => {
  if (!S || !$('.exam')) return;
  const el = e.target, c = el.closest('.chip'), gp = el.closest('.gap');
  if (el.closest('[data-help]')) return helpBox();
  if (el.closest('#fin')) return S.done ? (location.hash = '#/result/' + encodeURIComponent(S.key)) : submission();
  const bn = el.closest('[data-go]'); if (bn) return goto(+bn.dataset.go);
  const bp = el.closest('[data-part]'); if (bp) return goto(qsOfPart(+bp.dataset.part)[0]);
  if (S.done) { const w = el.closest('[data-w],[data-r]'); if (w) setCur(+(w.dataset.w || w.dataset.r)); return; }
  if (c?.dataset.moved) return;
  if (gp) {
    const q = +gp.dataset.q;
    if (pick && pick.g === Qmap[q].g.a && !(pick.from === q)) return put(q, pick.k, pick.from);
    setCur(q); if (c) setPick(pick && pick.from === q ? null : c); return;
  }
  if (c) { setPick(pick && pick.k === c.dataset.k && pick.g === +c.dataset.g && !pick.from ? null : c); return; }
  const td = el.closest('td.c'); if (td && el === td) { td.firstElementChild.click(); return; }
  const w = el.closest('[data-w]'); if (w) setCur(+w.dataset.w);
});
app.addEventListener('keydown', e => {
  if (!S || S.done) return; const gp = e.target.closest?.('.gap');
  if (gp && e.target === gp && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); gp.querySelector('.chip') && !pick ? setPick(gp.querySelector('.chip')) : gp.click(); }
  if (gp && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); unput(+gp.dataset.q); }
  if (e.key === 'Escape' && pick) setPick(null);
});
app.addEventListener('focusin', e => { if (!S) return; const q = e.target.dataset?.q || e.target.dataset?.m; if (q && Qmap[q] && !(Qmap[q].g.type === 'multi' && Qmap[S.cur].g === Qmap[q].g)) setCur(+q); });
app.addEventListener('input', e => {
  if (!S || S.done) return; const t = e.target;
  if (t.matches('.fill')) { if (t.value.trim()) S.ans[t.dataset.q] = t.value; else delete S.ans[t.dataset.q]; }
  else if (t.type === 'radio' && t.dataset.q) S.ans[t.dataset.q] = t.value;
  else if (t.dataset.m) {
    const g = Qmap[t.dataset.m].g, k = 'm' + g.a, max = g.z - g.a + 1; let a = S.ans[k] || [];
    if (t.checked) { if (a.length >= max) { t.checked = false; toast(`You can only choose ${NUMW[max]} answers. Untick one first.`); return; } a = [...a, t.value]; } else a = a.filter(x => x !== t.value);
    S.ans[k] = a;
  } else return;
  save(); bottom();
});

/* ---------- thanh chia đôi màn hình ---------- */
function grip() {
  const g = $('#grip'), sp = $('.split'); const set = v => { pref.left = Math.max(25, Math.min(75, v)); applyPref(); g.setAttribute('aria-valuenow', Math.round(pref.left)); }; set(pref.left);
  g.onpointerdown = e => { e.preventDefault(); g.focus(); g.setPointerCapture(e.pointerId); g.onpointermove = m => { const r = sp.getBoundingClientRect(); set((m.clientX - r.left) / r.width * 100); }; };
  g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; };
  g.onkeydown = e => { if (e.key === 'ArrowLeft') set(pref.left - 3); if (e.key === 'ArrowRight') set(pref.left + 3); };
}

/* ---------- đồng hồ ---------- */
let stamp = 0;
function startClock() {
  stopClock(); stamp = Date.now();
  tick = setInterval(() => {
    const n = Date.now(), d = Math.min((n - stamp) / 1000, 5 * 3600); stamp = n; if (!S || S.done) return stopClock();
    const was = S.left; S.used += d;
    if (S.timed) {
      S.left -= d;
      for (const m of [10, 5]) if (was > m * 60 && S.left <= m * 60) { S.msgs.push(`You have ${m} minutes left.`); $('#bBell') && ($('#bBell').innerHTML = I.bell + '<i></i>'); toast(`You have ${m} minutes left.`); }
      if (S.left <= 0) { S.left = 0; clock(); return submit(true); }
    }
    clock(); if (Math.floor(S.used) % 3 === 0) save();
  }, 1000);
}
function stopClock() { clearInterval(tick); tick = 0; }
function clock() {
  const c = $('#clock'); if (!c) return;
  c.textContent = S.done ? `Đề ${S.id} · xem lại bài` : !S.timed ? 'No time limit' : S.left > 60 ? `${Math.ceil(S.left / 60)} minutes remaining` : `${Math.ceil(S.left)} seconds remaining`;
}
addEventListener('pagehide', save);

/* ---------- lớp phủ: tuỳ chọn, nộp bài, thông báo ---------- */
function full(html, onclose) {
  layer.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><button class="ic x" aria-label="Close">${I.close}</button><div>${html}</div></div>`;
  const f = $('.sheet', layer), close = () => { layer.innerHTML = ''; onclose && onclose(); };
  $('.x', f).onclick = close; f.onkeydown = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { const a = $$('button', f), i = a.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); a[a.length - 1].focus(); } else if (!e.shiftKey && i === a.length - 1) { e.preventDefault(); a[0].focus(); } }
  };
  ($('.list button,.acts button', f) || $('.x', f)).focus(); return f;
}
function options() {
  const back = () => $('#bMenu')?.focus();
  const f = full(`<h1>Options</h1><div class="list red"><button data-a="sub">${I.send}<span>${S.done ? 'Về trang kết quả' : 'Go to submission page'}</span>${I.go}</button></div><div class="list"><button data-a="con">${I.half}<span>Contrast</span>${I.go}</button><button data-a="size">${I.zoom}<span>Text size</span>${I.go}</button></div><div class="list"><button data-a="home">${I.home}<span>Về danh sách đề${S.done ? '' : ' (bài làm được lưu lại)'}</span>${I.go}</button></div>`, back);
  f.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'sub') { layer.innerHTML = ''; S.done ? location.hash = '#/result/' + encodeURIComponent(S.key) : submission(); } if (a === 'con') choose('Contrast', 'contrast', [['bw', 'Black on white', '#fff', '#222'], ['wb', 'White on black', '#000', '#fff'], ['yb', 'Yellow on black', '#000', '#fbe25a']]); if (a === 'size') choose('Text size', 'size', [['r', 'Regular'], ['l', 'Large'], ['xl', 'Extra large']]); if (a === 'home') { save(); location.hash = '#/'; } };
}
function choose(title, key, opts) {
  const f = full(`<h1>${title}</h1><div class="list" role="radiogroup">${opts.map(o => `<button role="radio" aria-checked="${pref[key] === o[0]}" data-v="${o[0]}"><span class="tick">${pref[key] === o[0] ? I.tick : ''}</span><span style="margin-left:0">${o[1]}</span>${o[2] ? `<span class="thumb" style="--b:${o[2]};--c:${o[3]}"><i></i><i></i><i></i><i></i></span>` : ''}</button>`).join('')}</div><div class="acts"><button class="btn" data-back>Back</button></div>`);
  f.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { pref[key] = b.dataset.v; applyPref(); choose(title, key, opts); $(`[data-v="${b.dataset.v}"]`).focus(); } if (e.target.closest('[data-back]')) options(); };
}
function submission() {
  save(); const left = allQs().filter(q => !answered(q));
  const f = full(`<h1>Submission</h1><p>${left.length ? `You have not answered <b>${left.length}</b> of ${allQs().length} questions.` : `You have answered all ${allQs().length} questions.`} After you submit, you cannot change your answers.</p>
  <table class="tab"><tr><th>Part</th><th>Answered</th><th>Not answered</th></tr>${partsOf().map(p => { const q = qsOfPart(p), n = q.filter(answered).length; return `<tr><td>Part ${p + 1}</td><td>${n} of ${q.length}</td><td>${q.length - n}</td></tr>`; }).join('')}</table>
  <div class="acts"><button class="btn" data-no>Return to test</button><button class="btn pri" data-yes>Submit</button></div>`, () => $('#fin')?.focus());
  f.onclick = e => { if (e.target.closest('[data-no]')) $('.x', f).click(); if (e.target.closest('[data-yes]')) submit(); };
}
function submit(auto) {
  stopClock(); const qs = allQs(), score = qs.filter(correct).length, key = S.id + '-' + Date.now();
  const h = { key, id: S.id, date: Date.now(), parts: S.parts, timed: S.timed, used: Math.round(S.used), ans: S.ans, hl: S.hl, score, total: qs.length, auto: !!auto };
  const H = store.get('hist', []); H.push(h); store.set('hist', H.slice(-200)); store.del('t:' + S.id); S = null; layer.innerHTML = '';
  location.hash = '#/result/' + encodeURIComponent(key);
}
function result() {
  layer.innerHTML = ''; document.title = `Kết quả đề ${S.id}`; const qs = allQs(), score = qs.filter(correct).length, by = {};
  qs.forEach(q => { const k = Qmap[q].g.type; (by[k] = by[k] || [0, 0])[1]++; if (correct(q)) by[k][0]++; });
  app.innerHTML = `<div class="home res"><header><a class="mark" href="#/" aria-label="IELTS, về trang chủ">IELTS</a><h1>Kết quả đề ${esc(S.id)}${S.parts.length < 3 ? `, phần ${S.parts[0] + 1}` : ''}</h1></header>
  ${S.auto ? '<p>Hết giờ nên bài đã được nộp tự động.</p>' : ''}
  <div class="sum"><div><span class="big">${score}/${qs.length}</span><small>câu đúng</small></div>${S.parts.length === 3 ? `<div><span class="big">${band(score)}</span><small>band ước tính, Academic Reading</small></div>` : ''}<div><span class="big" style="font-size:30px;line-height:56px">${mmss(S.used)}</span><small>thời gian làm bài</small></div></div>
  <div class="acts"><button class="btn pri" id="rv">Xem đáp án và giải thích</button><button class="btn" id="again">Làm lại</button><a class="btn" href="#/">Về danh sách đề</a></div>
  <h2>Theo phần</h2><table class="tab"><tr><th>Bài đọc</th><th>Đúng</th><th>Bỏ trống</th></tr>${partsOf().map(p => { const q = qsOfPart(p); return `<tr><td>Phần ${p + 1}: ${esc(T.parts[p].title)}</td><td>${q.filter(correct).length}/${q.length}</td><td>${q.filter(x => !answered(x)).length}</td></tr>`; }).join('')}</table>
  <h2>Theo dạng câu hỏi</h2><table class="tab"><tr><th>Dạng</th><th>Đúng</th></tr>${Object.entries(by).map(([k, v]) => `<tr><td>${KIND[k]}</td><td>${v[0]}/${v[1]}</td></tr>`).join('')}</table></div>`;
  $('#rv').onclick = () => { location.hash = '#/review/' + encodeURIComponent(S.key); };
  $('#again').onclick = () => startDialog(S.id, S.parts.length < 3 ? S.parts[0] : undefined);
  scrollTo(0, 0);
}
let toastT = 0;
function toast(m) { $('.toast')?.remove(); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 4500); }
function helpBox() {
  full(`<h1>Help</h1><p><b>Mouse or touch:</b> drag an answer into a gap. To take it out, drag it away from the gap. You can also click an answer, then click the gap.</p><p><b>Keyboard:</b> press Tab to reach an answer and Enter to pick it up. Tab to the gap and press Enter to put it there. Press Delete on a gap to empty it.</p><div class="acts"><button class="btn" data-ok>Back to test</button></div>`).onclick = e => { if (e.target.closest('[data-ok]')) layer.innerHTML = ''; };
}

/* ---------- tô sáng và ghi chú ---------- */
const boxes = () => ({ ['L' + shown]: $('#L'), ['R' + shown]: $('#R') });
function textNodes(root) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.gap,.chips,.rv,.help') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }), o = []; while (w.nextNode()) o.push(w.currentNode); return o; }
function offsets(root, r) {
  let n = 0, s = -1, e = -1;
  for (const t of textNodes(root)) {
    if (r.intersectsNode(t)) {
      const a = t === r.startContainer ? r.startOffset : 0, b = t === r.endContainer ? r.endOffset : t.length;
      if (b > a) { if (s < 0) s = n + a; e = n + b; }
    }
    n += t.length;
  }
  return s >= 0 && e > s ? [s, e] : null;
}
function paintHighlights() {
  for (const [k, root] of Object.entries(boxes())) for (const h of S.hl.filter(x => x.c === k)) {
    let n = 0;
    for (const t of textNodes(root)) {
      const a = Math.max(h.s - n, 0), b = Math.min(h.e - n, t.length), len = t.length;
      if (b > a) { let m = t; if (b < t.length) t.splitText(b); if (a) m = t.splitText(a); if (m.data.trim()) { const el = document.createElement('mark'); el.dataset.h = h.id; if (h.note != null) el.className = 'note'; m.replaceWith(el); el.append(m); } }
      n += len;
    }
  }
}
function pop(x, y, items) {
  $('.pop')?.remove(); const p = document.createElement('div'); p.className = 'pop'; p.innerHTML = items.map((i, k) => `<button data-i="${k}">${i[0]}</button>`).join(''); layer.append(p);
  p.style.left = Math.max(6, Math.min(innerWidth - p.offsetWidth - 6, x - p.offsetWidth / 2)) + 'px'; p.style.top = Math.max(6, y - p.offsetHeight - 8) + 'px';
  p.onpointerdown = e => e.preventDefault(); p.onclick = e => { const i = e.target.dataset.i; if (i != null) { p.remove(); items[i][1](); } };
}
function addHl(c, s, e, note) {
  const hit = S.hl.filter(h => h.c === c && h.s < e && h.e > s); hit.forEach(h => { s = Math.min(s, h.s); e = Math.max(e, h.e); if (h.note != null) note = h.note || note; });
  S.hl = S.hl.filter(h => !hit.includes(h)); const root = boxes()[c], id = Date.now().toString(36);
  S.hl.push({ id, c, s, e, note, t: textNodes(root).map(t => t.data).join('').slice(s, e) }); getSelection().removeAllRanges(); save(); renderPart(); return id;
}
document.addEventListener('pointerup', e => {
  if (!S || S.done || drag || !$('.exam') || e.target.closest?.('.pop,.side,.sheet')) return;
  setTimeout(() => {
    const sel = getSelection(); $('.pop')?.remove();
    if (!sel.rangeCount || sel.isCollapsed || document.activeElement?.matches('input.fill')) {
      const m = e.target.closest?.('mark'); if (m && S) { const h = S.hl.find(x => x.id === m.dataset.h), r = m.getBoundingClientRect(); if (h) pop(r.left + r.width / 2, r.top, [[h.note != null ? 'Open note' : 'Note', () => { h.note ??= ''; save(); renderPart(); side('notes', h.id); }], ['Clear', () => { S.hl = S.hl.filter(x => x !== h); save(); renderPart(); if ($('.side')) side('notes'); }]]); } return;
    }
    const r = sel.getRangeAt(0); for (const [c, root] of Object.entries(boxes())) {
      if (!root || !root.contains(r.startContainer)) continue; const o = offsets(root, r); if (!o) return; const b = r.getBoundingClientRect();
      pop(b.left + b.width / 2, Math.max(b.top, 60), [['Highlight', () => addHl(c, ...o)], ['Note', () => side('notes', addHl(c, ...o, ''))]]);
    }
  }, 0);
});
function side(kind, focus) {
  if ($('.side') && !focus && $('.side').dataset.k === kind && !$('.side').dataset.re) { layer.innerHTML = ''; return; }
  const N = S.hl.filter(h => h.note != null);
  layer.innerHTML = `<aside class="side" data-k="${kind}"><h2>${kind === 'notes' ? 'Notes' : 'Notifications'}<button class="ic" aria-label="Close">${I.close}</button></h2>${kind === 'msgs' ? (S.msgs.length ? S.msgs.map(m => `<p>${esc(m)}</p>`).join('') : '<p>You have no notifications.</p>') : N.length ? N.map(h => `<div class="nt" data-h="${h.id}"><q>${esc(h.t.slice(0, 160))}</q><textarea aria-label="Note" ${S.done ? 'readonly' : ''}>${esc(h.note)}</textarea><button data-go2>Part ${+h.c.slice(1) + 1}, show in text</button>${S.done ? '' : '<button data-del>Delete</button>'}</div>`).join('') : '<p>You have no notes. Select some text in the passage or the questions, then choose Note.</p>'}</aside>`;
  if (kind === 'msgs') $('#bBell').innerHTML = I.bell;
  const s = $('.side');
  s.oninput = e => { const h = S.hl.find(x => x.id === e.target.closest('.nt').dataset.h); h.note = e.target.value; save(); };
  s.onclick = e => {
    if (e.target.closest('.ic')) { layer.innerHTML = ''; return; } const n = e.target.closest('.nt'); if (!n) return; const h = S.hl.find(x => x.id === n.dataset.h);
    if (e.target.dataset.del != null) { S.hl = S.hl.filter(x => x !== h); save(); renderPart(); side('notes', 1); }
    if (e.target.dataset.go2 != null) { const p = +h.c.slice(1); if (p !== shown) goto(qsOfPart(p)[0]); reveal(h.c[0] === 'L' ? $('#L') : $('#R'), $(`mark[data-h="${h.id}"]`)); }
  };
  if (typeof focus === 'string') $(`.nt[data-h="${focus}"] textarea`)?.focus();
}

/* ---------- đường dẫn ---------- */
async function route() {
  save(); layer.innerHTML = ''; const [, a, b] = location.hash.split('/'), id = b && decodeURIComponent(b);
  try {
    if (a === 'test' && id) await openTest(id);
    else if (a === 'result' && id) { await openReview(id); if (S) result(); }
    else if (a === 'review' && id) { await openReview(id); if (S) shell(); }
    else home();
  } catch (err) { console.error(err); app.innerHTML = `<div class="home"><p class="none">Không mở được đề này: ${esc(err.message)}. Kiểm tra thư mục <b>data</b> còn nằm cạnh tệp index.html.<br><br><a href="#/">Về danh sách đề</a></p></div>`; }
}
addEventListener('hashchange', route); route();
addEventListener('hashchange', () => $('.toast')?.remove());
