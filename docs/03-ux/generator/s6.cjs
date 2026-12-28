'use strict';
/* CR-04 (customer master, 2026-12-07; DL-622). Since DL-734 (2026-12-12) it is prepared early on draft branches and nothing merges before G8; since DL-737 no developer
   starts until the delivery lead has confirmed these screens. Version 0.43 follows DL-735 to DL-741 (download first, one Email, password at Confirm, bring a deleted
   customer back, the file's spelling of the Code, the exact workbook format of DL-738).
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
const EXSPRING = { code: 'EXSPRING', name: 'Example Springs Ltd', type: 'Primary', addr: 'Unit 9, Example Park', state: 'Example State', pin: '123461', country: 'India', phones: ['00000 00081'], email: '', gstin: '00EEEEE4444E1', own: { 1: '3.40', 4: '9.90' } };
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
  return `<section class="card" aria-labelledby="${px}rt"><div class="card-head"><h2 id="${px}rt" class="t-sub">Rates for this customer</h2>${!edit && !Object.keys(own).length ? badge('neutral', 'All default') : ''}<span class="spacer"></span><span class="t-label t-muted">${edit ? 'Percent rates are typed as plain numbers: 12 means 12%, 12.5 means 12.5%' : (differ ? `${differ} ${differ === 1 ? 'rate differs' : 'rates differ'} from the defaults` : 'Every rate is at its default')}</span></div>
   <div class="table-wrap"><table class="table"><caption class="sr-only">Rates for ${esc(name)}</caption><thead><tr><th scope="col">Rate</th><th scope="col" class="num">Default</th><th scope="col">This customer</th><th scope="col">Status</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

/* ---------- SCR-27 view mode ---------- */
function viewBlock(c, show, { noticeHtml = '', sub }) {
  const v = (x, mono) => (x ? (mono ? `<span class="t-mono">${esc(x)}</span>` : esc(x)) : '<span class="is-empty">Not entered</span>');
  const px = 'v' + c.code.toLowerCase() + '-' + show.split(' ')[0] + '-';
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
    ${short}${name}${f('type', 'Customer type', o.type, { hint: 'Any text, for example Primary.' })}${addr}${f('state', 'State', o.state)}${f('pin', 'Pincode', o.pin)}${f('country', 'Country', o.country)}${f('email', 'E-mail', o.email, { type: 'email', hint: 'One address. It is the Email column of your Excel list.' })}${f('gstin', 'GSTIN', o.gstin, { attrs: 'autocapitalize="characters"', hint: '15 characters. It is saved in capital letters.' })}</div></section>`;
}
function phoneEdit(px, o) {
  const atMax = (o.rows || []).filter((r) => !r.removed).length >= 10;
  const rows = (o.rows || []).map((r, i) => {
    const n = i + 1;
    if (r.removed) return `<li class="phone-removed">${icon('minus', 16)}<span>Phone number ${n}, ${num(r.v)}, will be removed when you save.</span><button class="btn btn-secondary" type="button">${icon('undo', 16)} Undo<span class="sr-only"> removing phone number ${n}</span></button></li>`;
    const eid = r.err ? `${px}p${n}-e` : '';
    const hint = r.warn ? warnHint(r.warn) : '';
    return `<li class="phone-edit"><div class="field"><label class="field-label" for="${px}p${n}">Phone number ${n}${r.isNew ? ' <span class="badge badge-info">New</span>' : ''}</label><input class="input${r.err ? ' is-error' : ''}" id="${px}p${n}" name="${px}p${n}" type="text" inputmode="tel" autocomplete="off" value="${esc(r.v)}"${r.err ? ` aria-invalid="true" aria-describedby="${eid}"` : (hint ? ` aria-describedby="${px}p${n}-h"` : '')}>${hint ? `<span class="field-hint" id="${px}p${n}-h">${hint}</span>` : ''}${r.err ? `<span class="field-error" id="${eid}">${icon('alertc', 14)}<span>${r.err}</span></span>` : ''}</div><button class="btn btn-secondary btn-icon" type="button" aria-label="Remove phone number ${n}">${icon('trash', 18)}</button></li>`;
  }).join('');
  const kept = (o.rows || []).filter((r) => !r.removed).length;
  return `<section class="card" aria-labelledby="${px}pt"><div class="card-head"><h2 id="${px}pt" class="t-sub">Phone numbers</h2>${badge('neutral', String(kept))}<span class="spacer"></span><span class="t-label t-muted">Up to 10 phone numbers. They are the Mobile column of your Excel list. Nothing is saved until you save the customer.</span></div><div class="card-body stack">
    ${rows ? `<ul class="phone-list">${rows}</ul>` : '<p class="t-body" style="color:var(--ink-3)">No phone numbers yet.</p>'}
    <div class="row">${atMax ? `<button class="btn btn-secondary" type="button" disabled aria-describedby="${px}pmax">${icon('plus', 18)} Add phone number</button><span class="t-label t-muted" id="${px}pmax">A customer can have up to 10 phone numbers.</span>` : `<button class="btn btn-secondary" type="button">${icon('plus', 18)} Add phone number</button>`}</div></div></section>`;
}

const SUMMARY_ERR = (items) => notice('danger', 'xc', `<strong>${items.length} ${items.length === 1 ? 'thing needs' : 'things need'} fixing.</strong><ul style="padding-left:var(--s-4);list-style:disc;display:flex;flex-direction:column;gap:var(--s-1)">${items.map((i) => `<li><a href="#${i[0]}">${i[1]}</a></li>`).join('')}</ul>`, 'alert');

function scr27() {
  const P = EXPUMP;
  const savedNote = `<div data-show="saved" hidden>${notice('success', 'checkc', `<strong>${esc(P.name)} was saved.</strong>`, 'status')}</div>`;
  const addedNote = notice('success', 'checkc', `<strong>${esc(EXGEAR.name)} was added. Every rate starts at the current default. The change is in the audit log.</strong>`, 'status');
  const importedNote = notice('info', 'info', '<strong>Added by an import on 12/12/2026 at 14:30.</strong><span>Every rate is at the current default, so estimates for this customer use the default rates until you set its own below. An import never sets rates.</span>', 'status');
  const restoredNote = notice('info', 'info', '<strong>Brought back by an import on 12/12/2026 at 14:30.</strong><span>This customer had been deleted. Its details now come from the file. Its rates are as they were before it was deleted. The change is in the audit log.</span>', 'status');
  const views = viewBlock(P, 'view saved', { sub: '3 rates differ from the defaults.', noticeHtml: savedNote })
    + viewBlock(EXGEAR, 'imported', { sub: 'Every rate is at its default.', noticeHtml: importedNote })
    + viewBlock(EXSPRING, 'restored', { sub: '2 rates differ from the defaults.', noticeHtml: restoredNote })
    + viewBlock(EXCAST, 'minimal', { sub: 'Every rate is at its default.' })
    + viewBlock(EXGEAR, 'added', { sub: 'Every rate is at its default.', noticeHtml: addedNote });

  const base = { code: 'EXPUMP', name: P.name, type: P.type, addr: P.addr, state: P.state, pin: P.pin, country: P.country, email: P.email, gstin: P.gstin };
  const ph = (n) => ({ v: n });
  const variants = [
    { show: 'edit reset saveerr', px: 'e-', d: base, p: { rows: P.phones.map(ph) } },
    { show: 'phones leave', px: 'ph-', d: base, p: { rows: [ph('00000 00001'), { v: '00000 00002', removed: true }, { v: '00000 00003', isNew: true }] } },
    { show: 'warn', px: 'w-', d: { ...base, pin: '12345', country: '123456', gstin: '00AAAAA0000A1', warn: { pin: 'This is not 6 digits. It will be saved as typed.', country: 'This is only digits. Check that it is a country and not a pincode. It will be saved as typed.', gstin: 'This is not 15 characters in the GSTIN format. It will be saved as typed.' } }, p: { rows: [ph('00000 00001'), { v: '00000 00002 00000 00003 00000', warn: 'This has more than 15 digits, so it may be two numbers run together. It will be saved as typed.' }] } },
    { show: 'error', px: 'x-', d: { ...base, code: 'EXVALVE', email: 'info@example.com; sales@example.com', err: { code: 'A customer with this short name already exists.', email: 'Enter one e-mail address. A customer has one.' } }, p: { rows: [ph('00000 00001'), { v: '00000 00002 00000 00003 00000 00004', err: 'Use 30 characters or fewer.' }] } },
    { show: 'codechange', px: 'c-', d: { ...base, code: 'EXPUMP2' }, p: { rows: P.phones.map(ph) } },
    { show: 'codecase', px: 'k-', d: { ...base, code: 'ExPump' }, p: { rows: P.phones.map(ph) } },
    { show: 'phonesmax', px: 'm-', d: base, p: { rows: Array.from({ length: 10 }, (_, i) => ph('00000 000' + (60 + i))) } },
    { show: 'new', px: 'n-', d: { code: '', name: '', type: '', addr: '', state: '', pin: '', country: '', email: '', gstin: '' }, p: { rows: [] } },
  ];
  const forms = variants.map((v) => `<div data-show="${v.show}" hidden class="stack-lg">${detailsEdit(v.px, v.d)}${phoneEdit(v.px, v.p)}</div>`).join('');
  const errBox = `<div data-show="error" hidden>${SUMMARY_ERR([['x-code', 'A customer with this short name already exists.'], ['x-email', 'Enter one e-mail address. A customer has one.'], ['x-p2', 'Phone number 2: use 30 characters or fewer.']])}</div>`;
  const saveErr = `<div data-show="saveerr" hidden>${notice('danger', 'xc', '<strong>We could not save the changes.</strong><span>Check your connection and try again. What you typed is still in the form.</span>', 'alert')}</div>`;
  const editHead = `<div data-show="edit phones warn error codechange codecase phonesmax saveerr reset" hidden class="page-head"><div class="stack-sm">${crumbs([['Customers', 'SCR-12.html#state=cr04'], [esc(P.name)]])}<div class="row"><h1 class="t-heading">${esc(P.name)}</h1><span class="badge badge-neutral t-mono" title="Short name">${P.code}</span>${badge('info', 'Editing', 'edit')}</div><p class="t-body t-muted">3 rates differ from the defaults.</p></div><div class="row"><a class="btn btn-secondary" href="#state=reset">${icon('undo', 18)} Reset to defaults</a></div></div>`;
  const newHead = `<div data-show="new" hidden class="page-head"><div class="stack-sm">${crumbs([['Customers', 'SCR-12.html#state=cr04'], ['New customer']])}<h1 class="t-heading">New customer</h1><p class="t-body t-muted">Only Short name and Customer name are required. All rates start at the current defaults.</p></div></div>`;
  const ratesEdit = `<div data-show="edit phones warn error codechange codecase phonesmax saveerr reset new" hidden>${ratesCard('re-', OWN, true, P.name)}</div>`;
  const bar = (cls, status, primary, cancelHref, show) => `<div class="actionbar ${cls}" role="region" aria-label="Customer actions" data-show="${show}" hidden><span class="t-label t-muted" role="status">${status}</span><span class="spacer"></span><a class="btn btn-secondary" href="${cancelHref}">Cancel</a><button class="btn btn-primary" type="submit">${icon('save', 18)} ${primary}</button></div>`;
  const bars = bar('', 'Nothing changed yet.', 'Save customer', '#state=view', 'edit reset saveerr') + bar('', 'You have unsaved changes.', 'Save customer', '#state=view', 'phones leave warn error codechange codecase phonesmax') + bar('', 'Not saved yet.', 'Add customer', 'SCR-12.html#state=cr04', 'new');
  const rname = P.name;
  const resetDlg = dlg('reset', `Reset ${rname} to defaults?`, 'undo', `<p class="t-body">All 15 rates return to the current Process master values. The 3 values this customer has now are replaced:</p><ul class="stack-sm" style="list-style:disc;padding-left:var(--s-5)"><li>${PROC[0][0]}: 0.50 to ${fmt(PROC[0][2])}</li><li>${PROC[2][0]}: 2.50 to ${fmt(PROC[2][2])}</li><li>${PROC[7][0]}: 1.05 to ${fmt(PROC[7][2])}</li></ul><p class="t-body">A rate value you have typed on this page and not yet saved is replaced too. The customer details and phone numbers stay as typed. Approved estimates are not affected.</p>`, `<a class="btn btn-secondary" href="#state=edit" data-autofocus>Keep current rates</a><button class="btn btn-primary" type="button">${icon('undo', 18)} Reset to defaults</button>`, { role: 'alertdialog' });
  const leaveDlg = dlg('leave', 'Leave without saving?', 'alert', `<p class="t-body">You have unsaved changes to ${esc(P.name)}. If you leave now, they are lost.</p>`, `<a class="btn btn-secondary" href="#state=phones" data-autofocus>Keep editing</a><a class="btn btn-danger" href="SCR-12.html#state=cr04">Leave without saving</a>`, { role: 'alertdialog' });
  const codeDlg = dlg('codechange', 'Change the short name from EXPUMP to EXPUMP2?', 'edit', `<p class="t-body">Excel file names made after this start with EXPUMP2. A later import whose file still says EXPUMP adds a new customer; it does not update this one.</p>`, `<a class="btn btn-secondary" href="#state=edit" data-autofocus>Keep editing</a><button class="btn btn-primary" type="button">Change short name</button>`);
  const caseDlg = dlg('codecase', 'Change the short name from EXPUMP to ExPump?', 'edit', `<p class="t-body">Only the capital letters change. It is the same short name, so an import still finds this customer. Excel file names made after this start with ExPump; earlier files keep EXPUMP.</p>`, `<a class="btn btn-secondary" href="#state=edit" data-autofocus>Keep editing</a><button class="btn btn-primary" type="button">Change short name</button>`);
  const main = `<main class="page" id="main">
   ${views}
   ${editHead}${newHead}
   ${errBox}${saveErr}
   <form class="stack-lg" aria-label="Customer" novalidate onsubmit="return false">${forms}${ratesEdit}</form>
   <div data-show="loading" hidden class="card" aria-busy="true"><p class="sr-only" role="status">Loading customer</p><div style="padding:var(--s-5)" class="stack"><span class="skeleton sk-line" style="width:40%;height:36px"></span>${skeletonRows(4, 3)}</div></div>
   <div data-show="loaderr" hidden class="card">${emptyState({ ic: 'alert', title: 'We could not load this customer', text: 'Check your connection and try again. If you just saved or reset this customer, that change was kept.', action: '<button class="btn btn-secondary" type="button">' + icon('undo', 18) + ' Try again</button>' })}</div>
   ${codeDlg}${caseDlg}${resetDlg}${leaveDlg}
   ${reviewNote(`<strong>Change request CR-04 (customer master). Prepared early on a draft branch (DL-734); nothing merges before G8, and no developer starts until the delivery lead confirms these screens (DL-737).</strong> This page replaces the "Edit customer" and "New customer" states of <a href="SCR-12.html">SCR-12</a>. It opens read-only; <strong>Edit customer</strong> (or the pencil on the list) opens the form. Only Short name and Customer name are required (D-CR04-7); Customer type is free text (D-CR04-8). <strong>Answered:</strong> one e-mail address (DL-736); a customer deleted by hand can be brought back by an import, with its rates as they were (DL-740, state "Brought back by import"); a capitals-only change of the Short name is allowed and keeps the customer (DL-741, state "Short name, capitals only"); a customer made by an import has every rate at its default (TR-016, state "Added by import"); the audit names fields only, no values (DL-735). <strong>Still labelled assumptions, drawn as stated:</strong> the screen says "Short name", and "Customer Code" is the Excel heading only (Q-50, ASSUMPTION-93); the limits are the proposed ones (Q-49, ASSUMPTION-87). A warning never blocks Save (BR-089, BR-092; the four warnings of the import, W01 to W04, are the four on the "Warnings on the form" state). Phone numbers are saved with the customer, in one step. A Lead and an Engineer cannot open this page: <a href="SCR-26.html">SCR-26</a>. All data is invented.`)}
   <div style="height:var(--s-3)"></div>
  </main>
  ${''}`;
  /* The sticky bars sit after main so that they stay at the bottom of the viewport. */
  const html = main.replace('</main>', `${bars}</main>`);
  return page({ id: 'SCR-27', file: 'SCR-27.html', name: 'Customer page (CR-04)', title: 'Customer details', desc: 'See and edit all the details, phone numbers and rates of one customer.', role: 'admin', active: 'customers', states: ['view:Customer page', 'imported:Added by import (all default rates)', 'restored:Brought back by import', 'edit:Edit customer', 'phones:Phone numbers edited', 'phonesmax:10 phone numbers', 'warn:Warnings on the form (W01 to W04)', 'error:Errors on save', 'codechange:Short name change', 'codecase:Short name (capitals only)', 'leave:Leave guard', 'saveerr:Save failed', 'reset:Reset dialog', 'saved:Saved', 'new:New customer', 'added:Customer added', 'minimal:Only required fields', 'loading', 'loaderr:Could not load'], roleLabel: 'Admin', release: 'CR-04 (draft, for review)', frs: 'FR-123 to 128, 135 (CR-04)', body: html });
}

/* ============================== SCR-28 Customer import ============================== */
/* The file format is the one of record in DL-738: one sheet "Customer Master", columns A to K, the headings below in this order. */
const FILE = 'Customer-Master-2026-12-12-1430.xlsx';
const HEADINGS = [
  ['S.No', 'A row number. It is ignored.', 'No'], ['Customer Code', 'The Short name. It finds the customer: a known code updates it, a new code adds one, and the code of a deleted customer brings it back. Capital letters do not matter; the file\'s spelling is kept.', 'Yes'], ['Customer Name', 'The name.', 'Yes'],
  ['Customer Type', 'Any text.', 'No'], ['Address', 'The address.', 'No'], ['State', 'Any text.', 'No'], ['Pincode', 'Stored as text, so a leading zero is kept.', 'No'], ['Country', 'Any text.', 'No'],
  ['Mobile', 'One or more phone numbers. Separate them with a comma, a semicolon, a slash or a line break.', 'No'], ['Email', 'One e-mail address. A cell with more than one address is a problem row.', 'No'], ['GSTIN', 'Saved in capital letters.', 'No'],
];
/* The four warnings of the closed list (W01 to W04), in the words of ux-spec 0.11.8. */
const WTEXT = {
  W01: 'GSTIN is not 15 characters or not in the GSTIN format. It is imported as typed.',
  W02: 'Pincode is not 6 digits. It is imported as typed.',
  W03: 'Country is only digits (123456). Check that it is a country and not a pincode. It is imported as typed.',
  W04: "Mobile has a number with more than 15 digits or a letter. It may be two numbers run together. It is imported as one number: fix it on the customer's page.",
};
const WARNS = [
  { row: 3, code: 'EXFORGE', group: 'To add', id: 'W03', col: 'Country' },
  { row: 4, code: 'EXTOOLS', group: 'To add', id: 'W01', col: 'GSTIN' },
  { row: 5, code: 'EXCAST', group: 'To add', id: 'W04', col: 'Mobile' },
  { row: 8, code: 'EXPUMP', group: 'To update', id: 'W02', col: 'Pincode' },
  { row: 12, code: 'EXSPRING', group: 'To restore', id: 'W01', col: 'GSTIN' },
];
const warnOf = (code) => WARNS.filter((w) => w.code === code);
const ADD = [
  { row: 2, code: 'EXGEAR', name: 'Example Gears Pvt Ltd', type: 'Primary', loc: 'Example State, 123457, India', phones: ['00000 00041'], email: 'orders@example.com', gstin: '00CCCCC2222C1Z2' },
  { row: 3, code: 'EXFORGE', name: 'Example Forge Works', type: 'Primary', loc: 'Example State, 123458, 123456', phones: [], email: '', gstin: '' },
  { row: 4, code: 'EXTOOLS', name: 'Example Tools Ltd', type: 'General-Customer', loc: 'Example State, 123459, India', phones: ['00000 00051', '00000 00052'], email: 'info@example.org', gstin: '00DDDDD3333D1' },
  { row: 5, code: 'EXCAST', name: 'Example Castings', type: '', loc: '', phones: ['00000 00091 00000 00092'], email: '', gstin: '' },
  { row: 6, code: 'EXMILL', name: 'Example Mills Pvt Ltd', type: 'Others', loc: 'Example State, 123460, India', phones: ['00000 00061'], email: 'info@example.com', gstin: '' },
];
const UPD = [
  { row: 7, code: 'EXVALVE', name: 'Example Valves Ltd', changes: [{ f: 'Address', now: 'Plot 3, Example Road', next: 'Plot 4, Example Road' }, { f: 'E-mail', now: 'sales@example.com', clear: true }], ph: { now: ['00000 00021', '00000 00022'], next: [], removed: ['00000 00021', '00000 00022'], added: [] } },
  { row: 8, code: 'EXPUMP', name: 'Example Pumps Pvt Ltd', changes: [{ f: 'Customer type', now: 'Primary', next: 'General-Customer' }, { f: 'State', now: 'Example State', next: 'Other Example State' }, { f: 'Pincode', now: '123456', next: '12345' }], ph: { now: ['00000 00001', '00000 00002'], next: ['00000 00001', '00000 00002', '00000 00003'], removed: [], added: ['00000 00003'] } },
  { row: 9, code: 'EXBOLT', name: 'Example Bolts Co', changes: [{ f: 'Address', now: 'Unit 2, Example Park', clear: true }, { f: 'GSTIN', now: '00BBBBB1111B1Z1', clear: true }], ph: { now: ['00000 00031'], next: ['00000 00032'], removed: ['00000 00031'], added: ['00000 00032'] } },
  { row: 10, code: 'EXPRESS', name: 'Example Press Tools', changes: [{ f: 'Customer name', now: 'Example Press Tools', next: 'Example Press Tools Pvt Ltd' }], ph: null },
  { row: 11, code: 'EXDRILL', name: 'Example Drills Ltd', changes: [{ f: 'Short name', sub: 'Customer Code in your file', now: 'EXDRILL', next: 'ExDrill', spell: true }], ph: null },
];
/* DL-740: the code of a deleted customer brings it back, with its rates as they were. DL-741: the same spelling rule inside this group. */
const REST = [
  { row: 12, code: 'EXSPRING', name: 'Example Springs Ltd', rates: 2, changes: [{ f: 'Address', now: 'Unit 7, Example Park', next: 'Unit 9, Example Park' }, { f: 'E-mail', now: 'info@example.net', clear: true }, { f: 'GSTIN', now: '00EEEEE4444E1Z4', next: '00EEEEE4444E1' }], ph: { now: ['00000 00081', '00000 00082'], next: ['00000 00081'], removed: ['00000 00082'], added: [] } },
  { row: 13, code: 'EXLATHE', name: 'Example Lathes Pvt Ltd', rates: 0, changes: [{ f: 'Short name', sub: 'Customer Code in your file', now: 'EXLATHE', next: 'ExLathe', spell: true }, { f: 'Customer type', now: 'Primary', next: 'General-Customer' }], ph: null },
];
const PROB = [
  { row: 16, code: '', name: 'Example Seals Ltd', why: ['Customer Code is empty.'] },
  { row: 17, code: 'EXOTHER', name: 'Example Pumps Pvt Ltd', why: ['The name is already used by the customer with short name EXPUMP.'] },
  { row: 18, code: 'EXRELAY', name: 'Example Relays Ltd', why: ['Email has more than one e-mail address ("sales@example.com; stores@example.com"). One e-mail address per customer. Keep one address in the cell.'] },
  { row: 19, code: 'exnut', name: 'Example Nuts Co', why: ['This Customer Code is also on row 20, as EXNUT. Capital letters do not make a different code. Both rows are skipped.'] },
  { row: 20, code: 'EXNUT', name: 'Example Nuts Ltd', why: ['This Customer Code is also on row 19, as exnut. Capital letters do not make a different code. Both rows are skipped.'] },
  { row: 21, code: 'EXOLD', name: 'Example Pumps Pvt Ltd', why: ['The name is already used by the customer with short name EXPUMP, so this deleted customer is not brought back.'] },
];
const SAME = [{ row: 14, code: 'EXDIE', name: 'Example Dies Ltd' }, { row: 15, code: 'EXHONE', name: 'Example Hones Ltd' }];
const ROWS = ADD.length + UPD.length + REST.length + SAME.length + PROB.length;
const CHANGING = UPD.concat(REST);
const clearCount = CHANGING.reduce((s, u) => s + u.changes.filter((c) => c.clear).length, 0);
const clearRows = CHANGING.filter((u) => u.changes.some((c) => c.clear)).length;
const phoneRemoved = CHANGING.reduce((s, u) => s + (u.ph ? u.ph.removed.length : 0), 0);
const phoneRows = CHANGING.filter((u) => u.ph && u.ph.removed.length).length;
const spellCount = CHANGING.filter((u) => u.changes.some((c) => c.spell)).length;
const nWarn = WARNS.length;
const nSave = ADD.length + UPD.length + REST.length;

const steps = (cur) => `<ol class="import-steps" aria-label="Import steps">${['Choose the file', 'Check the preview', 'Result'].map((s, i) => `<li><span class="step${i + 1 === cur ? ' is-current' : ''}"${i + 1 === cur ? ' aria-current="step"' : ''}><span class="t-mono">${i + 1}</span> ${s}</span></li>`).join('')}</ol>`;
const dash = '<span class="t-muted">Not entered</span>';
const phoneCell = (a) => (a.length ? `<ul class="cell-list">${a.map((p) => `<li>${num(p)}</li>`).join('')}</ul>` : dash);
const thRow = 'style="text-transform:none;letter-spacing:0;font-size:var(--fs-body);color:var(--ink);background:none"';
const dlBtn = (label = 'Download the current list') => `<button class="btn btn-secondary" type="button">${icon('download', 18)} ${label}</button>`;

function addTable() {
  const rows = ADD.map((a) => `<tr><td class="num">${a.row}</td><td class="t-mono t-strong">${a.code}</td><td><span class="t-strong">${esc(a.name)}</span><div class="t-label t-muted">${a.type ? esc(a.type) : 'No type'}</div></td><td><div class="stack-xs">${phoneCell(a.phones)}<span>${a.email ? esc(a.email) : ''}</span></div></td><td>${a.loc ? esc(a.loc) : dash}</td><td class="t-mono">${a.gstin ? esc(a.gstin) : dash}</td></tr>${warnOf(a.code).map((w) => `<tr class="row-note"><td></td><td colspan="5">${notice('warn', 'alert', `<span><strong>Warning, row ${a.row}, ${a.code}.</strong> ${WTEXT[w.id]}</span>`)}</td></tr>`).join('')}`).join('');
  const cards = ADD.map((a) => `<article class="card task-card"><div class="row-nowrap"><span class="t-strong">${esc(a.name)}</span><span class="spacer"></span><span class="badge badge-neutral t-mono">${a.code}</span></div><div class="t-label t-muted">Excel row ${a.row} &middot; ${a.type ? esc(a.type) : 'No type'}</div>${phoneCell(a.phones)}${a.email ? `<div class="t-body">${esc(a.email)}</div>` : ''}${a.loc ? `<div class="t-body">${esc(a.loc)}</div>` : ''}${a.gstin ? `<div class="t-mono t-body">${esc(a.gstin)}</div>` : ''}${warnOf(a.code).map((w) => notice('warn', 'alert', `<span><strong>Warning.</strong> ${WTEXT[w.id]}</span>`)).join('')}</article>`).join('');
  return `<div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Rows to add, ${ADD.length} customers</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name and type</th><th scope="col">Mobile and Email</th><th scope="col">State, Pincode, Country</th><th scope="col">GSTIN</th></tr></thead><tbody>${rows}</tbody></table></div><div class="stack show-mobile" style="padding:var(--s-4)">${cards}</div>`;
}
/* One card for each customer that changes. kind is 'update' or 'restore'. A cleared field, a removed phone number and a spelling change are each marked in words. */
function changeCards(list, kind) {
  return list.map((u) => {
    const nClear = u.changes.filter((c) => c.clear).length;
    const nRem = u.ph ? u.ph.removed.length : 0;
    const spell = u.changes.find((c) => c.spell);
    const hasRisk = nClear || nRem;
    const rows = u.changes.map((c) => `<tr><th scope="row" ${thRow}>${c.f}${c.sub ? `<div class="t-label t-muted" style="font-weight:400">${c.sub}</div>` : ''}</th><td data-label="${kind === 'restore' ? 'Held for the deleted customer' : 'In the portal now'}">${c.clear ? `<span class="val-old">${esc(c.now)}</span>` : (c.spell ? `<span class="t-mono">${esc(c.now)}</span>` : esc(c.now))}</td><td data-label="After the import">${c.clear ? `<span class="badge badge-warn">${icon('alert', 12)} Will be cleared</span>` : (c.spell ? `<span class="t-mono t-strong">${esc(c.next)}</span> <span class="badge badge-info">${icon('edit', 12)} Capital letters only</span>` : `<span class="t-strong">${esc(c.next)}</span>`)}</td></tr>`).join('');
    let phRow = '';
    if (u.ph) {
      const nowL = `<ul class="cell-list">${u.ph.now.map((p) => `<li>${u.ph.removed.includes(p) ? `<span class="val-old">${num(p)}</span> <span class="badge badge-warn">${icon('minus', 12)} Will be removed</span>` : num(p)}</li>`).join('')}</ul>`;
      const nextL = u.ph.next.length ? `<ul class="cell-list">${u.ph.next.map((p) => `<li>${num(p)}${u.ph.added.includes(p) ? ` <span class="badge badge-info">${icon('plus', 12)} New</span>` : ''}</li>`).join('')}</ul>` : `<span class="badge badge-warn">${icon('alert', 12)} All phone numbers will be removed</span>`;
      phRow = `<tr><th scope="row" ${thRow}>Mobile (phone numbers)<div class="t-label t-muted" style="font-weight:400">${u.ph.now.length} now, ${u.ph.next.length} after</div></th><td data-label="${kind === 'restore' ? 'Held for the deleted customer' : 'In the portal now'}">${nowL}</td><td data-label="After the import">${nextL}</td></tr>`;
    }
    const risk = [
      kind === 'restore' ? `<span class="badge badge-info">${icon('undo', 12)} Deleted customer, comes back</span>` : '',
      spell ? `<span class="badge badge-info">${icon('edit', 12)} Short name spelling changes</span>` : '',
      nClear ? `<span class="badge badge-warn">${icon('alert', 12)} ${nClear} ${nClear === 1 ? 'field' : 'fields'} cleared</span>` : '',
      nRem ? `<span class="badge badge-warn">${icon('minus', 12)} Removes ${nRem} phone ${nRem === 1 ? 'number' : 'numbers'}</span>` : '',
    ].join('');
    const w = warnOf(u.code).map((x) => `<div style="padding:var(--s-3) var(--s-4)">${notice('warn', 'alert', `<span><strong>Warning, row ${u.row}, ${u.code}.</strong> ${WTEXT[x.id]}</span>`)}</div>`).join('');
    const foot = [
      kind === 'restore' ? `Comes back with the rates it had${u.rates ? `: ${u.rates} ${u.rates === 1 ? 'rate differs' : 'rates differ'} from the defaults` : ': every rate is at its default'}. An import never changes rates.` : '',
      spell ? `Excel file names made after this import start with ${spell.next}. Earlier files keep ${spell.now}.` : '',
    ].filter(Boolean).map((t) => `<span class="t-label t-muted">${t}</span>`).join('');
    return `<article class="card upd${hasRisk ? ' has-clear' : ''}" aria-labelledby="${kind[0]}${u.row}"><div class="upd-head"><h3 id="${kind[0]}${u.row}" class="t-sub">${esc(u.name)}</h3><span class="badge badge-neutral t-mono">${u.code}</span><span class="t-label t-muted">Excel row ${u.row}</span><span class="spacer"></span>${risk}${hasRisk ? '' : '<span class="t-label t-muted">No field is cleared</span>'}</div><div class="table-wrap upd-body"><table class="table"><caption class="sr-only">Changes for ${esc(u.name)}</caption><thead><tr><th scope="col">Field</th><th scope="col">${kind === 'restore' ? 'Held for the deleted customer' : 'In the portal now'}</th><th scope="col">After the import</th></tr></thead><tbody>${rows}${phRow}</tbody></table></div>${w}${foot ? `<div class="card-foot" style="flex-direction:column;align-items:flex-start;gap:var(--s-1)">${foot}</div>` : ''}</article>`;
  }).join('');
}
function probTable() {
  const rows = PROB.map((p) => `<tr><td class="num">${p.row}</td><td class="t-mono t-strong">${p.code || '<span class="t-muted">Empty</span>'}</td><td>${esc(p.name)}</td><td><ul class="reason-list">${p.why.map((w) => `<li>${w}</li>`).join('')}</ul></td></tr>`).join('');
  const cards = PROB.map((p) => `<article class="card task-card"><div class="row-nowrap"><span class="t-strong">${esc(p.name)}</span><span class="spacer"></span><span class="badge badge-neutral t-mono">${p.code || 'No code'}</span></div><div class="t-label t-muted">Excel row ${p.row}</div><ul class="reason-list">${p.why.map((w) => `<li>${w}</li>`).join('')}</ul></article>`).join('');
  return `<div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Problem rows, ${PROB.length} rows, skipped</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name</th><th scope="col">Why it is skipped</th></tr></thead><tbody>${rows}</tbody></table></div><div class="stack show-mobile" style="padding:var(--s-4)">${cards}</div>`;
}
function warnTable() {
  const rows = WARNS.map((w) => `<tr><td class="num">${w.row}</td><td class="t-mono t-strong">${w.code}</td><td class="t-mono">${w.col}</td><td>${WTEXT[w.id]}</td><td>${badge('neutral', w.group)}</td></tr>`).join('');
  const cards = WARNS.map((w) => `<article class="card task-card"><div class="row-nowrap"><span class="t-mono t-strong">${w.code}</span><span class="spacer"></span>${badge('neutral', w.group)}</div><div class="t-label t-muted">Excel row ${w.row} &middot; column ${w.col}</div><p class="t-body">${WTEXT[w.id]}</p></article>`).join('');
  return `<div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Warnings, ${WARNS.length} rows</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Column</th><th scope="col">What to check</th><th scope="col">Group</th></tr></thead><tbody>${rows}</tbody></table></div><div class="stack show-mobile" style="padding:var(--s-4)">${cards}</div>`;
}

const PREV = 'pupdate padd prest pprob pwarn psame';
function previewBlock() {
  const tile = (n, label) => `<div class="card stat"><span class="t-label t-muted">${label}</span><span class="fig">${n}</span></div>`;
  const tab = (id, label, n, tone) => `<a class="tab" role="tab" href="#state=${id}" data-tab-for="${id}" id="tab-${id}" aria-controls="pn-${id}">${label} ${badge(tone, String(n))}</a>`;
  const risk = `<ul class="stack-sm" style="padding-left:var(--s-4);list-style:disc"><li><strong>${clearCount} fields will be cleared on ${clearRows} customers,</strong> because their cells in the file are empty. <a href="#state=pupdate">See the rows to update</a>, <a href="#state=prest">the rows to restore</a></li><li><strong>${phoneRemoved} phone numbers will be removed from ${phoneRows} customers.</strong> The Mobile cell replaces every number the portal holds, including numbers added by hand. <a href="#state=pupdate">See the rows to update</a></li><li><strong>${REST.length} deleted customers will be brought back,</strong> with the rates they had, and updated from the file. <a href="#state=prest">See the rows to restore</a></li><li><strong>${spellCount} short names change in capital letters only.</strong> It is the same customer; the file's spelling is kept. <a href="#state=pupdate">See the rows to update</a></li><li><strong>${PROB.length} problem rows will be skipped.</strong> The other rows are imported. <a href="#state=pprob">See the problem rows</a></li><li>${nWarn} rows have a warning. They are imported as typed. <a href="#state=pwarn">See the warnings</a></li></ul>`;
  const dlCard = `<section class="card" aria-labelledby="dl-t" style="border-top:4px solid var(--primary)"><div class="card-body row" style="align-items:center"><div class="stack-xs" style="flex:1 1 320px"><h2 id="dl-t" class="t-sub">Download the current list first</h2>
     <div data-hide="pdl pdlerr" class="stack-xs"><p class="t-body">Keep a copy of your customers as they are now, before you confirm. This import clears ${clearCount} fields, removes ${phoneRemoved} phone numbers and brings back ${REST.length} deleted customers. If it turns out wrong, import this copy and the customers it updated go back to how they were.</p></div>
     <div data-show="pdl" hidden class="stack-xs">${notice('success', 'checkc', `<strong>${FILE} was downloaded.</strong><span>It holds your 7 active customers. Keep it until you have checked the import.</span>`, 'status')}</div>
     <div data-show="pdlerr" hidden class="stack-xs">${notice('danger', 'xc', '<strong>We could not prepare the list.</strong><span>Check your connection and try again. Nothing was changed. You can still import without the copy.</span>', 'alert')}</div>
     <p class="t-label t-muted">The copy holds your active customers only, in the same columns as the import file (sheet "Customer Master", S.No to GSTIN), so you can edit it and import it again. Deleted customers are not in it. The file is named Customer-Master-&lt;date&gt;-&lt;time&gt;.xlsx, for example <span class="t-mono">${FILE}</span>. The download is in the audit log.</p></div>
     <span data-hide="pdl pdlerr">${dlBtn()}</span><span data-show="pdl" hidden>${dlBtn('Download again')}</span><span data-show="pdlerr" hidden><button class="btn btn-secondary" type="button">${icon('undo', 18)} Try again</button></span></div></section>`;
  return `<div data-show="${PREV}" hidden class="stack-lg">
   <div class="row" style="align-items:center"><span class="t-label t-muted">File</span><span class="t-mono t-strong">example-customers.xlsx</span><span class="t-label t-muted">48 KB. The preview is kept for 30 minutes.</span></div>
   <div class="import-tiles" aria-label="Preview totals">${tile(ROWS, 'Rows in the file')}${tile(ADD.length, 'To add')}${tile(UPD.length, 'To update')}${tile(REST.length, 'To restore')}${tile(SAME.length, 'No change')}${tile(PROB.length, 'Problem rows, skipped')}</div>
   ${notice('warn', 'alert', `<strong>Check these before you confirm.</strong>${risk}`, 'status')}
   ${notice('info', 'info', '<strong>How your file was read</strong><ul class="import-rules"><li>2 columns are not in the template and were ignored: Remarks, Region. Nothing from them is saved.</li><li>The column "Customer Short Name" was read as Customer Code.</li></ul>')}
   ${dlCard}
   <section class="card" aria-label="Preview rows"><div class="tabs" role="tablist" aria-label="Preview groups">${tab('padd', 'To add', ADD.length, 'success')}${tab('pupdate', 'To update', UPD.length, 'info')}${tab('prest', 'To restore', REST.length, 'info')}${tab('pprob', 'Problems', PROB.length, 'danger')}${tab('pwarn', 'Warnings', nWarn, 'warn')}${tab('psame', 'No change', SAME.length, 'neutral')}</div>
    <div role="tabpanel" id="pn-padd" aria-labelledby="tab-padd" data-show="padd" hidden><div class="card-head"><h2 class="t-sub">Rows to add</h2><span class="t-label t-muted">New customers. Each starts at the current default rates.</span></div>${addTable()}</div>
    <div role="tabpanel" id="pn-pupdate" aria-labelledby="tab-pupdate" data-show="pupdate" hidden><div class="card-head"><h2 class="t-sub">Rows to update</h2><span class="t-label t-muted">Only fields that change are listed. An empty cell clears a field. A short name that differs in capital letters only is an update: the file's spelling is kept. Rates are never changed.</span><span class="spacer"></span><label class="check" for="only-clear"><input type="checkbox" id="only-clear"><span>Show only rows that clear or remove data</span></label></div><div class="stack" style="padding:var(--s-4)">${changeCards(UPD, 'update')}</div></div>
    <div role="tabpanel" id="pn-prest" aria-labelledby="tab-prest" data-show="prest" hidden><div class="card-head"><h2 class="t-sub">Rows to restore</h2><span class="t-label t-muted">These Customer Codes belong to customers that were deleted. Confirming brings each one back with the rates it had, and updates it from the file.</span></div><div class="stack" style="padding:var(--s-4)">${changeCards(REST, 'restore')}</div></div>
    <div role="tabpanel" id="pn-pprob" aria-labelledby="tab-pprob" data-show="pprob" hidden><div class="card-head"><h2 class="t-sub">Problem rows</h2><span class="t-label t-muted">These rows are skipped. Fix them in your file and import again.</span></div>${probTable()}</div>
    <div role="tabpanel" id="pn-pwarn" aria-labelledby="tab-pwarn" data-show="pwarn" hidden><div class="card-head"><h2 class="t-sub">Warnings</h2><span class="t-label t-muted">These rows are imported as typed. Check them in your file, or on the customer's page after the import.</span></div>${warnTable()}</div>
    <div role="tabpanel" id="pn-psame" aria-labelledby="tab-psame" data-show="psame" hidden><div class="card-head"><h2 class="t-sub">No change</h2><span class="t-label t-muted">These rows already match the portal. Nothing is written for them.</span></div><div class="table-wrap"><table class="table"><caption class="sr-only">Rows with no change</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name</th></tr></thead><tbody>${SAME.map((s) => `<tr><td class="num">${s.row}</td><td class="t-mono t-strong">${s.code}</td><td>${esc(s.name)}</td></tr>`).join('')}</tbody></table></div></div>
   </section></div>`;
}

