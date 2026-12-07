'use strict';
/* CR-04 (customer master, 2026-12-07; built from G8 with hosting release H1; nothing is built before G8).
   SCR-27 Customer page (view, edit, phone numbers, new) and SCR-28 Customer import (upload, preview, result, rejected).
   The words are in ux-spec.md section 0.11. Every customer, number and address below is invented: names are "Example ...",
   phone numbers are 00000 000nn, e-mail addresses are on example.com, GSTINs are the invented shape 00AAAAA0000A1Z0.
   The delivery lead's real customer list was not opened (rule 7). */
const L = require('./lib.cjs');
const { icon, page, badge, notice, crumbs, pageHead, field, skeletonRows, emptyState, reviewNote, esc, fmt } = L;
const { PROC } = require('./s3.cjs');

function dlg(show, title, ic, body, foot, { role = 'dialog' } = {}) {
  const id = 'dlg-' + show.split(' ')[0];
  return `<div class="backdrop" data-show="${show}" hidden><div class="modal" role="${role}" aria-modal="true" aria-labelledby="${id}-t"><div class="modal-head">${icon(ic, 20)}<h2 id="${id}-t" class="t-sub">${title}</h2></div><div class="modal-body">${body}</div><div class="modal-foot">${foot}</div></div></div>`;
}
const num = (n) => `<span class="pv-num">${esc(n)}</span>`;
const req = ' <span class="t-faint" style="font-weight:400">Required</span>';
const warnHint = (t) => `<span class="is-warn">${icon('alert', 14)}<span>${t}</span></span>`;

/* ---------- invented customers ---------- */
const OWN = { 0: '0.50', 2: '2.50', 7: '1.05' };
const EXPUMP = { code: 'EXPUMP', name: 'Example Pumps Pvt Ltd', type: 'Primary', addr: 'Plot 0, Example Road, Example Nagar', state: 'Example State', pin: '123456', country: 'India', phones: ['00000 00001', '00000 00002'], email: 'info@example.com', gstin: '00AAAAA0000A1Z0', own: OWN };
const EXGEAR = { code: 'EXGEAR', name: 'Example Gears Pvt Ltd', type: 'Primary', addr: 'Plot 2, Example Road, Example Nagar', state: 'Example State', pin: '123457', country: 'India', phones: ['00000 00041'], email: 'orders@example.com', gstin: '00CCCCC2222C1Z2', own: {} };
const EXCAST = { code: 'EXCAST', name: 'Example Castings', type: '', addr: '', state: '', pin: '', country: '', phones: [], email: '', gstin: '', own: {} };