/* A preview with nothing to add, update or restore, but problem rows (0.60, section 0.11.19 part 2): the bar keeps its one anatomy, with Import off as "Import 0 customers" and the reason in place of the tick box; the summary line says that no other row is imported. The Download card is not drawn here (open question for the delivery lead: it is "in every preview" in 0.11.8, but its sentence names only what applies and nothing applies). */
function probOnlyBlock() {
  const n = PROB.length;
  const tile = (v, label) => `<div class="card stat"><span class="t-label t-muted">${label}</span><span class="fig">${v}</span></div>`;
  const tab = (id, label, v, tone, on) => `<a class="tab" role="tab" href="#state=pprobonly" id="po-tab-${id}"${on ? ' data-tab-for="pprobonly" aria-controls="po-pn-prob"' : ' aria-selected="false"'}>${label} ${badge(tone, String(v))}</a>`;
  const risk = `<ul class="stack-sm" style="padding-left:var(--s-4);list-style:disc"><li><strong>${n} problem rows will be skipped.</strong> No other row is imported. <a href="#state=pprobonly">See the problem rows</a></li></ul>`;
  return `<div data-show="pprobonly" hidden class="stack-lg">
   <div class="row" style="align-items:center"><span class="t-label t-muted">File</span><span class="t-mono t-strong">example-customers.xlsx</span><span class="t-label t-muted">6 KB. The preview is kept for 30 minutes.</span></div>
   <div class="import-tiles" aria-label="Preview totals">${tile(n, 'Rows in the file')}${tile(0, 'To add')}${tile(0, 'To update')}${tile(0, 'To restore')}${tile(0, 'No change')}${tile(n, 'Problem rows, skipped')}</div>
   ${notice('warn', 'alert', `<strong>Check these before you confirm.</strong>${risk}`, 'status')}
   <section class="card" aria-label="Preview rows"><div class="tabs" role="tablist" aria-label="Preview groups">${tab('padd', 'To add', 0, 'success')}${tab('pupdate', 'To update', 0, 'info')}${tab('prest', 'To restore', 0, 'info')}${tab('pprob', 'Problems', n, 'danger', true)}${tab('pwarn', 'Warnings', 0, 'warn')}${tab('psame', 'No change', 0, 'neutral')}</div>
    <div role="tabpanel" id="po-pn-prob" aria-labelledby="po-tab-pprob"><div class="card-head"><h2 class="t-sub">Problem rows</h2><span class="t-label t-muted">These rows are skipped. Fix them in your file and import again.</span></div>${probTable()}</div>
   </section></div>`;
}

function resultBlock(kind) {
  const k = kind === 'done' ? 'a' : 'b';
  const tile = (n, label) => `<div class="card stat"><span class="t-label t-muted">${label}</span><span class="fig">${n}</span></div>`;
  /* The copy is offered before every Confirm (DL-735), so this card is on both results. DL-740 (4): an import never deletes, so a customer added or brought back by mistake is deleted by hand. */
  const undoCard = `<section class="card" aria-labelledby="undo-t${k}"><div class="card-head"><h2 id="undo-t${k}" class="t-sub">If this import was wrong</h2></div><div class="card-body stack-sm"><p class="t-body">Import the copy you downloaded before, <span class="t-mono">${FILE}</span>. The customers this import updated go back to the details, phone numbers and short name spelling they had in that copy.</p><p class="t-body">Customers this import added or brought back stay when you import the copy. They are listed above.</p><p class="t-label t-muted">The audit log records which fields changed, not their values. Importing the copy also overwrites any hand edit made to those customers since the copy was made.</p></div></section>`;
  /* Applied beside previewed (architect I-9): fewer cleared or removed is expected when a row became a problem row (P11) after the preview. */
  const cmp = (rows) => `<section class="card" aria-labelledby="cmp-t${k}"><div class="card-head"><h2 id="cmp-t${k}" class="t-sub">Applied and previewed</h2><span class="t-label t-muted">What was saved, beside what the preview showed. A row that changed after the preview is skipped, so a total can be lower than previewed.</span></div><div class="table-wrap"><table class="table"><caption class="sr-only">Applied totals beside the previewed totals</caption><thead><tr><th scope="col">Total</th><th scope="col" class="num">Previewed</th><th scope="col" class="num">Applied</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row" ${thRow}>${r[0]}</th><td class="num" data-label="Previewed">${r[1]}</td><td class="num${r[1] !== r[2] ? ' t-strong' : ''}" data-label="Applied">${r[2]}${r[1] !== r[2] ? ` <span class="badge badge-warn">${r[2] < r[1] ? 'Lower' : 'Higher'}</span>` : ''}</td></tr>`).join('')}</tbody></table></div></section>`;
  /* DL-740 (2): restored customers are listed by Code, so the Admin can find them. */
  const restoredCard = `<section class="card" aria-labelledby="rs-t${k}"><div class="card-head"><h2 id="rs-t${k}" class="t-sub">Customers brought back (${REST.length})</h2><span class="t-label t-muted">Each is in the audit log as "restored by import".</span></div>
    <div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Customers brought back, ${REST.length}</caption><thead><tr><th scope="col">Short name</th><th scope="col">Customer name</th><th scope="col">Rates</th><th scope="col">Short name spelling</th></tr></thead><tbody>${REST.map((r) => { const sp = r.changes.find((c) => c.spell); return `<tr><td class="t-mono t-strong">${sp ? sp.next : r.code}</td><td>${esc(r.name)}</td><td>${r.rates ? `${r.rates} ${r.rates === 1 ? 'rate differs' : 'rates differ'} from the defaults, as they were` : 'Every rate at its default, as it was'}</td><td>${sp ? `Changed from <span class="t-mono">${sp.now}</span> to <span class="t-mono">${sp.next}</span>` : '<span class="t-muted">Unchanged</span>'}</td></tr>`; }).join('')}</tbody></table></div>
    <div class="stack show-mobile" style="padding:var(--s-4)">${REST.map((r) => { const sp = r.changes.find((c) => c.spell); return `<article class="card task-card"><div class="row-nowrap"><span class="t-strong">${esc(r.name)}</span><span class="spacer"></span><span class="badge badge-neutral t-mono">${sp ? sp.next : r.code}</span></div><div class="t-label t-muted">${r.rates ? `${r.rates} ${r.rates === 1 ? 'rate differs' : 'rates differ'} from the defaults, as they were` : 'Every rate at its default, as it was'}</div>${sp ? `<div class="t-body">Short name changed from <span class="t-mono">${sp.now}</span> to <span class="t-mono">${sp.next}</span></div>` : ''}</article>`; }).join('')}</div>
    </section>`;
  const addedCard = `<section class="card" aria-labelledby="ad-t${k}"><div class="card-head"><h2 id="ad-t${k}" class="t-sub">Customers added (${ADD.length})</h2><span class="t-label t-muted">Each starts at the current default rates. Each is in the audit log.</span></div>
    <div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Customers added, ${ADD.length}</caption><thead><tr><th scope="col">Short name</th><th scope="col">Customer name</th></tr></thead><tbody>${ADD.map((a) => `<tr><td class="t-mono t-strong">${a.code}</td><td>${esc(a.name)}</td></tr>`).join('')}</tbody></table></div>
    <div class="stack show-mobile" style="padding:var(--s-4)">${ADD.map((a) => `<article class="card task-card"><div class="row-nowrap"><span class="t-strong">${esc(a.name)}</span><span class="spacer"></span><span class="badge badge-neutral t-mono">${a.code}</span></div></article>`).join('')}</div></section>`;
  const handNote = '<p class="t-body"><strong>Added or brought back by mistake?</strong> Delete the customer by hand on the Customers list. Importing a copy does not delete it again.</p>';
  const back = `<div class="row"><a class="btn btn-primary" href="SCR-12.html#state=cr04">Back to customers</a><a class="btn btn-secondary" href="#state=upload">${icon('upload', 18)} Import another file</a></div>`;
  if (kind === 'done') {
    /* A corrected file: the same rows as the preview, without the problem rows. */
    return `<div data-show="done replayed" hidden class="stack-lg"><div data-show="replayed" hidden>${notice('info', 'info', '<strong>This is the result of your first confirm.</strong><span>The import was already applied, so it was not applied again. Nothing more was changed.</span>', 'status')}</div>${notice('success', 'checkc', `<strong>Import finished.</strong><span>${nSave} customers were saved: ${ADD.length} added, ${UPD.length} updated and ${REST.length} brought back. ${SAME.length} customers already matched the file. The changes are in the audit log.</span>`, 'status')}
     <div class="import-tiles">${tile(ADD.length, 'Added')}${tile(UPD.length, 'Updated')}${tile(REST.length, 'Brought back')}${tile(SAME.length, 'No change')}${tile(0, 'Skipped')}</div>${cmp([['Customers added', ADD.length, ADD.length], ['Customers updated', UPD.length, UPD.length], ['Customers brought back', REST.length, REST.length], ['Fields cleared', clearCount, clearCount], ['Phone numbers removed', phoneRemoved, phoneRemoved], ['Rows skipped', 0, 0]])}${addedCard}${restoredCard}${handNote}${undoCard}${back}</div>`;
  }
  /* Some rows skipped: the 6 problem rows of the preview, and one row (EXBOLT, row 9) that was changed by someone after the preview (P11). */
  const p11 = UPD.find((u) => u.code === 'EXBOLT');
  const p11Clear = p11.changes.filter((c) => c.clear).length, p11Rem = p11.ph.removed.length;
  /* P11 (0.60, 0.61): two of the three sentences are drawn. EXBOLT was changed or deleted by someone; row 17 (EXOTHER) was a problem row at the preview (its name belonged to EXPUMP) and, because that name is free now, it would now be added. The other problem rows keep their preview reasons. */
  const p11Action = 'Changed after the preview: this row was to be skipped, and it would now be added. Preview the file again and import this row.';
  const skipped = [{ row: p11.row, code: p11.code, name: p11.name, why: ['Changed after the preview: this customer was changed or deleted in the meantime. Check the Customers list and import this row again.'] }].concat(PROB.map((p) => (p.row === 17 ? Object.assign({}, p, { why: [p11Action] }) : p)));
  const sRows = skipped.map((p) => `<tr><td class="num">${p.row}</td><td class="t-mono t-strong">${p.code || '<span class="t-muted">Empty</span>'}</td><td>${esc(p.name)}</td><td><ul class="reason-list">${p.why.map((w) => `<li>${w}</li>`).join('')}</ul></td></tr>`).join('');
  const sCards = skipped.map((p) => `<article class="card task-card"><div class="row-nowrap"><span class="t-strong">${esc(p.name)}</span><span class="spacer"></span><span class="badge badge-neutral t-mono">${p.code || 'No code'}</span></div><div class="t-label t-muted">Excel row ${p.row}</div><ul class="reason-list">${p.why.map((w) => `<li>${w}</li>`).join('')}</ul></article>`).join('');
  return `<div data-show="partial" hidden class="stack-lg">${notice('warn', 'alert', `<strong>Import finished. ${skipped.length} rows were skipped.</strong><span>${nSave - 1} customers were saved: ${ADD.length} added, ${UPD.length - 1} updated and ${REST.length} brought back. ${SAME.length} customers already matched the file. Fix the skipped rows in your file and import it again: rows that are already saved will show as no change. The changes are in the audit log.</span>`, 'status')}
   <div class="import-tiles">${tile(ADD.length, 'Added')}${tile(UPD.length - 1, 'Updated')}${tile(REST.length, 'Brought back')}${tile(SAME.length, 'No change')}${tile(skipped.length, 'Skipped')}</div>${cmp([['Customers added', ADD.length, ADD.length], ['Customers updated', UPD.length, UPD.length - 1], ['Customers brought back', REST.length, REST.length], ['Fields cleared', clearCount, clearCount - p11Clear], ['Phone numbers removed', phoneRemoved, phoneRemoved - p11Rem], ['Rows skipped', PROB.length, skipped.length]])}${addedCard}${restoredCard}${handNote}${undoCard}
   <section class="card" aria-labelledby="sk-t"><div class="card-head"><h2 id="sk-t" class="t-sub">Skipped rows</h2><span class="t-label t-muted">Fix these rows in your file and import it again. Rows that are already saved will show as no change.</span></div>
    <div class="table-wrap hide-mobile"><table class="table"><caption class="sr-only">Skipped rows, ${skipped.length} rows</caption><thead><tr><th scope="col" class="num">Excel row</th><th scope="col">Short name</th><th scope="col">Customer name</th><th scope="col">Why it was skipped</th></tr></thead><tbody>${sRows}</tbody></table></div>
    <div class="stack show-mobile" style="padding:var(--s-4)">${sCards}</div>
    </section>
   <section class="card" aria-labelledby="wr-t"><div class="card-head"><h2 id="wr-t" class="t-sub">Imported with a warning</h2><span class="t-label t-muted">${nWarn} rows were saved as typed. Correct them in your file or on the customer's page. Each line gives the Excel row, the Short name and the column.</span></div><div class="card-body"><ul class="reason-list">${WARNS.map((w) => `<li>Row ${w.row}, ${w.code}, ${w.col}: ${WTEXT[w.id].replace(/ It is imported as typed\.$/, '').replace(/ It is imported as one number: fix it on the customer's page\.$/, ' Saved as one number.')}</li>`).join('')}</ul></div></section>
   ${back}</div>`;
}