/* ---------- rates (the Rates card is the built one; read-only in view mode) ---------- */
function ratesCard(px, own, edit, name) {
  const rows = PROC.map((p, i) => {
    const o = own[i];
    const cur = o || fmt(p[2]);
    const unit = p[1] === '%' ? '%' : '₹';
    const th = `<th scope="row" style="text-transform:none;letter-spacing:0;font-size:var(--fs-body);color:var(--ink);background:none">${esc(p[0])}</th>`;
    const status = o ? `<span class="badge badge-warn">${icon('flag', 12)} Differs from default</span>` : '<span class="t-label t-muted">Same as default</span>';
    const own1 = edit
      ? `<td style="min-width:150px"><label class="sr-only" for="${px}r${i}">${esc(p[0])} for ${esc(name)}</label><div class="input-group"><input class="input" id="${px}r${i}" inputmode="decimal" autocomplete="off" value="${cur}" style="height:36px"><span class="addon">${unit}</span></div></td>`
      : `<td class="num t-strong">${unit === '%' ? cur + ' %' : '₹ ' + cur}</td>`;
    return `<tr>${th}<td class="num t-muted">${fmt(p[2])}${p[1] === '%' ? ' %' : ''}</td>${own1}<td>${status}</td></tr>`;
  }).join('');
  const differ = Object.keys(own).length;
  return `<section class="card" aria-labelledby="${px}rt"><div class="card-head"><h2 id="${px}rt" class="t-sub">Rates for this customer</h2><span class="spacer"></span><span class="t-label t-muted">${edit ? 'Percent rates are typed as plain numbers: 12 means 12%, 12.5 means 12.5%' : (differ ? `${differ} ${differ === 1 ? 'rate differs' : 'rates differ'} from the defaults` : 'Every rate is at its default')}</span></div>
   <div class="table-wrap"><table class="table"><caption class="sr-only">Rates for ${esc(name)}</caption><thead><tr><th scope="col">Rate</th><th scope="col" class="num">Default</th><th scope="col">This customer</th><th scope="col">Status</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

/* ---------- SCR-27 view mode ---------- */
function viewBlock(c, show, { noticeHtml = '', sub }) {
  const v = (x, mono) => (x ? (mono ? `<span class="t-mono">${esc(x)}</span>` : esc(x)) : '<span class="is-empty">Not entered</span>');
  const px = 'v' + c.code.toLowerCase() + '-';
  const phones = c.phones.length
    ? `<ul class="phone-list" aria-label="Phone numbers">${c.phones.map((p) => `<li><span class="pv-num">${p}</span></li>`).join('')}</ul>`
    : '<p class="t-body is-empty" style="color:var(--ink-3)">Not entered</p>';
  return `<div data-show="${show}" hidden class="stack-lg">
   <div class="page-head"><div class="stack-sm">${crumbs([['Customers', 'SCR-12.html#state=cr04'], [esc(c.name)]])}<div class="row"><h1 class="t-heading">${esc(c.name)}</h1><span class="badge badge-neutral t-mono" title="Short name">${esc(c.code)}</span></div><p class="t-body t-muted">${sub}</p></div>
    <div class="row"><a class="btn btn-primary" href="#state=edit">${icon('edit', 18)} Edit customer</a></div></div>
   ${noticeHtml}
   <section class="card" aria-labelledby="${px}dt"><div class="card-head"><h2 id="${px}dt" class="t-sub">Customer details</h2></div><div class="card-body"><dl class="detail-grid">
     <div class="detail"><dt>Short name</dt><dd>${v(c.code, true)}</dd></div>
     <div class="detail"><dt>Customer name</dt><dd>${v(c.name)}</dd></div>
     <div class="detail"><dt>Customer type</dt><dd>${v(c.type)}</dd></div>
     <div class="detail is-wide"><dt>Address</dt><dd>${v(c.addr)}</dd></div>
     <div class="detail"><dt>State</dt><dd>${v(c.state)}</dd></div>
     <div class="detail"><dt>Pincode</dt><dd>${v(c.pin)}</dd></div>
     <div class="detail"><dt>Country</dt><dd>${v(c.country)}</dd></div>
     <div class="detail"><dt>E-mail</dt><dd>${v(c.email)}</dd></div>
     <div class="detail"><dt>GSTIN</dt><dd>${v(c.gstin, true)}</dd></div></dl></div></section>
   <section class="card" aria-labelledby="${px}ph"><div class="card-head"><h2 id="${px}ph" class="t-sub">Phone numbers</h2>${badge('neutral', String(c.phones.length))}</div><div class="card-body">${phones}</div></section>
   ${ratesCard(px, c.own, false, c.name)}</div>`;
}

/* ---------- SCR-27 edit mode: the details card and the phone card, one set per variant ---------- */
function detailsEdit(px, o) {
  const e = o.err || {}, w = o.warn || {};
  const f = (id, label, value, extra = {}) => field({ id: px + id, label, value, required: false, hint: w[id] ? warnHint(w[id]) : (extra.hint || ''), error: e[id] || '', extra: 'autocomplete="off"' + (extra.attrs ? ' ' + extra.attrs : ''), mode: extra.mode || '', type: extra.type || 'text', wide: extra.wide });
  const short = field({ id: px + 'code', label: 'Short name' + req, value: o.code, required: true, hint: e.code ? '' : 'Up to 10 characters, unique. It starts the Excel file name. It is the Customer Code of your Excel list.', error: e.code || '', extra: 'maxlength="10" autocapitalize="characters" autocomplete="off"' });
  const name = field({ id: px + 'name', label: 'Customer name' + req, value: o.name, required: true, error: e.name || '', extra: 'autocomplete="off"' });
  const addr = `<div class="field field-wide"><label class="field-label" for="${px}addr">Address</label><textarea class="textarea" id="${px}addr" name="${px}addr" rows="3" autocomplete="off"${e.addr ? ' aria-invalid="true"' : ''} aria-describedby="${px}addr-h">${esc(o.addr)}</textarea><span class="field-hint" id="${px}addr-h">Up to 500 characters. You can use more than one line.</span></div>`;
  return `<section class="card" aria-labelledby="${px}dt"><div class="card-head"><h2 id="${px}dt" class="t-sub">Customer details</h2><span class="spacer"></span><span class="t-label t-muted">Only Short name and Customer name are required.</span></div><div class="card-body grid-fields" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
    ${short}${name}${f('type', 'Customer type', o.type, { hint: 'Any text, for example Primary.' })}${addr}${f('state', 'State', o.state)}${f('pin', 'Pincode', o.pin)}${f('country', 'Country', o.country)}${f('email', 'E-mail', o.email, { type: 'email' })}${f('gstin', 'GSTIN', o.gstin, { attrs: 'autocapitalize="characters"', hint: '15 characters. It is saved in capital letters.' })}</div></section>`;
}
function phoneEdit(px, o) {
  const rows = (o.rows || []).map((r, i) => {
    const n = i + 1;
    if (r.removed) return `<li class="phone-removed">${icon('minus', 16)}<span>Phone number ${n}, ${num(r.v)}, will be removed when you save.</span><button class="btn btn-secondary" type="button">${icon('undo', 16)} Undo<span class="sr-only"> removing phone number ${n}</span></button></li>`;
    const eid = r.err ? `${px}p${n}-e` : '';
    const hint = r.warn ? warnHint(r.warn) : '';
    return `<li class="phone-edit"><div class="field"><label class="field-label" for="${px}p${n}">Phone number ${n}${r.isNew ? ' <span class="badge badge-info">New</span>' : ''}</label><input class="input${r.err ? ' is-error' : ''}" id="${px}p${n}" name="${px}p${n}" type="text" inputmode="tel" autocomplete="off" value="${esc(r.v)}"${r.err ? ` aria-invalid="true" aria-describedby="${eid}"` : (hint ? ` aria-describedby="${px}p${n}-h"` : '')}>${hint ? `<span class="field-hint" id="${px}p${n}-h">${hint}</span>` : ''}${r.err ? `<span class="field-error" id="${eid}">${icon('alertc', 14)}<span>${r.err}</span></span>` : ''}</div><button class="btn btn-secondary btn-icon" type="button" aria-label="Remove phone number ${n}">${icon('trash', 18)}</button></li>`;
  }).join('');
  const kept = (o.rows || []).filter((r) => !r.removed).length;
  return `<section class="card" aria-labelledby="${px}pt"><div class="card-head"><h2 id="${px}pt" class="t-sub">Phone numbers</h2>${badge('neutral', String(kept))}<span class="spacer"></span><span class="t-label t-muted">Up to 10 phone numbers. Nothing is saved until you save the customer.</span></div><div class="card-body stack">
    ${rows ? `<ul class="phone-list">${rows}</ul>` : '<p class="t-body" style="color:var(--ink-3)">No phone numbers yet.</p>'}
    <div><button class="btn btn-secondary" type="button">${icon('plus', 18)} Add phone number</button></div></div></section>`;
}

const SUMMARY_ERR = (items) => notice('danger', 'xc', `<strong>${items.length} ${items.length === 1 ? 'thing needs' : 'things need'} fixing.</strong><ul style="padding-left:var(--s-4);list-style:disc;display:flex;flex-direction:column;gap:var(--s-1)">${items.map((i) => `<li><a href="#${i[0]}">${i[1]}</a></li>`).join('')}</ul>`, 'alert');

function scr27() {
  const P = EXPUMP;
  const savedNote = `<div data-show="saved" hidden>${notice('success', 'checkc', `<strong>${esc(P.name)} was saved.</strong>`, 'status')}</div>`;
  const addedNote = notice('success', 'checkc', `<strong>${esc(EXGEAR.name)} was added. Every rate starts at the current default. The change is in the audit log.</strong>`, 'status');
  const views = viewBlock(P, 'view saved', { sub: '3 rates differ from the defaults.', noticeHtml: savedNote })
    + viewBlock(EXCAST, 'minimal', { sub: 'Every rate is at its default.' })
    + viewBlock(EXGEAR, 'added', { sub: 'Every rate is at its default.', noticeHtml: addedNote });

  const base = { code: 'EXPUMP', name: P.name, type: P.type, addr: P.addr, state: P.state, pin: P.pin, country: P.country, email: P.email, gstin: P.gstin };
  const ph = (n) => ({ v: n });
  const variants = [
    { show: 'edit reset saveerr', px: 'e-', d: base, p: { rows: P.phones.map(ph) } },
    { show: 'phones leave', px: 'ph-', d: base, p: { rows: [ph('00000 00001'), { v: '00000 00002', removed: true }, { v: '00000 00003', isNew: true }] } },
    { show: 'warn', px: 'w-', d: { ...base, pin: '12345', country: '123456', gstin: '00AAAAA0000A1', warn: { pin: 'This is not 6 digits. It will be saved as typed.', country: 'This is only digits. Check that it is a country and not a pincode. It will be saved as typed.', gstin: 'This is not 15 characters in the GSTIN format. It will be saved as typed.' } }, p: { rows: [ph('00000 00001'), { v: '00000 00002 00000 00003 00000', warn: 'This has more than 15 digits, so it may be two numbers run together. It will be saved as typed.' }] } },
    { show: 'error', px: 'x-', d: { ...base, code: 'EXVALVE', email: 'info@example', err: { code: 'A customer with this short name already exists.', email: 'Enter an e-mail address like name@company.com.' } }, p: { rows: [ph('00000 00001'), { v: '00000 00002 00000 00003 00000 00004', err: 'Use 30 characters or fewer.' }] } },
    { show: 'codechange', px: 'c-', d: { ...base, code: 'EXPUMP2' }, p: { rows: P.phones.map(ph) } },
    { show: 'new', px: 'n-', d: { code: '', name: '', type: '', addr: '', state: '', pin: '', country: '', email: '', gstin: '' }, p: { rows: [] } },
  ];
  const forms = variants.map((v) => `<div data-show="${v.show}" hidden class="stack-lg">${detailsEdit(v.px, v.d)}${phoneEdit(v.px, v.p)}</div>`).join('');
  const errBox = `<div data-show="error" hidden>${SUMMARY_ERR([['x-code', 'A customer with this short name already exists.'], ['x-email', 'Enter an e-mail address like name@company.com.'], ['x-p2', 'Phone number 2: use 30 characters or fewer.']])}</div>`;
  const saveErr = `<div data-show="saveerr" hidden>${notice('danger', 'xc', '<strong>We could not save the changes.</strong><span>Check your connection and try again. What you typed is still in the form.</span>', 'alert')}</div>`;
  const editHead = `<div data-show="edit phones warn error codechange saveerr reset" hidden class="page-head"><div class="stack-sm">${crumbs([['Customers', 'SCR-12.html#state=cr04'], [esc(P.name)]])}<div class="row"><h1 class="t-heading">${esc(P.name)}</h1><span class="badge badge-neutral t-mono" title="Short name">${P.code}</span>${badge('info', 'Editing', 'edit')}</div><p class="t-body t-muted">3 rates differ from the defaults.</p></div><div class="row"><a class="btn btn-secondary" href="#state=reset">${icon('undo', 18)} Reset to defaults</a></div></div>`;
  const newHead = `<div data-show="new" hidden class="page-head"><div class="stack-sm">${crumbs([['Customers', 'SCR-12.html#state=cr04'], ['New customer']])}<h1 class="t-heading">New customer</h1><p class="t-body t-muted">Only Short name and Customer name are required. All rates start at the current defaults.</p></div></div>`;
  const ratesEdit = `<div data-show="edit phones warn error codechange saveerr reset new" hidden>${ratesCard('re-', OWN, true, P.name)}</div>`;
  const bar = (cls, status, primary, cancelHref, show) => `<div class="actionbar ${cls}" role="region" aria-label="Customer actions" data-show="${show}" hidden><span class="t-label t-muted" role="status">${status}</span><span class="spacer"></span><a class="btn btn-secondary" href="${cancelHref}">Cancel</a><button class="btn btn-primary" type="submit">${icon('save', 18)} ${primary}</button></div>`;
  const bars = bar('', 'Nothing changed yet.', 'Save customer', '#state=view', 'edit reset saveerr') + bar('', 'You have unsaved changes.', 'Save customer', '#state=view', 'phones leave warn error codechange') + bar('', 'Not saved yet.', 'Add customer', 'SCR-12.html#state=cr04', 'new');
  const rname = P.name;
  const resetDlg = dlg('reset', `Reset ${rname} to defaults?`, 'undo', `<p class="t-body">All 15 rates return to the current Process master values. The 3 values this customer has now are replaced:</p><ul class="stack-sm" style="list-style:disc;padding-left:var(--s-5)"><li>${PROC[0][0]}: 0.50 to ${fmt(PROC[0][2])}</li><li>${PROC[2][0]}: 2.50 to ${fmt(PROC[2][2])}</li><li>${PROC[7][0]}: 1.05 to ${fmt(PROC[7][2])}</li></ul><p class="t-body">A rate value you have typed on this page and not yet saved is replaced too. The customer details and phone numbers stay as typed. Approved estimates are not affected.</p>`, `<a class="btn btn-secondary" href="#state=edit" data-autofocus>Keep current rates</a><button class="btn btn-primary" type="button">${icon('undo', 18)} Reset to defaults</button>`, { role: 'alertdialog' });
  const leaveDlg = dlg('leave', 'Leave without saving?', 'alert', `<p class="t-body">You have unsaved changes to ${esc(P.name)}. If you leave now, they are lost.</p>`, `<a class="btn btn-secondary" href="#state=phones" data-autofocus>Keep editing</a><a class="btn btn-danger" href="SCR-12.html#state=cr04">Leave without saving</a>`, { role: 'alertdialog' });
  const codeDlg = dlg('codechange', 'Change the short name from EXPUMP to EXPUMP2?', 'edit', `<p class="t-body">Excel file names made after this start with EXPUMP2. A later import whose file still says EXPUMP adds a new customer; it does not update this one.</p>`, `<a class="btn btn-secondary" href="#state=edit" data-autofocus>Keep editing</a><button class="btn btn-primary" type="button">Change short name</button>`);
  const main = `<main class="page" id="main">
   ${views}
   ${editHead}${newHead}
   ${errBox}${saveErr}
   <form class="stack-lg" aria-label="Customer" novalidate onsubmit="return false">${forms}${ratesEdit}</form>
   <div data-show="loading" hidden class="card" aria-busy="true"><p class="sr-only" role="status">Loading customer</p><div style="padding:var(--s-5)" class="stack"><span class="skeleton sk-line" style="width:40%;height:36px"></span>${skeletonRows(4, 3)}</div></div>
   <div data-show="loaderr" hidden class="card">${emptyState({ ic: 'alert', title: 'We could not load this customer', text: 'Check your connection and try again. If you just saved or reset this customer, that change was kept.', action: '<button class="btn btn-secondary" type="button">' + icon('undo', 18) + ' Try again</button>' })}</div>
   ${codeDlg}${resetDlg}${leaveDlg}
   ${reviewNote(`<strong>Change request CR-04 (customer master), built from G8 with H1; nothing is built before G8.</strong> This page replaces the "Edit customer" and "New customer" states of <a href="SCR-12.html">SCR-12</a> from H1. It opens read-only; <strong>Edit customer</strong> (or the pencil on the list) opens the form. Only Short name and Customer name are required (D-CR04-7); Customer type is free text (D-CR04-8). <strong>Labelled assumptions, drawn as stated:</strong> the screen says "Short name", and "Customer Code" is the Excel heading only (Q-50, ASSUMPTION-93); one e-mail address (Q-44, ASSUMPTION-88); the audit names fields only (Q-43, ASSUMPTION-92); the limits are the proposed ones (Q-49, ASSUMPTION-87). A warning never blocks Save (BR-089, BR-092). Phone numbers are saved with the customer, in one step. A Lead and an Engineer cannot open this page: <a href="SCR-26.html">SCR-26</a>. All data is invented.`)}
   <div style="height:var(--s-3)"></div>
  </main>
  ${''}`;
  /* The sticky bars sit after main so that they stay at the bottom of the viewport. */
  const html = main.replace('</main>', `${bars}</main>`);
  return page({ id: 'SCR-27', file: 'SCR-27.html', name: 'Customer page (CR-04)', title: 'Customer details', desc: 'See and edit all the details, phone numbers and rates of one customer.', role: 'admin', active: 'customers', states: ['view:Customer page', 'edit:Edit customer', 'phones:Phone numbers edited', 'warn:Warnings on the form', 'error:Errors on save', 'codechange:Short name change', 'leave:Leave guard', 'saveerr:Save failed', 'reset:Reset dialog', 'saved:Saved', 'new:New customer', 'added:Customer added', 'minimal:Only required fields', 'loading', 'loaderr:Could not load'], roleLabel: 'Admin', release: 'H1 (from G8)', frs: 'FR-123 to 128, 135 (CR-04)', body: html });
}

/* ============================== SCR-28 Customer import ============================== */
const HEADINGS = [
  ['S.No', 'A row number. It is ignored.', 'No'], ['Customer Code', 'The Short name. It finds the customer: a known code updates it, a new code adds one.', 'Yes'], ['Customer Name', 'The name.', 'Yes'],
  ['Customer Type', 'Any text.', 'No'], ['Address', 'The address.', 'No'], ['State', 'Any text.', 'No'], ['Pincode', 'Stored as text, so a leading zero is kept.', 'No'], ['Country', 'Any text.', 'No'],
  ['Mobile', 'One or more phone numbers. Separate them with a comma, a semicolon, a slash or a line break.', 'No'], ['Email', 'One e-mail address.', 'No'], ['GSTIN', 'Saved in capital letters.', 'No'],
];
const ADD = [
  { row: 2, code: 'EXGEAR', name: 'Example Gears Pvt Ltd', type: 'Primary', loc: 'Example State, 123457, India', phones: ['00000 00041'], email: 'orders@example.com', gstin: '00CCCCC2222C1Z2' },
  { row: 3, code: 'EXFORGE', name: 'Example Forge Works', type: 'Primary', loc: 'Example State, 123458, 123456', phones: [], email: '', gstin: '', warn: 'Country is only digits (123456). Check that it is a country and not a pincode. It is imported as typed.' },
  { row: 4, code: 'EXTOOLS', name: 'Example Tools Ltd', type: 'General-Customer', loc: 'Example State, 123459, India', phones: ['00000 00051', '00000 00052'], email: 'info@example.org', gstin: '00DDDDD3333D1', warn: 'GSTIN is not 15 characters or not in the GSTIN format. It is imported as typed.' },
  { row: 5, code: 'EXCAST', name: 'Example Castings', type: '', loc: '', phones: ['00000 00091 00000 00092'], email: '', gstin: '', warn: "Mobile has a number with more than 15 digits or a letter. It may be two numbers run together. It is imported as one number: fix it on the customer's page." },
  { row: 6, code: 'EXMILL', name: 'Example Mills Pvt Ltd', type: 'Others', loc: 'Example State, 123460, India', phones: ['00000 00061'], email: 'info@example.com', gstin: '' },
];
const UPD = [
  { row: 7, code: 'EXVALVE', name: 'Example Valves Ltd', changes: [{ f: 'Address', now: 'Plot 3, Example Road', next: 'Plot 4, Example Road' }, { f: 'E-mail', now: 'sales@example.com', clear: true }], ph: { now: ['00000 00021', '00000 00022'], next: [], removed: ['00000 00021', '00000 00022'], added: [] } },
  { row: 8, code: 'EXPUMP', name: 'Example Pumps Pvt Ltd', changes: [{ f: 'Customer type', now: 'Primary', next: 'General-Customer' }, { f: 'State', now: 'Example State', next: 'Other Example State' }], ph: { now: ['00000 00001', '00000 00002'], next: ['00000 00001', '00000 00002', '00000 00003'], removed: [], added: ['00000 00003'] } },
  { row: 9, code: 'EXBOLT', name: 'Example Bolts Co', changes: [{ f: 'Address', now: 'Unit 2, Example Park', clear: true }, { f: 'GSTIN', now: '00BBBBB1111B1Z1', clear: true }], ph: { now: ['00000 00031'], next: ['00000 00032'], removed: ['00000 00031'], added: ['00000 00032'] } },
  { row: 10, code: 'EXPRESS', name: 'Example Press Tools', changes: [{ f: 'Customer name', now: 'Example Press Tools', next: 'Example Press Tools Pvt Ltd' }], ph: null },
];
const PROB = [
  { row: 12, code: '', name: 'Example Springs Ltd', why: ['Customer Code is empty.'] },
  { row: 13, code: 'EXOTHER', name: 'Example Pumps Pvt Ltd', why: ['The name is already used by the customer with short name EXPUMP.', 'Email is not an e-mail address.'] },
];
const SAME = [{ row: 11, code: 'EXDIE', name: 'Example Dies Ltd' }];
const clearCount = UPD.reduce((s, u) => s + u.changes.filter((c) => c.clear).length, 0);
const clearRows = UPD.filter((u) => u.changes.some((c) => c.clear)).length;
const phoneRemoved = UPD.reduce((s, u) => s + (u.ph ? u.ph.removed.length : 0), 0);
const phoneRows = UPD.filter((u) => u.ph && u.ph.removed.length).length;
const nWarn = ADD.filter((a) => a.warn).length;

const steps = (cur) => `<ol class="import-steps" aria-label="Import steps">${['Choose the file', 'Check the preview', 'Result'].map((s, i) => `<li><span class="step${i + 1 === cur ? ' is-current' : ''}"${i + 1 === cur ? ' aria-current="step"' : ''}><span class="t-mono">${i + 1}</span> ${s}</span></li>`).join('')}</ol>`;
const dash = '<span class="t-muted">Not entered</span>';
const phoneCell = (a) => (a.length ? `<ul class="cell-list">${a.map((p) => `<li>${num(p)}</li>`).join('')}</ul>` : dash);

function addTable() {
  const rows = ADD.map((a) => `<tr><td class="num">${a.row}</td><td class="t-mono t-strong">${a.code}</td><td><span class="t-strong">${esc(a.name)}</span><div class="t-label t-muted">${a.type ? esc(a.type) : 'No type'}</div></td><td><div class="stack-xs">${phoneCell(a.phones)}<span>${a.email ? esc(a.email) : ''}</span></div></td><td>${a.loc ? esc(a.loc) : dash}</td><td class="t-mono">${a.gstin ? esc(a.gstin) : dash}</td></tr>${a.warn ? `<tr class="row-note"><td></td><td colspan="5">${notice('warn', 'alert', `<span><strong>Warning, row ${a.row}, ${a.code}.</strong> ${a.warn}</span>`)}</td></tr>` : ''}`).join('');
  const cards = ADD.map((a) => `<article class="card task-card"><div class="row-nowrap"><span class="t-strong">${esc(a.name)}</span><span class="spacer"></span><span class="badge badge-neutral t-mono">${a.code}</span></div><div class="t-label t-muted">Excel row ${a.row} &middot; ${a.type ? esc(a.type) : 'No type'}</div>${phoneCell(a.phones)}${a.email ? `<div class="t-body">${esc(a.email)}</div>` : ''}${a.loc ? `<div class="t-body">${esc(a.loc)}</div>` : ''}${a.gstin ? `<div class="t-mono t-body">${esc(a.gstin)}</div>` : ''}${a.warn ? notice('warn', 'alert', `<span><strong>Warning.</strong> ${a.warn}</span>`) : ''}</article>`).join('');
  return `<div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Rows to add, ${ADD.length} customers</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name and type</th><th scope="col">Phone numbers and e-mail</th><th scope="col">State, pincode, country</th><th scope="col">GSTIN</th></tr></thead><tbody>${rows}</tbody></table></div><div class="stack show-mobile" style="padding:var(--s-4)">${cards}</div>`;
}
function updCards() {
  return UPD.map((u) => {
    const nClear = u.changes.filter((c) => c.clear).length;
    const nRem = u.ph ? u.ph.removed.length : 0;
    const hasRisk = nClear || nRem;
    const rows = u.changes.map((c) => `<tr><th scope="row" style="text-transform:none;letter-spacing:0;font-size:var(--fs-body);color:var(--ink);background:none">${c.f}</th><td data-label="In the portal now">${c.clear ? `<span class="val-old">${esc(c.now)}</span>` : esc(c.now)}</td><td data-label="After the import">${c.clear ? `<span class="badge badge-warn">${icon('alert', 12)} Will be cleared</span>` : `<span class="t-strong">${esc(c.next)}</span>`}</td></tr>`).join('');
    let phRow = '';
    if (u.ph) {
      const nowL = `<ul class="cell-list">${u.ph.now.map((p) => `<li>${u.ph.removed.includes(p) ? `<span class="val-old">${num(p)}</span> <span class="badge badge-warn">${icon('minus', 12)} Will be removed</span>` : num(p)}</li>`).join('')}</ul>`;
      const nextL = u.ph.next.length ? `<ul class="cell-list">${u.ph.next.map((p) => `<li>${num(p)}${u.ph.added.includes(p) ? ` <span class="badge badge-info">${icon('plus', 12)} New</span>` : ''}</li>`).join('')}</ul>` : `<span class="badge badge-warn">${icon('alert', 12)} All phone numbers will be removed</span>`;
      phRow = `<tr><th scope="row" style="text-transform:none;letter-spacing:0;font-size:var(--fs-body);color:var(--ink);background:none">Phone numbers<div class="t-label t-muted" style="font-weight:400">${u.ph.now.length} now, ${u.ph.next.length} after</div></th><td data-label="In the portal now">${nowL}</td><td data-label="After the import">${nextL}</td></tr>`;
    }
    const risk = [nClear ? `<span class="badge badge-warn">${icon('alert', 12)} ${nClear} ${nClear === 1 ? 'field' : 'fields'} cleared</span>` : '', nRem ? `<span class="badge badge-warn">${icon('minus', 12)} Removes ${nRem} phone ${nRem === 1 ? 'number' : 'numbers'}</span>` : ''].join('');
    return `<article class="card upd${hasRisk ? ' has-clear' : ''}" aria-labelledby="u${u.row}"><div class="upd-head"><h3 id="u${u.row}" class="t-sub">${esc(u.name)}</h3><span class="badge badge-neutral t-mono">${u.code}</span><span class="t-label t-muted">Excel row ${u.row}</span><span class="spacer"></span>${risk || '<span class="t-label t-muted">No field is cleared</span>'}</div><div class="table-wrap upd-body"><table class="table"><caption class="sr-only">Changes for ${esc(u.name)}</caption><thead><tr><th scope="col">Field</th><th scope="col">In the portal now</th><th scope="col">After the import</th></tr></thead><tbody>${rows}${phRow}</tbody></table></div></article>`;
  }).join('');
}
function probTable() {
  const rows = PROB.map((p) => `<tr><td class="num">${p.row}</td><td class="t-mono t-strong">${p.code || '<span class="t-muted">Empty</span>'}</td><td>${esc(p.name)}</td><td><ul class="reason-list">${p.why.map((w) => `<li>${w}</li>`).join('')}</ul></td></tr>`).join('');
  const cards = PROB.map((p) => `<article class="card task-card"><div class="row-nowrap"><span class="t-strong">${esc(p.name)}</span><span class="spacer"></span><span class="badge badge-neutral t-mono">${p.code || 'No code'}</span></div><div class="t-label t-muted">Excel row ${p.row}</div><ul class="reason-list">${p.why.map((w) => `<li>${w}</li>`).join('')}</ul></article>`).join('');
  return `<div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Problem rows, ${PROB.length} rows, skipped</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name</th><th scope="col">Why it is skipped</th></tr></thead><tbody>${rows}</tbody></table></div><div class="stack show-mobile" style="padding:var(--s-4)">${cards}</div>`;
}

const PREV = 'pupdate padd pprob psame confirming failed ppw changed';
function previewBlock() {
  const tile = (n, label, tone) => `<div class="card stat"><span class="t-label t-muted">${label}</span><span class="fig${tone ? ' ' + tone : ''}">${n}</span></div>`;
  const tab = (id, label, n, tone) => `<a class="tab" role="tab" href="#state=${id}" data-tab-for="${id}" id="tab-${id}" aria-controls="pn-${id}">${label} ${badge(tone, String(n))}</a>`;
  const risk = `<ul class="stack-sm" style="padding-left:var(--s-4);list-style:disc"><li><strong>${clearCount} fields will be cleared on ${clearRows} customers,</strong> because their cells in the file are empty. <a href="#state=pupdate">See the rows to update</a></li><li><strong>${phoneRemoved} phone numbers will be removed from ${phoneRows} customers.</strong> The Mobile cell replaces every number the portal holds, including numbers added by hand. <a href="#state=pupdate">See the rows to update</a></li><li><strong>${PROB.length} problem rows will be skipped.</strong> The other rows are imported. <a href="#state=pprob">See the problem rows</a></li><li>${nWarn} rows have a warning. They are imported as typed. <a href="#state=padd">See the rows to add</a></li></ul>`;
  return `<div data-show="${PREV}" hidden class="stack-lg">
   <div class="import-tiles" aria-label="Preview totals">${tile(12, 'Rows in the file')}${tile(ADD.length, 'To add')}${tile(UPD.length, 'To update')}${tile(SAME.length, 'No change')}${tile(PROB.length, 'Problem rows, skipped')}</div>
   ${notice('warn', 'alert', `<strong>Check these before you confirm.</strong>${risk}`, 'status')}
   ${notice('info', 'info', '<strong>How your file was read</strong><ul class="import-rules"><li>2 columns are not in the template and were ignored: Remarks, Region. Nothing from them is saved.</li><li>The column "Customer Short Name" was read as Customer Code.</li></ul>')}
   <section class="card" aria-labelledby="dl-t"><div class="card-body row" style="align-items:center"><div class="stack-xs" style="flex:1 1 320px"><h2 id="dl-t" class="t-sub">Keep a copy first</h2><p class="t-body">This import clears ${clearCount} fields and removes ${phoneRemoved} phone numbers. Download your customers as they are now. If the import turns out wrong, import this copy to put the details of the customers it updated back.</p><p class="t-label t-muted">The file name carries today's date and time, for example <span class="t-mono">customers-2026-12-07-1430.xlsx</span>.</p></div><button class="btn btn-secondary" type="button">${icon('download', 18)} Download the current list</button></div></section>
   <section class="card" aria-label="Preview rows"><div class="tabs" role="tablist" aria-label="Preview groups">${tab('padd', 'To add', ADD.length, 'success')}${tab('pupdate', 'To update', UPD.length, 'info')}${tab('pprob', 'Problems', PROB.length, 'danger')}${tab('psame', 'No change', SAME.length, 'neutral')}</div>
    <div role="tabpanel" id="pn-padd" aria-labelledby="tab-padd" data-show="padd" hidden><div class="card-head"><h2 class="t-sub">Rows to add</h2><span class="t-label t-muted">New customers. Each starts at the current default rates.</span></div>${addTable()}</div>
    <div role="tabpanel" id="pn-pupdate" aria-labelledby="tab-pupdate" data-show="pupdate confirming failed ppw changed" hidden><div class="card-head"><h2 class="t-sub">Rows to update</h2><span class="t-label t-muted">Only fields that change are listed. An empty cell clears a field. Rates are never changed.</span><span class="spacer"></span><label class="check" for="only-clear"><input type="checkbox" id="only-clear"><span>Show only rows that clear data</span></label></div><div class="stack" style="padding:var(--s-4)">${updCards()}</div></div>
    <div role="tabpanel" id="pn-pprob" aria-labelledby="tab-pprob" data-show="pprob" hidden><div class="card-head"><h2 class="t-sub">Problem rows</h2><span class="t-label t-muted">These rows are skipped. Fix them in your file and import again.</span><span class="spacer"></span><button class="btn btn-secondary" type="button">${icon('download', 18)} Download problem rows</button></div>${probTable()}</div>
    <div role="tabpanel" id="pn-psame" aria-labelledby="tab-psame" data-show="psame" hidden><div class="card-head"><h2 class="t-sub">No change</h2><span class="t-label t-muted">These rows already match the portal. Nothing is written for them.</span></div><div class="table-wrap"><table class="table"><caption class="sr-only">Rows with no change</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name</th></tr></thead><tbody>${SAME.map((s) => `<tr><td class="num">${s.row}</td><td class="t-mono t-strong">${s.code}</td><td>${esc(s.name)}</td></tr>`).join('')}</tbody></table></div></div>
   </section></div>`;
}

function resultBlock(kind) {
  const tile = (n, label) => `<div class="card stat"><span class="t-label t-muted">${label}</span><span class="fig">${n}</span></div>`;
  /* Shown when the import cleared a field or removed a number, which is when the preview offered the copy (Q-43 with CR04-ARCH-1, option B drawn as the assumption). */
  const undoCard = `<section class="card" aria-labelledby="undo-t"><div class="card-head"><h2 id="undo-t" class="t-sub">If this import was wrong</h2></div><div class="card-body stack-sm"><p class="t-body">Import the copy you downloaded before, <span class="t-mono">customers-2026-12-07-1430.xlsx</span>. The customers this import updated go back to the details and phone numbers they had in that copy.</p><p class="t-body">Customers this import added stay. Delete them by hand on the Customers list.</p><p class="t-label t-muted">The audit log records which fields changed, not their values. Importing the copy also overwrites any hand edit made to those customers since the copy was made.</p></div></section>`;
  /* Applied beside previewed (architect I-9, sizing note 3.5 and 3.6): fewer cleared or removed is expected when a row became a problem row (P11) after the preview. */
  const cmp = (rows) => `<section class="card" aria-labelledby="cmp-t"><div class="card-head"><h2 id="cmp-t" class="t-sub">Applied and previewed</h2><span class="t-label t-muted">What was saved, beside what the preview showed. A row that changed after the preview is skipped, so a total can be lower than previewed.</span></div><div class="table-wrap"><table class="table"><caption class="sr-only">Applied totals beside the previewed totals</caption><thead><tr><th scope="col">Total</th><th scope="col" class="num">Previewed</th><th scope="col" class="num">Applied</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row" style="text-transform:none;letter-spacing:0;font-size:var(--fs-body);color:var(--ink);background:none">${r[0]}</th><td class="num" data-label="Previewed">${r[1]}</td><td class="num${r[1] !== r[2] ? ' t-strong' : ''}" data-label="Applied">${r[2]}${r[1] !== r[2] ? ` <span class="badge badge-warn">${r[2] < r[1] ? 'Lower' : 'Higher'}</span>` : ''}</td></tr>`).join('')}</tbody></table></div></section>`;
  if (kind === 'done') {
    return `<div data-show="done replayed" hidden class="stack-lg"><div data-show="replayed" hidden>${notice('info', 'info', '<strong>This is the result of your first confirm.</strong><span>The import was already applied, so it was not applied again. Nothing more was changed.</span>', 'status')}</div>${notice('success', 'checkc', '<strong>Import finished.</strong><span>5 customers were added and 4 were updated. 3 customers already matched the file. The changes are in the audit log.</span>', 'status')}
     <div class="import-tiles">${tile(5, 'Added')}${tile(4, 'Updated')}${tile(3, 'No change')}${tile(0, 'Skipped')}</div>${cmp([['Customers added', 5, 5], ['Customers updated', 4, 4], ['Fields cleared', 3, 3], ['Phone numbers removed', 3, 3], ['Rows skipped', 0, 0]])}${undoCard}
     <div class="row"><a class="btn btn-primary" href="SCR-12.html#state=cr04">Back to customers</a><a class="btn btn-secondary" href="#state=upload">${icon('upload', 18)} Import another file</a></div></div>`;
  }
  return `<div data-show="partial" hidden class="stack-lg">${notice('warn', 'alert', '<strong>Import finished. 3 rows were skipped.</strong><span>The other 9 rows were saved. Fix the skipped rows in your file and import it again: rows that are already saved will show as no change. The changes are in the audit log.</span>', 'status')}
   <div class="import-tiles">${tile(5, 'Added')}${tile(3, 'Updated')}${tile(1, 'No change')}${tile(3, 'Skipped')}</div>${cmp([['Customers added', 5, 5], ['Customers updated', 4, 3], ['Fields cleared', 3, 1], ['Phone numbers removed', 3, 2], ['Rows skipped', 2, 3]])}${undoCard}
   <section class="card" aria-labelledby="sk-t"><div class="card-head"><h2 id="sk-t" class="t-sub">Skipped rows</h2><span class="spacer"></span><button class="btn btn-secondary" type="button">${icon('download', 18)} Download skipped rows</button></div>
    <div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Skipped rows, 3 rows</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name</th><th scope="col">Why it was skipped</th></tr></thead><tbody>
     <tr><td class="num">9</td><td class="t-mono t-strong">EXBOLT</td><td>Example Bolts Co</td><td><ul class="reason-list"><li>Changed after the preview: this customer was changed or deleted in the meantime. Check its page and import this row again.</li></ul></td></tr>
     <tr><td class="num">12</td><td class="t-mono t-strong"><span class="t-muted">Empty</span></td><td>Example Springs Ltd</td><td><ul class="reason-list"><li>Customer Code is empty.</li></ul></td></tr>
     <tr><td class="num">13</td><td class="t-mono t-strong">EXOTHER</td><td>Example Pumps Pvt Ltd</td><td><ul class="reason-list"><li>The name is already used by the customer with short name EXPUMP.</li><li>Email is not an e-mail address.</li></ul></td></tr></tbody></table></div>
    <div class="stack show-mobile" style="padding:var(--s-4)"><article class="card task-card"><div class="row-nowrap"><span class="t-strong">Example Bolts Co</span><span class="spacer"></span><span class="badge badge-neutral t-mono">EXBOLT</span></div><div class="t-label t-muted">Excel row 9</div><ul class="reason-list"><li>Changed after the preview: this customer was changed or deleted in the meantime. Check its page and import this row again.</li></ul></article><article class="card task-card"><div class="row-nowrap"><span class="t-strong">Example Springs Ltd</span><span class="spacer"></span><span class="badge badge-neutral t-mono">No code</span></div><div class="t-label t-muted">Excel row 12</div><ul class="reason-list"><li>Customer Code is empty.</li></ul></article><article class="card task-card"><div class="row-nowrap"><span class="t-strong">Example Pumps Pvt Ltd</span><span class="spacer"></span><span class="badge badge-neutral t-mono">EXOTHER</span></div><div class="t-label t-muted">Excel row 13</div><ul class="reason-list"><li>The name is already used by the customer with short name EXPUMP.</li><li>Email is not an e-mail address.</li></ul></article></div>
    <div class="card-foot"><span class="t-label t-muted">The download has the same columns as the template, so you can fix it and import it again. A second sheet, "Problems", lists the reasons.</span></div></section>
   <section class="card" aria-labelledby="wr-t"><div class="card-head"><h2 id="wr-t" class="t-sub">Imported with a warning</h2><span class="t-label t-muted">3 rows were saved as typed. Correct them in your file or on the customer's page. Each line gives the Excel row, the Short name and the column.</span></div><div class="card-body"><ul class="reason-list"><li>Row 3, EXFORGE, Country: only digits (123456). Check that it is a country and not a pincode.</li><li>Row 4, EXTOOLS, GSTIN: not 15 characters or not in the GSTIN format.</li><li>Row 5, EXCAST, Mobile: more than 15 digits or a letter. Saved as one number; it may be two run together.</li></ul></div></section>
   <div class="row"><a class="btn btn-primary" href="SCR-12.html#state=cr04">Back to customers</a><a class="btn btn-secondary" href="#state=upload">${icon('upload', 18)} Import another file</a></div></div>`;
}