/* The password dialog (DL-739). Same pattern as the formula editor and the checkpoint revert (SCR-18, SCR-21). The step-up check runs first, so a wrong password
   says nothing about the file or the preview: no mention of either in any message. A wrong password empties the box and puts focus back in it. */
function pwDialog() {
  const inp = (id, extra = '') => `<input class="input${extra.includes('invalid') ? ' is-error' : ''}" id="${id}" name="${id}" type="password" autocomplete="current-password" ${extra}>`;
  const lbl = (id) => `<label class="field-label" for="${id}">Your password</label>`;
  const body = `<p class="t-body">This import adds ${ADD.length}, updates ${UPD.length} and brings back ${REST.length} customers, clears ${clearCount} fields and removes ${phoneRemoved} phone numbers. Enter your password to continue.</p>
    <div class="field" data-show="ppw" hidden>${lbl('pw-a')}${inp('pw-a')}</div>
    <div class="field" data-show="pwerr" hidden>${lbl('pw-b')}${inp('pw-b', 'aria-invalid="true" aria-describedby="pw-b-e"')}<span class="field-error" id="pw-b-e">${icon('alertc', 14)}<span>That password is not correct. Try again.</span></span></div>
    <div class="field" data-show="pwempty" hidden>${lbl('pw-e')}${inp('pw-e', 'aria-invalid="true" aria-describedby="pw-e-e"')}<span class="field-error" id="pw-e-e">${icon('alertc', 14)}<span>Enter your password.</span></span></div>
    <div class="field" data-show="pwlocked" hidden>${lbl('pw-c')}${inp('pw-c', 'disabled aria-describedby="pw-c-e"')}<span class="field-error" id="pw-c-e" role="alert">${icon('lock', 14)}<span>Too many wrong passwords. Try again in 15 minutes. Other actions that ask for your password are paused for that time too.</span></span><span class="t-label t-muted">The preview is kept for 30 minutes. If it has run out when you can try again, preview the file again.</span></div>
    <div class="field" data-show="confirming" hidden>${lbl('pw-d')}${inp('pw-d', 'disabled value="placeholder-only"')}<span class="t-label t-muted" role="status">Importing ${nSave} customers. Please wait.</span></div>`;
  const foot = `<a class="btn btn-secondary" href="#state=pupdate" data-show="ppw pwerr pwempty pwlocked" hidden>Cancel</a><button class="btn btn-primary" type="button" data-goto="state=confirming" data-show="ppw pwerr pwempty" hidden>${icon('lock', 18)} Import ${nSave} customers</button><button class="btn btn-primary" type="button" disabled data-show="pwlocked" hidden>${icon('lock', 18)} Import ${nSave} customers</button>
    <button class="btn btn-secondary" type="button" disabled data-show="confirming" hidden>Cancel</button><button class="btn btn-primary" type="button" disabled aria-busy="true" data-show="confirming" hidden>${icon('loader', 18)} Importing</button>`;
  return `<div class="backdrop" data-show="ppw pwerr pwempty pwlocked confirming" hidden><div class="modal" role="dialog" aria-modal="true" aria-labelledby="dlg-pw-t"><div class="modal-head">${icon('lock', 20)}<h2 id="dlg-pw-t" class="t-sub">Confirm the import with your password</h2></div><div class="modal-body">${body}</div><div class="modal-foot">${foot}</div></div></div>`;
}

function scr28() {
  /* The success line after a download on a refusal page or in the file help (0.11.18 part 1; the delivery lead, 2026-12-14, 2026-12-15). One polite status element that is in the page before the button is pressed and is empty until the line arrives; the notice inside it has no role of its own, no title and no file name; focus stays on the button. N is the real count of the answer: 7, 1 (singular) or 0 (the headings only). gap is the flex gap of the parent, taken back while the element is empty so that it adds no space. */
  const DL_TAIL = ' Use it as the template for your file.';
  const DL_LINES = { rejdl: 'It holds your 7 active customers.' + DL_TAIL, rejdl1: 'It holds your 1 active customer.' + DL_TAIL, rejdl0: 'It holds the headings only.' + DL_TAIL, helpdl: 'It holds your 7 active customers.' + DL_TAIL, rejdlx: 'It holds your active customers.' + DL_TAIL };
  const dlStatus = (gap, states, wrapShow = '') => `<div class="dl-status" role="status" style="--dl-gap:var(--s-${gap})"${wrapShow ? ` data-show="${wrapShow}" hidden` : ''}>${states.map((st) => `<div data-show="${st}" hidden>${notice('success', 'checkc', `<span>${DL_LINES[st]}</span>`)}</div>`).join('')}</div>`;
  const how = `<div data-show="upload chosen reading badfile toobig expired error malformed busy" hidden>${notice('warn', 'alert', `<strong>How this import works</strong><ul class="import-rules"><li>An empty cell clears that field for the customer.</li><li>The Mobile cell replaces all of a customer's phone numbers. An empty Mobile cell removes them all, including numbers added by hand.</li><li>A Customer Code that belongs to a deleted customer brings that customer back, with the rates it had. You see these rows in their own group before you confirm.</li><li>Customers that are not in the file are not changed. Nothing is deleted.</li><li>Rates are never changed. A new customer starts at the current default rates.</li><li>You confirm with your password on the next page. Nothing is saved until you do.</li></ul>`)}</div>`;
  const dz = (inner, cls = '') => `<div class="dropzone${cls}" role="group" aria-label="Customer file">${inner}</div>`;
  const choose = `<button class="btn btn-secondary" type="button">${icon('folder', 18)} Choose file</button>`;
  const fileCard = `<div data-show="upload chosen reading badfile toobig expired error malformed busy" hidden><section class="card" aria-labelledby="f-t"><div class="card-head"><h2 id="f-t" class="t-sub">Choose the file</h2></div><div class="card-body stack">
    <div data-show="upload expired" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('upload', 28)}</span><span class="dz-text"><span class="t-strong">Drag an Excel file here, or choose it</span><span class="t-label" id="f-h">Excel workbook (.xlsx), up to 1 MB and 2,000 customers. The sheet must be named Customer Master.</span></span>${choose}`)}</div>
    <div data-show="chosen reading busy error" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('file', 28)}</span><span class="dz-text"><span class="t-strong">example-customers.xlsx</span><span class="t-label">48 KB</span></span><button class="btn btn-secondary" type="button">${icon('x', 18)} Remove file<span class="sr-only"> example-customers.xlsx</span></button>`, ' is-chosen')}</div>
    <div data-show="badfile" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('x', 28)}</span><span class="dz-text"><span class="field-error" id="f-e" role="alert">${icon('alertc', 14)}<span>"old-customers.xls" is an older Excel format. Save it as an Excel Workbook (.xlsx) and choose it again.</span></span><span class="t-label">Excel workbook (.xlsx), up to 1 MB and 2,000 customers.</span></span>${choose}`, ' is-error')}</div>
    <div data-show="malformed" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('x', 28)}</span><span class="dz-text"><span class="field-error" id="f-e3" role="alert">${icon('alertc', 14)}<span>We could not read the upload. Choose the file again, then press Preview import.</span></span><span class="t-label">Excel workbook (.xlsx), up to 1 MB and 2,000 customers.</span></span>${choose}`, ' is-error')}</div>
    <div data-show="toobig" hidden>${dz(`<span class="thumb" aria-hidden="true">${icon('x', 28)}</span><span class="dz-text"><span class="field-error" id="f-e2" role="alert">${icon('alertc', 14)}<span>"all-customers.xlsx" is 1.4 MB. The limit is 1 MB. Split the file and import each part.</span></span><span class="t-label">Excel workbook (.xlsx), up to 1 MB and 2,000 customers.</span></span>${choose}`, ' is-error')}</div>
    <details data-open-in="helpdl"><summary class="t-strong" style="cursor:pointer">What the file must look like</summary><div class="stack" style="padding-top:var(--s-3)"><p class="t-body">One sheet named <strong>Customer Master</strong>. Row 1 holds these 11 headings, each once, in columns A to K. Capitals and spaces around a heading do not matter, and the columns can be in any order. "Customer Short Name" is accepted in place of "Customer Code". Every heading must be there, even when its cells are empty; only Customer Code and Customer Name need a value. A column of your own, with its own heading, is ignored. A column with data and no heading is not accepted. Cells must not be merged. Every other row is one customer. Fonts, widths and colours do not matter.</p>
      <div class="table-wrap"><table class="table"><caption class="sr-only">The 11 headings of the file</caption><thead><tr><th scope="col">Heading</th><th scope="col">What it holds</th><th scope="col">Value required</th></tr></thead><tbody>${HEADINGS.map((h) => `<tr><th scope="row" class="t-mono" ${thRow}>${h[0]}</th><td>${h[1]}</td><td>${h[2]}</td></tr>`).join('')}</tbody></table></div>
      <div class="row">${dlBtn()}</div>${dlStatus(4, ['helpdl'])}<p class="t-label t-muted">The current list is also the template. It holds your active customers only, in these columns, so you can edit it and import it again. Deleted customers are not in it. With no customers yet it holds the headings only. It is named Customer-Master-&lt;date&gt;-&lt;time&gt;.xlsx. Only an Admin can download it, and each download is in the audit log.</p></div></details></div>
    <div class="card-foot"><a class="btn btn-secondary" href="SCR-12.html#state=cr04">Cancel</a><span class="spacer"></span><button class="btn btn-primary" type="button" data-show="upload badfile toobig expired malformed" disabled aria-describedby="why-pv" hidden>${icon('search', 18)} Preview import</button><button class="btn btn-primary" type="button" data-show="chosen busy error" hidden>${icon('search', 18)} Preview import</button><button class="btn btn-primary" type="button" data-show="reading" disabled aria-busy="true" hidden>${icon('loader', 18)} Checking the file</button><span class="t-label t-muted" id="why-pv" data-show="upload badfile toobig expired malformed" hidden>Choose a file first.</span></div></section></div>`;
  const reading = `<div data-show="reading" hidden aria-busy="true"><p class="sr-only" role="status">Checking example-customers.xlsx. This can take a few seconds.</p>${notice('info', 'info', '<strong>Checking the file.</strong><span>Nothing is saved while the file is checked.</span>')}<div class="card" style="margin-top:var(--s-4)">${skeletonRows(4, 4)}</div></div>`;
  const notices = `<div data-show="busy" hidden>${notice('info', 'clock', '<strong>The portal is busy with other files.</strong><span>Wait a moment and press Preview import again. Nothing was changed.</span>', 'status')}</div>
   <div data-show="expired" hidden>${notice('info', 'clock', '<strong>This preview has expired.</strong><span>Previews are kept for 30 minutes and then discarded, so customer details do not stay in the portal. Nothing was changed. Choose the file again to check it.</span>', 'status')}</div>
   <div data-show="error" hidden>${notice('danger', 'xc', '<strong>We could not check the file.</strong><span>Check your connection and try again. Nothing was changed.</span>', 'alert')}</div>
   <div data-show="failed" hidden>${notice('danger', 'xc', '<strong>We could not finish the import.</strong><span>Check your connection and try again in a moment. Importing is all or nothing. If the first try did go through, pressing Import again shows its result and does not apply it twice. Your preview is kept for 30 minutes.</span>', 'alert')}</div>
   <div data-show="changed" hidden>${notice('warn', 'alert', '<strong>The file or the data changed since the preview.</strong><span>Nothing was changed. A customer may have been edited, added, deleted or given a name that is now taken, since you previewed or while the import ran. Preview the file again to see what it would do now.</span>', 'alert')}</div>
   <div data-show="nothing" hidden>${notice('info', 'info', '<strong>Nothing to import.</strong><span>Every row already matches the portal, so there is nothing to add or change. Nothing was changed.</span>', 'status')}</div>`;
  const nothing = `<div data-show="nothing" hidden class="stack-lg"><div class="import-tiles">${[['Rows in the file', 12], ['To add', 0], ['To update', 0], ['To restore', 0], ['No change', 12], ['Problem rows, skipped', 0]].map((t) => `<div class="card stat"><span class="t-label t-muted">${t[0]}</span><span class="fig">${t[1]}</span></div>`).join('')}</div><div class="row"><a class="btn btn-primary" href="SCR-12.html#state=cr04">Back to customers</a><a class="btn btn-secondary" href="#state=upload">${icon('upload', 18)} Choose another file</a></div></div>`;
  /* Whole-file refusals under BR-091 as adopted in DL-624 (1): a required heading missing, a heading twice (the synonym counts as Customer Code), a column without a heading that holds data. Extra headed columns are never a refusal: they are ignored and named in the preview. */
  /* The template list marks a faulty heading in words as well as red (0.11.15 part 1; WCAG 1.4.1): `(missing)` or `(repeated)` after the heading. */
  const chipList = (bad, mark) => `<ul class="heading-chips">${HEADINGS.map((h) => `<li${bad.includes(h[0]) ? ' class="is-bad"' : ''}>${h[0]}${bad.includes(h[0]) ? ` (${mark})` : ''}</li>`).join('')}</ul>`;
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
    <div class="stack-sm"><h3 class="t-body t-strong">The 11 headings, in the template</h3><div data-show="rejected" hidden>${chipList(['Mobile'], 'missing')}</div><div data-show="rejdup" hidden>${chipList(['Customer Code'], 'repeated')}</div><div data-show="rejnohead" hidden>${chipList([], 'missing')}</div></div></div>
    <div class="card-foot"><a class="btn btn-primary" href="#state=upload">${icon('folder', 18)} Choose another file</a>${dlBtn()}</div></section>${dlStatus(5, ['rejdl', 'rejdlx'])}</div>`;
  /* Whole-file refusals the server finds after it has opened the file (ux-spec 0.48): no sheet "Customer Master", no customers, more than 2,000 customers, a file that cannot be opened. Same notice as the header rule: a heading, the cause, the next step, and what was and was not done. */
  const rejFile = `<div data-show="rejsheet rejnone rejmany rejopen rejmerged" hidden class="stack-lg">${rejNote('rejsheet', 'The workbook has no sheet named "Customer Master". Its sheets are "Sheet1" and "Data". Rename the sheet that holds your customers to Customer Master and choose the file again. No customer was read and nothing was changed.')}${rejNote('rejnone', 'The sheet "Customer Master" has headings but no customers. Add your customers under the headings and choose the file again. Nothing was changed.')}${rejNote('rejmany', 'The sheet "Customer Master" has 2,413 customers. The limit is 2,000. Split the file and import each part. No customer was read and nothing was changed.')}${rejNote('rejopen', 'We could not open the file. It may be damaged or protected with a password. Save a copy without a password and choose it again. No customer was read and nothing was changed.')}${rejNote('rejmerged', 'The sheet "Customer Master" has merged cells: E3 to F3. Unmerge them in Excel (Home, Merge &amp; Center, Unmerge Cells). Only the first cell keeps the value, so type it into the other cells that need it, because an empty cell clears that field. Save the file and choose it again. No customer was read and nothing was changed.')}
   <section class="card" aria-labelledby="rs-t" data-show="rejsheet" hidden><div class="card-head"><h2 id="rs-t" class="t-sub">What does not match</h2></div><div class="card-body stack">
    <div class="stack-sm"><h3 class="t-body t-strong">The sheet the portal needs (1)</h3><ul class="heading-chips"><li class="is-bad">Customer Master</li></ul></div>
    <div class="stack-sm"><h3 class="t-body t-strong">The sheets in your file (2). These are ignored.</h3><ul class="heading-chips"><li>Sheet1</li><li>Data</li></ul></div></div></section>
   <div class="row" data-show="rejsheet rejnone rejmerged" hidden><a class="btn btn-primary" href="#state=upload">${icon('folder', 18)} Choose another file</a>${dlBtn()}</div>${dlStatus(5, ['rejdl1', 'rejdl0'], 'rejsheet rejnone')}
   <div class="row" data-show="rejmany rejopen" hidden><a class="btn btn-primary" href="#state=upload">${icon('folder', 18)} Choose another file</a></div></div>`;
  /* The import was applied but the result view did not load (0.94; STD-01): never "nothing was changed". The notice has no role of its own and takes focus in the build. */
  const resultNotShown = `<div data-show="resfail" hidden class="stack-lg">${notice('warn', 'alert', '<strong>The import finished, but we could not show the result.</strong><span>Its changes are saved. To see what was saved and any rows that were skipped, open the Audit log and look for the Customer import entry.</span>')}<div class="row"><a class="btn btn-primary" href="SCR-16.html">Open the Audit log</a><a class="btn btn-secondary" href="SCR-12.html#state=cr04">Back to customers</a></div></div>`;
  const ackId = 'ack';
  const bar = (show, inner, hide = '') => `<div class="actionbar" role="region" aria-label="Import actions" data-show="${show}"${hide ? ` data-hide="${hide}"` : ''} hidden>${inner}</div>`;
  /* The tick box (UXQ-2) shows only when something is cleared or removed; Import then opens the password dialog (DL-739). */
  const risky = () => `<div class="stack-xs" style="flex:1 1 320px"><label class="check" for="${ackId}"><input type="checkbox" id="${ackId}" data-ack="go-btn"><span>I have checked the ${clearCount} fields and ${phoneRemoved} phone numbers that will be cleared or removed.</span></label><span class="t-label t-muted" id="go-why" style="padding-left:28px">Tick the box to continue.</span></div><a class="btn btn-secondary" href="#state=upload">Cancel import</a><button class="btn btn-primary" id="go-btn" type="button" data-goto="state=ppw" disabled aria-describedby="go-why">${icon('lock', 18)} Import ${nSave} customers</button>`;
  const bars = bar(PREV + ' failed', `${risky()}`, 'confirming ppw pwerr pwempty pwlocked changed')
    + bar('pprobonly', `<div class="stack-xs" style="flex:1 1 320px"><span class="t-label t-muted" id="go-why-0">No row can be imported. Fix the problem rows in your file, then press Cancel import and choose the file again.</span></div><a class="btn btn-secondary" href="#state=upload">Cancel import</a><button class="btn btn-primary" type="button" disabled aria-describedby="go-why-0">${icon('lock', 18)} Import 0 customers</button>`)
    + bar('changed', `<span class="t-label t-muted">This preview is out of date, so Import is not available.</span><span class="spacer"></span><a class="btn btn-secondary" href="#state=upload">Cancel import</a><a class="btn btn-primary" href="#state=chosen">${icon('search', 18)} Preview again</a>`)
    + bar('confirming ppw pwerr pwempty pwlocked', `<span class="t-label t-muted" role="status">Adds ${ADD.length}, updates ${UPD.length}, brings back ${REST.length}, skips ${PROB.length}.</span><span class="spacer"></span><button class="btn btn-secondary" type="button" disabled>Cancel import</button><button class="btn btn-primary" type="button" disabled>${icon('lock', 18)} Import ${nSave} customers</button>`);
  const stepsHtml = `<div data-show="upload chosen reading badfile toobig expired error malformed busy rejected rejdup rejnohead rejsheet rejnone rejmany rejopen rejmerged" hidden>${steps(1)}</div><div data-show="${PREV} pprobonly nothing" hidden>${steps(2)}</div><div data-show="done partial replayed resfail" hidden>${steps(3)}</div>`;
  const head = `<div class="page-head"><div class="stack-sm">${crumbs([['Customers', 'SCR-12.html#state=cr04'], ['Import from Excel']])}<h1 class="t-heading">Import customers from Excel</h1><p class="t-body t-muted">Add new customers, update known ones and bring deleted ones back, from your customer list. Nothing is saved until you confirm with your password.</p></div></div>`;
  const main = `<main class="page" id="main">${head}${stepsHtml}${notices}${how}${fileCard}${reading}${rejected}${rejFile}${nothing}${previewBlock()}${probOnlyBlock()}${resultBlock('done')}${resultBlock('partial')}${resultNotShown}${pwDialog()}
   ${reviewNote(`<strong>Change request CR-04 (customer master). Prepared early on a draft branch (DL-734); nothing merges before G8, and no developer starts until the delivery lead confirms these screens (DL-737).</strong> Admin only (D-CR04-9): a Lead or an Engineer gets <a href="SCR-26.html">SCR-26</a> and the server refuses the request. <strong>Answered, and drawn as decided:</strong> download the current list before Confirm, active customers only (DL-735, DL-740); one e-mail address, so a cell with more than one is a problem row (DL-736); the Admin's password at Confirm, checked first, so a wrong password says nothing about the file (DL-739); a deleted customer's code brings it back, in its own group (DL-740); the file's spelling of a Code, shown as an update with the old and the new spelling, also inside "To restore", and two rows whose Codes differ in capitals only are both problem rows (DL-741); the exact workbook format (DL-738). <strong>Still labelled assumptions:</strong> the problem row for a taken name names the other customer's short name (Q-45, ASSUMPTION-86); the limits are 1 MB and 2,000 rows (DL-624 (5), Q-49, ASSUMPTION-87); the screens say "Short name" and "Customer Code" is the Excel heading only (Q-50, ASSUMPTION-93). <strong>The tick box before the password is a design proposal</strong> (UXQ-2): it shows only when the preview clears a field or removes a phone number, and the password is asked in every case. All data is invented; the real customer list was not opened.`)}
  </main>`;
  const html = main.replace('</main>', `${bars}</main>`);
  return page({ id: 'SCR-28', file: 'SCR-28.html', name: 'Customer import (CR-04)', title: 'Import customers from Excel', desc: 'Add, update and bring back customers from an Excel list, with a preview and your password before anything is saved.', role: 'admin', active: 'customers', states: ['upload:Choose file', 'chosen:File chosen', 'reading:Checking the file', 'pupdate:Preview: to update', 'padd:Preview: to add', 'prest:Preview: to restore', 'pprob:Preview: problems', 'pwarn:Preview: warnings', 'psame:Preview: no change', 'pprobonly:Preview: problems only', 'pdl:Preview: list downloaded', 'pdlerr:Preview: download failed', 'ppw:Password at Confirm', 'pwerr:Wrong password', 'pwempty:Empty password', 'pwlocked:Too many wrong passwords', 'confirming:Importing', 'failed:Import failed', 'changed:Preview out of date (409)', 'replayed:Result shown again', 'done:Result: done', 'partial:Result: some skipped', 'resfail:Result: not shown', 'rejected:File rejected: heading missing', 'rejdup:File rejected: heading twice', 'rejnohead:File rejected: unnamed column', 'rejsheet:File rejected: sheet missing', 'rejnone:File rejected: no customers', 'rejmany:File rejected (too many customers)', 'rejopen:File rejected: could not open', 'rejmerged:File rejected: merged cells', 'rejdl:Refused: list downloaded', 'rejdlx:Refused (heading twice) and list downloaded (no count)', 'rejdl1:Refused (sheet missing) and list downloaded (1 customer)', 'rejdl0:Refused (no customers) and list downloaded (none)', 'helpdl:File help: list downloaded', 'badfile:File rejected: type', 'toobig:File rejected: over 1 MB', 'nothing:Nothing to import', 'expired:Preview expired', 'error:Could not check', 'busy:Portal busy', 'malformed:Upload not readable'], bases: 'rejdl=rejected,rejdlx=rejdup,rejdl1=rejsheet,rejdl0=rejnone,helpdl=upload,pdl=pupdate,pdlerr=pupdate,ppw=pupdate,pwerr=pupdate,pwempty=pupdate,pwlocked=pupdate,confirming=pupdate,failed=pupdate,changed=pupdate', roleLabel: 'Admin', release: 'CR-04 (draft, for review)', frs: 'FR-129 to 134 (CR-04)', body: html });
}

module.exports = { scr27, scr28 };