function scr28() {
  const how = `<div data-show="upload chosen reading badfile toobig expired error" hidden>${notice('warn', 'alert', `<strong>How this import works</strong><ul class="import-rules"><li>An empty cell clears that field for the customer.</li><li>The Mobile cell replaces all of a customer's phone numbers. An empty Mobile cell removes them all, including numbers added by hand.</li><li>Customers that are not in the file are not changed. Nothing is deleted.</li><li>Rates are never changed. A new customer starts at the current default rates.</li><li>Nothing is saved until you confirm on the next page.</li></ul>`)}</div>`;
  const dz = (inner, cls = '') => `<div class="dropzone${cls}" role="group" aria-label="Customer file">${inner}</div>`;
  const choose = `<button class="btn btn-secondary" type="button">${icon('folder', 18)} Choose file</button>`;
  const fileCard = `<div data-show="upload chosen reading badfile toobig expired error" hidden><section class="card" aria-labelledby="f-t"><div class="card-head"><h2 id="f-t" class="t-sub">Choose the file</h2></div><div class="card-body stack">
    <div data-show="upload expired error" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('upload', 28)}</span><span class="dz-text"><span class="t-strong">Drag an Excel file here, or choose it</span><span class="t-label" id="f-h">Excel workbook (.xlsx), up to 1 MB and 2,000 customers. The sheet must be named Customer Master.</span></span>${choose}`)}</div>
    <div data-show="chosen reading" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('file', 28)}</span><span class="dz-text"><span class="t-strong">example-customers.xlsx</span><span class="t-label">48 KB, chosen just now</span></span><button class="btn btn-secondary" type="button">${icon('x', 18)} Remove file<span class="sr-only"> example-customers.xlsx</span></button>`, ' is-chosen')}</div>
    <div data-show="badfile" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('x', 28)}</span><span class="dz-text"><span class="field-error" id="f-e" role="alert">${icon('alertc', 14)}<span>"old-customers.xls" is an older Excel format. Save it as an Excel Workbook (.xlsx) and choose it again.</span></span><span class="t-label">Excel workbook (.xlsx), up to 1 MB and 2,000 customers.</span></span>${choose}`, ' is-error')}</div>
    <div data-show="toobig" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('x', 28)}</span><span class="dz-text"><span class="field-error" id="f-e" role="alert">${icon('alertc', 14)}<span>"all-customers.xlsx" is 1.4 MB. The limit is 1 MB. Split the file and import each part.</span></span><span class="t-label">Excel workbook (.xlsx), up to 1 MB and 2,000 customers.</span></span>${choose}`, ' is-error')}</div>
    <details><summary class="t-strong" style="cursor:pointer">What the file must look like</summary><div class="stack" style="padding-top:var(--s-3)"><p class="t-body">One sheet named <strong>Customer Master</strong>. Row 1 holds these 11 headings, each once. Capitals and spaces around a heading do not matter, and the columns can be in any order. "Customer Short Name" is accepted in place of "Customer Code". Every heading must be there, even when its cells are empty; only Customer Code and Customer Name need a value. A column of your own, with its own heading, is ignored. A column with data and no heading is not accepted. Every other row is one customer.</p>
      <div class="table-wrap"><table class="table"><caption class="sr-only">The 11 headings of the file</caption><thead><tr><th scope="col">Heading</th><th scope="col">What it holds</th><th scope="col">Value required</th></tr></thead><tbody>${HEADINGS.map((h) => `<tr><th scope="row" class="t-mono" style="text-transform:none;letter-spacing:0;font-size:var(--fs-body);color:var(--ink);background:none">${h[0]}</th><td>${h[1]}</td><td>${h[2]}</td></tr>`).join('')}</tbody></table></div>
      <div class="row"><button class="btn btn-secondary" type="button">${icon('download', 18)} Download the current list</button><button class="btn btn-secondary" type="button">${icon('download', 18)} Download the blank template</button></div></div></details></div>
    <div class="card-foot"><a class="btn btn-secondary" href="SCR-12.html#state=cr04">Cancel</a><span class="spacer"></span><button class="btn btn-primary" type="button" data-show="upload badfile toobig expired error" disabled aria-describedby="why-pv" hidden>${icon('search', 18)} Preview import</button><button class="btn btn-primary" type="button" data-show="chosen" hidden>${icon('search', 18)} Preview import</button><button class="btn btn-primary" type="button" data-show="reading" disabled aria-busy="true" hidden>${icon('loader', 18)} Checking the file</button><span class="t-label t-muted" id="why-pv" data-show="upload badfile toobig expired error" hidden>Choose a file first.</span></div></section></div>`;
  const reading = `<div data-show="reading" hidden aria-busy="true"><p class="sr-only" role="status">Checking example-customers.xlsx. This can take a few seconds.</p>${notice('info', 'info', '<strong>Checking the file.</strong><span>Nothing is saved while the file is checked.</span>')}<div class="card" style="margin-top:var(--s-4)">${skeletonRows(4, 4)}</div></div>`;
  const notices = `<div data-show="expired" hidden>${notice('info', 'clock', '<strong>This preview has expired.</strong><span>Previews are kept for 30 minutes and then discarded, so customer details do not stay in the portal. Nothing was changed. Choose the file again to check it.</span>', 'status')}</div>
   <div data-show="error" hidden>${notice('danger', 'xc', '<strong>We could not check the file.</strong><span>Check your connection and try again. Nothing was changed.</span>', 'alert')}</div>
   <div data-show="failed" hidden>${notice('danger', 'xc', '<strong>We could not finish the import.</strong><span>Check your connection and try again. Importing the good rows is all or nothing. If the first try did go through, pressing Import again shows its result and does not apply it twice. Your preview is kept for 30 minutes.</span>', 'alert')}</div>
   <div data-show="changed" hidden>${notice('warn', 'alert', '<strong>The file or the data changed since the preview.</strong><span>Nothing was changed. A customer may have been edited, added or deleted since you previewed, so the import would now clear or remove more than the preview showed. Preview the file again to see what it would do now.</span>', 'alert')}</div>
   <div data-show="nothing" hidden>${notice('info', 'info', '<strong>Nothing to import.</strong><span>Every row already matches the portal, so there is nothing to add or change. Nothing was changed.</span>', 'status')}</div>`;
  const nothing = `<div data-show="nothing" hidden class="stack-lg"><div class="import-tiles">${[['Rows in the file', 12], ['To add', 0], ['To update', 0], ['No change', 12], ['Problem rows, skipped', 0]].map((t) => `<div class="card stat"><span class="t-label t-muted">${t[0]}</span><span class="fig">${t[1]}</span></div>`).join('')}</div><div class="row"><a class="btn btn-primary" href="SCR-12.html#state=cr04">Back to customers</a><a class="btn btn-secondary" href="#state=upload">${icon('upload', 18)} Choose another file</a></div></div>`;
  /* Whole-file refusals under BR-091 as adopted in DL-624 (1): a required heading missing, a heading twice (the synonym counts as Customer Code), a column without a heading that holds data. Extra headed columns are never a refusal: they are ignored and named in the preview. */
  const chipList = (bad) => `<ul class="heading-chips">${HEADINGS.map((h) => `<li${bad.includes(h[0]) ? ' class="is-bad"' : ''}>${h[0]}</li>`).join('')}</ul>`;
  const rejNote = (show, msg) => `<div data-show="${show}" hidden>${notice('danger', 'xc', `<strong>This file cannot be imported.</strong><span>${msg}</span>`, 'alert')}</div>`;
  const rejected = `<div data-show="rejected rejdup rejnohead" hidden class="stack-lg">${rejNote('rejected', 'Row 1 of the sheet "Customer Master" has no column headed "Mobile". All 11 headings of the template must be in row 1, in any order. No customer was read and nothing was changed.')}${rejNote('rejdup', 'Row 1 has both "Customer Code" and "Customer Short Name". They mean the same column, so the portal cannot tell which one to read. Keep one of them. No customer was read and nothing was changed.')}${rejNote('rejnohead', 'Column L holds data but has no heading in row 1. Give it a heading (the portal then ignores the column) or delete it. No customer was read and nothing was changed.')}
   <section class="card" aria-labelledby="rj-t"><div class="card-head"><h2 id="rj-t" class="t-sub">What does not match</h2></div><div class="card-body stack">
    <div data-show="rejected" hidden class="stack">
     <div class="stack-sm"><h3 class="t-body t-strong">In the template, not in your file (1)</h3><ul class="heading-chips"><li class="is-bad">Mobile</li></ul></div>
     <div class="stack-sm"><h3 class="t-body t-strong">In your file, not in the template (2). These are ignored.</h3><ul class="heading-chips"><li>Mobile No.</li><li>Remarks</li></ul></div>
     <p class="t-body">"Mobile No." may be the "Mobile" column renamed. Rename it back and choose the file again. Capitals and spaces around a heading do not matter, and the columns can be in any order. A missing column is never read as empty cells, so a file with a column lost can never clear the data of your customers.</p></div>
    <div data-show="rejdup" hidden class="stack">
     <div class="stack-sm"><h3 class="t-body t-strong">Headings that mean the same column (1 pair)</h3><ul class="heading-chips"><li class="is-bad">Customer Code</li><li class="is-bad">Customer Short Name</li></ul></div>
     <p class="t-body">The portal accepts "Customer Short Name" in place of "Customer Code", but not both. Delete one of the two columns, or rename one, and choose the file again. A heading that appears twice in any other way is refused for the same reason.</p></div>
    <div data-show="rejnohead" hidden class="stack">
     <div class="stack-sm"><h3 class="t-body t-strong">Columns without a heading that hold data (1)</h3><ul class="heading-chips"><li class="is-bad">Column L</li></ul></div>
     <p class="t-body">A column with data and no heading could be a column whose heading was lost, so it is not guessed at. A column with its own heading that is not in the template is fine: it is ignored.</p></div>
    <div class="stack-sm"><h3 class="t-body t-strong">The 11 headings, in the template</h3><div data-show="rejected" hidden>${chipList(['Mobile'])}</div><div data-show="rejdup" hidden>${chipList(['Customer Code'])}</div><div data-show="rejnohead" hidden>${chipList([])}</div></div></div>
    <div class="card-foot"><a class="btn btn-primary" href="#state=upload">${icon('folder', 18)} Choose another file</a><button class="btn btn-secondary" type="button">${icon('download', 18)} Download the blank template</button></div></section></div>`;
  const ackId = 'ack';
  const bar = (show, inner, hide = '') => `<div class="actionbar" role="region" aria-label="Import actions" data-show="${show}"${hide ? ` data-hide="${hide}"` : ''} hidden>${inner}</div>`;
  const risky = () => `<div class="stack-xs" style="flex:1 1 320px"><label class="check" for="${ackId}"><input type="checkbox" id="${ackId}" data-ack="go-btn"><span>I have checked the ${clearCount} fields and ${phoneRemoved} phone numbers that will be cleared or removed.</span></label><span class="t-label t-muted" id="go-why" style="padding-left:28px">Tick the box to continue.</span></div><a class="btn btn-secondary" href="#state=upload">Cancel import</a><button class="btn btn-primary" id="go-btn" type="button" disabled aria-describedby="go-why">${icon('upload', 18)} Import ${ADD.length + UPD.length} customers</button>`;
  const bars = bar('padd pupdate pprob psame failed', `${risky()}`, 'confirming')
    + bar('changed', `<span class="t-label t-muted">This preview is out of date, so Import is not available.</span><span class="spacer"></span><a class="btn btn-secondary" href="#state=upload">Cancel import</a><a class="btn btn-primary" href="#state=chosen">${icon('search', 18)} Preview again</a>`)
    + bar('confirming', `<span class="t-label t-muted" role="status">Importing ${ADD.length + UPD.length} customers. Please wait.</span><span class="spacer"></span><button class="btn btn-secondary" type="button" disabled>Cancel import</button><button class="btn btn-primary" type="button" disabled aria-busy="true">${icon('loader', 18)} Importing</button>`);
  const pw = dlg('ppw', 'Confirm the import with your password', 'lock', `<p class="t-body">This import clears ${clearCount} fields and removes ${phoneRemoved} phone numbers. Enter your password to continue.</p><p class="t-label t-muted">Shown only if the delivery lead chooses option B of Q-47. Today the screen is drawn without this step (ASSUMPTION-91).</p>${field({ id: 'pw', label: 'Your password', type: 'password', value: '', extra: 'autocomplete="current-password"' })}`, `<a class="btn btn-secondary" href="#state=pupdate">Cancel</a><button class="btn btn-primary" type="button">${icon('lock', 18)} Import ${ADD.length + UPD.length} customers</button>`);
  const stepsHtml = `<div data-show="upload chosen reading badfile toobig expired error rejected rejdup rejnohead" hidden>${steps(1)}</div><div data-show="${PREV} nothing" hidden>${steps(2)}</div><div data-show="done partial replayed" hidden>${steps(3)}</div>`;
  const head = `<div class="page-head"><div class="stack-sm">${crumbs([['Customers', 'SCR-12.html#state=cr04'], ['Import from Excel']])}<h1 class="t-heading">Import customers from Excel</h1><p class="t-body t-muted">Add new customers and update known ones from your customer list. Nothing is saved until you confirm.</p></div></div>`;
  const main = `<main class="page" id="main">${head}${stepsHtml}${notices}${how}${fileCard}${reading}${rejected}${nothing}${previewBlock()}${resultBlock('done')}${resultBlock('partial')}${pw}
   ${reviewNote(`<strong>Change request CR-04 (customer master), built from G8 with H1; nothing is built before G8.</strong> Admin only (D-CR04-9): a Lead or an Engineer gets <a href="SCR-26.html">SCR-26</a> and the server refuses the request. <strong>Labelled assumptions, drawn as stated:</strong> no password at Confirm (Q-47, ASSUMPTION-91; the password step is drawn as the state "If Q-47 is B"); the way back from a wrong import is option B of the combined question of DL-624 (7), drawn as "Keep a copy first" before Confirm and "If this import was wrong" on the result, with the audit naming fields only (Q-43); the problem row for a taken name names the other customer's short name (Q-45, ASSUMPTION-86); a code that matches a deleted customer is a problem row (Q-46, ASSUMPTION-90); the limits are 1 MB and 2,000 rows (DL-624 (5), Q-49, ASSUMPTION-87). <strong>The tick box before Import is a design proposal</strong> (UXQ-2): it shows only when the preview clears a field or removes a phone number. The files are made by the portal; their size, the 30-minute preview and the all-or-nothing write are the architect's. All data is invented; the real customer list was not opened.`)}
  </main>`;
  const html = main.replace('</main>', `${bars}</main>`);
  return page({ id: 'SCR-28', file: 'SCR-28.html', name: 'Customer import (CR-04)', title: 'Import customers from Excel', desc: 'Add and update customers from an Excel list, with a preview before anything is saved.', role: 'admin', active: 'customers', states: ['upload:Choose file', 'chosen:File chosen', 'reading:Checking the file', 'pupdate:Preview: to update', 'padd:Preview: to add', 'pprob:Preview: problems', 'psame:Preview: no change', 'ppw:If Q-47 is B: password', 'confirming:Importing', 'failed:Import failed', 'changed:Preview out of date (409)', 'replayed:Result shown again', 'done:Result: done', 'partial:Result: some skipped', 'rejected:File rejected: heading missing', 'rejdup:File rejected: heading twice', 'rejnohead:File rejected: unnamed column', 'badfile:File rejected: type', 'toobig:File rejected: over 1 MB', 'nothing:Nothing to import', 'expired:Preview expired', 'error:Could not check'], bases: 'ppw=pupdate,confirming=pupdate,failed=pupdate,changed=pupdate', roleLabel: 'Admin', release: 'H1 (from G8)', frs: 'FR-129 to 134 (CR-04)', body: html });
}

module.exports = { scr27, scr28 };
