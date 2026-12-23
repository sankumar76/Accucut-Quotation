'use strict';
const L = require('./lib.cjs');
const { icon, esc, fs, OUT } = L;
const { SCR21_STATES } = require('./s4.cjs');
/* SCR-21 has one list of states (in s4.cjs); the frames and the index take it from there, so they cannot drift from the page. */
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const S21 = SCR21_STATES.map((x) => { const i = x.indexOf(':'); return i < 0 ? [cap(x), x] : [x.slice(i + 1), x.slice(0, i)]; });

/* Phone and tablet review frames: the real responsive screen inside a device-sized frame.
   Because the frame is a real browser viewport of that width, the layout you see is the
   layout the CSS produces at that width. */
const DEVICES = [
  { file: 'SCR-01-phone.html', id: 'SCR-01', type: 'phone', src: 'SCR-01.html', name: 'Sign in on a phone', variants: [['Default', 'state=default'], ['Wrong password', 'state=error'], ['Locked out', 'state=locked']] },
  { file: 'SCR-03-phone.html', id: 'SCR-03', type: 'phone', src: 'SCR-03-engineer.html', name: 'My tasks (Engineer) on a phone', variants: [['Open', 'state=open'], ['Overdue', 'state=overdue'], ['Menu open', 'state=open&drawer=nav'], ['Loading', 'state=loading'], ['Empty', 'state=empty']] },
  { file: 'SCR-03-tablet.html', id: 'SCR-03', type: 'tablet', src: 'SCR-03.html', name: 'Task queue (Lead) on a tablet', variants: [['Open', 'state=open'], ['Overdue', 'state=overdue'], ['Menu open', 'state=open&drawer=nav'], ['Loading', 'state=loading']] },
  { file: 'SCR-04-phone.html', id: 'SCR-04', type: 'phone', src: 'SCR-04.html', name: 'Assign task on a phone', variants: [['Default', 'state=default'], ['Validation errors', 'state=error'], ['Assigned', 'state=success']] },
  { file: 'SCR-05-phone.html', id: 'SCR-05', type: 'phone', src: 'SCR-05.html', name: 'Estimate workspace (Engineer) on a phone', variants: [['Default', 'state=default'], ['Sub-Assembly (eight fields)', 'state=assembly'], ['Parts tree drawer', 'state=default&drawer=tree'], ['Calculate blocked', 'state=error'], ['Picture too large', 'state=imgerror'], ['Add under a row (+)', 'state=addmenu'], ['Prepared', 'state=submitted']] },
  { file: 'SCR-05-tablet.html', id: 'SCR-05', type: 'tablet', src: 'SCR-05.html', name: 'Estimate workspace (Engineer) on a tablet', variants: [['Default', 'state=default'], ['Calculate blocked', 'state=error'], ['Prepared', 'state=submitted']] },
  { file: 'SCR-06-phone.html', id: 'SCR-06', type: 'phone', src: 'SCR-06.html', name: 'Estimate review (Lead, Admin) on a phone', variants: [['Prepared', 'state=default'], ['Assembly row (eight fields)', 'state=assembly'], ['Total cleared', 'state=cleared'], ['Approved', 'state=approved'], ['Parts tree drawer', 'state=default&drawer=tree'], ['How the total is built', 'state=built'], ['How the total is built (no count and Not available)', 'state=builtedge']] },
  { file: 'SCR-06-tablet.html', id: 'SCR-06', type: 'tablet', src: 'SCR-06.html', name: 'Cost review on a tablet', variants: [['Prepared', 'state=default'], ['Total cleared', 'state=cleared'], ['Approved', 'state=approved']] },
  { file: 'SCR-07-phone.html', id: 'SCR-07', type: 'phone', src: 'SCR-07.html', name: 'Cost details on a phone (stages as accordion)', variants: [['Default', 'state=default'], ['Loading', 'state=loading'], ['Error', 'state=error']] },
  { file: 'SCR-11-tablet.html', id: 'SCR-11', type: 'tablet', src: 'SCR-11.html', name: 'Process master on a tablet', variants: [['Default', 'state=default'], ['Customers differ prompt', 'state=sync']] },
  { file: 'SCR-12-phone.html', id: 'SCR-12', type: 'phone', src: 'SCR-12.html', name: 'Customers list from H1 on a phone (CR-04)', variants: [['List from H1', 'state=cr04'], ['Preparing the download', 'state=cr04dl'], ['Downloaded', 'state=cr04dlok'], ['Download failed', 'state=cr04dlerr'], ['No customers', 'state=cr04empty'], ['List as built', 'state=default']] },
  { file: 'SCR-12-tablet.html', id: 'SCR-12', type: 'tablet', src: 'SCR-12.html', name: 'Customers list from H1 on a tablet (CR-04)', variants: [['List from H1', 'state=cr04'], ['Preparing the download', 'state=cr04dl'], ['Downloaded', 'state=cr04dlok'], ['Download failed', 'state=cr04dlerr'], ['No customers', 'state=cr04empty']] },
  { file: 'SCR-27-phone.html', id: 'SCR-27', type: 'phone', src: 'SCR-27.html', name: 'Customer page on a phone (CR-04)', variants: [['Customer page', 'state=view'], ['Added by import (all default rates)', 'state=imported'], ['Brought back by import', 'state=restored'], ['Edit customer', 'state=edit'], ['Phone numbers edited', 'state=phones'], ['10 phone numbers', 'state=phonesmax'], ['Warnings (W01 to W04)', 'state=warn'], ['Errors on save', 'state=error'], ['Short name change', 'state=codechange'], ['Short name (capitals only)', 'state=codecase'], ['New customer', 'state=new'], ['Only required fields', 'state=minimal'], ['Loading', 'state=loading']] },
  { file: 'SCR-27-tablet.html', id: 'SCR-27', type: 'tablet', src: 'SCR-27.html', name: 'Customer page on a tablet (CR-04)', variants: [['Customer page', 'state=view'], ['Added by import (all default rates)', 'state=imported'], ['Brought back by import', 'state=restored'], ['Edit customer', 'state=edit'], ['Phone numbers edited', 'state=phones'], ['10 phone numbers', 'state=phonesmax'], ['Warnings (W01 to W04)', 'state=warn'], ['Errors on save', 'state=error'], ['Short name change', 'state=codechange'], ['Short name (capitals only)', 'state=codecase'], ['New customer', 'state=new'], ['Only required fields', 'state=minimal'], ['Loading', 'state=loading']] },
  { file: 'SCR-28-phone.html', id: 'SCR-28', type: 'phone', src: 'SCR-28.html', name: 'Customer import on a phone (CR-04)', variants: [['Choose file', 'state=upload'], ['File chosen', 'state=chosen'], ['Preview: to add', 'state=padd'], ['Preview: to update', 'state=pupdate'], ['Preview: to restore', 'state=prest'], ['Preview: problems', 'state=pprob'], ['Preview: warnings', 'state=pwarn'], ['Preview: problems only', 'state=pprobonly'], ['Preview: list downloaded', 'state=pdl'], ['Password at Confirm', 'state=ppw'], ['Wrong password', 'state=pwerr'], ['Empty password', 'state=pwempty'], ['Importing', 'state=confirming'], ['Preview out of date', 'state=changed'], ['Result: done', 'state=done'], ['Result: some skipped', 'state=partial'], ['File rejected: heading missing', 'state=rejected'], ['Refused: list downloaded', 'state=rejdl'], ['File rejected: type', 'state=badfile'], ['File rejected: over 1 MB', 'state=toobig']] },
  { file: 'SCR-28-tablet.html', id: 'SCR-28', type: 'tablet', src: 'SCR-28.html', name: 'Customer import on a tablet (CR-04)', variants: [['Choose file', 'state=upload'], ['File chosen', 'state=chosen'], ['Preview: to add', 'state=padd'], ['Preview: to update', 'state=pupdate'], ['Preview: to restore', 'state=prest'], ['Preview: problems', 'state=pprob'], ['Preview: warnings', 'state=pwarn'], ['Preview: problems only', 'state=pprobonly'], ['Preview: list downloaded', 'state=pdl'], ['Password at Confirm', 'state=ppw'], ['Wrong password', 'state=pwerr'], ['Empty password', 'state=pwempty'], ['Importing', 'state=confirming'], ['Preview out of date', 'state=changed'], ['Result: done', 'state=done'], ['Result: some skipped', 'state=partial'], ['File rejected: heading missing', 'state=rejected'], ['Refused: list downloaded', 'state=rejdl'], ['File rejected: type', 'state=badfile'], ['File rejected: over 1 MB', 'state=toobig']] },
  { file: 'SCR-21-phone.html', id: 'SCR-21', type: 'phone', src: 'SCR-21.html', name: 'Checkpoints on a phone (CR-03)', variants: S21.map((x) => [x[0], 'state=' + x[1]]) },
  { file: 'SCR-21-tablet.html', id: 'SCR-21', type: 'tablet', src: 'SCR-21.html', name: 'Checkpoints on a tablet (CR-03)', variants: S21.map((x) => [x[0], 'state=' + x[1]]) },
  { file: 'SCR-25-phone.html', id: 'SCR-25', type: 'phone', src: 'SCR-25.html', name: 'Navigation drawer on a phone', variants: [['Drawer open', 'state=default&drawer=nav'], ['Drawer closed', 'state=default'], ['Menu button pending', 'state=menupending'], ['Menu button failed', 'state=menufailed'], ['Account trigger pending', 'state=acctpending'], ['Account trigger failed', 'state=acctfailed']] },
];

function devicePage(d) {
  const title = `${d.id} ${d.type} frame · Accucut RFQ Portal`;
  const w = d.type === 'phone' ? '360 by 720 px' : '768 by 1024 px';
  const first = d.variants[0][1];
  const html = `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="Review frame showing a screen of the Accucut RFQ Portal at ${d.type} size.">
<meta name="robots" content="noindex, nofollow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Accucut RFQ Portal">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="Review frame showing a screen of the Accucut RFQ Portal at ${d.type} size.">
<link rel="icon" href="../assets/accucut-logo.jpg">
<link rel="stylesheet" href="screens.css">
</head>
<body class="device-page">
<div class="review-bar" role="region" aria-label="Review information, not part of the product"><a href="index.html">${icon('arrowleft', 14)} All screens</a><span class="rb-id">${d.id}</span><strong>${esc(d.name)}</strong><span>Frame: ${w} &middot; the real screen, so this is the layout the stylesheet produces at that width</span><span style="margin-left:auto">Review mock-up &middot; fictional data</span></div>
<main class="device-wrap" id="main">
 <div class="row" role="group" aria-label="Screen state" style="justify-content:center">
  ${d.variants.map((v, i) => `<button class="rb-toggle" type="button" data-hash="${v[1]}" aria-pressed="${i === 0}" style="min-height:36px">${esc(v[0])}</button>`).join('')}
  <a class="rb-toggle" href="${d.src}" style="text-decoration:none;display:inline-flex;align-items:center;min-height:36px">Open full size ${icon('ext', 14)}</a>
 </div>
 <div class="device ${d.type}"><iframe id="frame" title="${esc(d.name)}" src="${d.src}#embed=1&amp;${first}"></iframe></div>
</main>
<script>
(function () {
  var frame = document.getElementById('frame');
  var base = ${JSON.stringify(d.src)};
  document.querySelectorAll('[data-hash]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-hash]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var h = b.getAttribute('data-hash');
      /* A fresh load keeps drawers and states predictable; a hash-only change would not reset a drawer. */
      frame.src = base + '?r=' + Date.now() + '#embed=1&' + h;
    });
  });
})();
</script>
</body>
</html>
`;
  fs.writeFileSync(OUT + d.file, html);
}

/* ---------------- index ---------------- */
const S = (file, label, hash) => `<a href="${file}#state=${hash}">${label}</a>`;
const GROUPS = [
  ['Foundation and access', [
    ['SCR-00', 'SCR-00.html', 'Design system', 'All', 'R1', 'FR-085, 086, 088', []],
    ['SCR-01', 'SCR-01.html', 'Sign in', 'Signed out', 'R1', 'FR-001', [['Wrong password', 'error'], ['Locked out', 'locked'], ['Session ended', 'expired'], ['Loading', 'loading']], [['Phone', 'SCR-01-phone.html']]],
    ['SCR-02', 'SCR-02.html', 'Forgot and reset password', 'Signed out', 'R2', 'FR-003', [['Link sent', 'sent'], ['New password', 'reset'], ['Password too common', 'toocommon'], ['Needs number and symbol', 'nonumsym'], ['Link used or expired', 'invalid'], ['E-mail off', 'mailoff'], ['Link used (e-mail off)', 'invalidmailoff'], ['Done', 'done']]],
    ['SCR-23', 'SCR-23.html', 'Account and change password', 'All signed in', 'R1', 'FR-002, 009', [['Errors', 'error'], ['Too long', 'toolong'], ['Needs number and symbol', 'nonumsym'], ['Same as e-mail', 'samemail'], ['Too common', 'toocommon'], ['Must change password', 'mustchange'], ['Success', 'success']]],
    ['SCR-24', 'SCR-24.html', 'About', 'All signed in', 'R1', 'FR-010', []],
    ['SCR-25', 'SCR-25.html', 'Navigation and account menu', 'All signed in', 'R1', 'FR-007, 009, 085', [['Account trigger pending', 'acctpending'], ['Account trigger failed', 'acctfailed'], ['Menu button pending', 'menupending'], ['Menu button failed', 'menufailed']], [['Phone, menu open', 'SCR-25-phone.html']]],
    ['SCR-26', 'SCR-26.html', 'No access, not found, error, session ended', 'All', 'R1', 'FR-007, 088', [['404', 'notfound'], ['Server error', 'error500'], ['Session ended', 'expired']]],
  ]],
  ['Work: queues and assignment', [
    ['SCR-03', 'SCR-03.html', 'Task queue (Lead, Admin)', 'Lead, Admin', 'R1 (filters R1+)', 'FR-034 to 039, 041', [['Overdue', 'overdue'], ['Closed (download marker)', 'closed'], ['Ignored', 'ignored'], ['Loading', 'loading'], ['Empty', 'empty'], ['No match', 'nomatch'], ['Error', 'error']], [['Tablet', 'SCR-03-tablet.html']]],
    ['SCR-03', 'SCR-03-engineer.html', 'My tasks (Engineer)', 'Engineer', 'R1', 'FR-033, 034, 036, 037', [['Overdue', 'overdue'], ['Closed (download marker)', 'closed'], ['Ignored', 'ignored'], ['Loading', 'loading'], ['Empty', 'empty'], ['No match', 'nomatch'], ['Error', 'error']], [['Phone', 'SCR-03-phone.html']]],
    ['SCR-04', 'SCR-04.html', 'Assign task, and reassign (R2)', 'Lead, Admin', 'R1; edit R2', 'FR-032, 033, 040, CR-01', [['Validation errors', 'error'], ['Saving', 'submitting'], ['Assigned', 'success'], ['Alerts OFF notice (R2)', 'alertsoff'], ['Reassign (R2)', 'edit']], [['Phone', 'SCR-04-phone.html']]],
  ]],
  ['Estimate: enter, review, approve, export', [
    ['SCR-05', 'SCR-05.html', 'Estimate workspace, guided form (Engineer view: no costs)', 'Engineer', 'R1', 'FR-042 to 057, 087, 102, 104', [['Sub-Assembly (eight fields)', 'assembly'], ['Add under a row (+)', 'addmenu'], ['Tree too deep', 'toodeep'], ['Drag to reorder', 'drag'], ['Move without dragging', 'movemenu'], ['Saved', 'saved'], ['Calculate blocked', 'error'], ['Picture too large', 'imgerror'], ['Unsaved changes', 'leave'], ['Delete part', 'deletepart'], ['Loading', 'loading'], ['Quantity warning', 'qtywarn'], ['Warning, list changed', 'qtywarn2'], ['Prepared', 'submitted'], ['Approved', 'approved'], ['Folder without a link', 'plainfolder']], [['Phone', 'SCR-05-phone.html'], ['Tablet', 'SCR-05-tablet.html']]],
    ['SCR-06', 'SCR-06.html', 'Estimate review, cost view (Lead, Admin view)', 'Lead, Admin', 'R1', 'FR-058 to 065, 070, 100, 104, 106 to 108, CR-01', [['Assembly row (eight fields)', 'assembly'], ['Total cleared', 'cleared'], ['Not calculated', 'draft'], ['Draft after unlock', 'unlocked'], ['Unlocked and changed', 'unlockedcleared'], ['No Tool Cost', 'notool'], ['Rates changed', 'ratechanged'], ['Quantity warning (Recalculate)', 'qtywarn'], ['Warning on this calculation', 'qtywarned'], ['Approved (Lead)', 'approved'], ['Approved (Admin)', 'adminapproved'], ['Cancel approval (Admin)', 'cancel'], ['Approval cancelled (Admin)', 'cancelled'], ['Approval cancelled (Lead)', 'cancelledlead'], ['Remove price (Admin)', 'removeprice'], ['Price removed', 'removed'], ['Ignore RFQ (dialog)', 'ignoredlg'], ['Ignored', 'ignored'], ['Mark as quoted (dialog)', 'quotedlg'], ['Quoted', 'quoted'], ['Changed since download', 'dlstale'], ['Change customer (Lead)', 'changecust'], ['How the total is built (phone layout)', 'built'], ['How the total is built (no count and Not available)', 'builtedge'], ['Loading', 'loading'], ['Error', 'error']], [['Phone', 'SCR-06-phone.html'], ['Tablet', 'SCR-06-tablet.html']]],
    ['SCR-07', 'SCR-07.html', 'Cost details for one row, six stages with formulas', 'Lead, Admin', 'R1', 'FR-058, 059, 060, 026, 100', [['Material Not applicable', 'notapplicable'], ['Total cleared', 'cleared'], ['Loading', 'loading'], ['Error', 'error']], [['Phone', 'SCR-07-phone.html']]],
    ['SCR-08', 'SCR-08.html', 'Approve and lock (dialog)', 'Lead, Admin', 'R1', 'FR-062, 101, 103, 104, 106', [['Price changed', 'override'], ['Price changed with reason', 'overridereason'], ['Reason too long', 'reasonlong'], ['Invalid price', 'error'], ['Saving', 'saving'], ['Estimate changed while open', 'stale'], ['Figures recalculated while open', 'recalc'], ['Approval not confirmed', 'unconfirmed'], ['Quantity warning on this calculation', 'qtywarned'], ['Rates changed', 'ratechanged'], ['After an unlock', 'earlier']]],
    ['SCR-09', 'SCR-09.html', 'Unlock (dialog)', 'Lead, Admin', 'R1', 'FR-063', [['Config or rates changed', 'changed'], ['Reason missing', 'error'], ['Saving', 'saving']]],
    ['SCR-10', 'SCR-10.html', 'Excel export, the rows in the file', 'Lead, Admin', 'R1', 'FR-066 to 071, 100, 104, 107', [['Total cleared', 'cleared'], ['Not calculated', 'nevercalc'], ['Building file', 'generating'], ['Error', 'error'], ['Empty', 'empty'], ['Approved', 'approved'], ['Just downloaded', 'downloaded'], ['After an unlock', 'earlier'], ['Quantity warning on this calculation', 'qtywarned']]],
  ]],
  ['Masters and administration', [
    ['SCR-11', 'SCR-11.html', 'Process master', 'Admin', 'R1 (prompt R1+)', 'FR-012, 014', [['Saved', 'saved'], ['Add rate', 'add'], ['Customers differ', 'sync'], ['Delete blocked', 'blocked'], ['Loading', 'loading'], ['No match', 'nomatch'], ['Error', 'error']], [['Tablet', 'SCR-11-tablet.html']]],
    ['SCR-12', 'SCR-12.html', 'Customer master', 'Admin', 'R1; list from H1 (CR-04)', 'FR-013, 124, 125, 134', [['List from H1 (CR-04)', 'cr04'], ['Preparing the download', 'cr04dl'], ['Downloaded', 'cr04dlok'], ['Download failed', 'cr04dlerr'], ['Portal busy', 'cr04dlbusy'], ['No customers (from H1)', 'cr04empty'], ['Edit customer', 'edit'], ['New customer', 'new'], ['Reset dialog', 'reset'], ['Delete', 'delete'], ['Delete blocked', 'deleteblocked'], ['Loading', 'loading'], ['Empty', 'empty'], ['No match', 'nomatch'], ['Error', 'error']], [['Phone, from H1', 'SCR-12-phone.html'], ['Tablet, from H1', 'SCR-12-tablet.html']]],
    ['SCR-27', 'SCR-27.html', 'Customer page: all details, phone numbers and rates (CR-04)', 'Admin', 'CR-04 (draft, for review)', 'FR-123 to 128, 135', [['Added by import: all default rates', 'imported'], ['Brought back by import', 'restored'], ['Edit customer', 'edit'], ['Phone numbers edited', 'phones'], ['10 phone numbers', 'phonesmax'], ['Warnings on the form (W01 to W04)', 'warn'], ['Errors on save', 'error'], ['Short name change', 'codechange'], ['Short name (capitals only)', 'codecase'], ['Save failed', 'saveerr'], ['Reset dialog', 'reset'], ['Saved', 'saved'], ['New customer', 'new'], ['Customer added', 'added'], ['Only required fields', 'minimal'], ['Loading', 'loading'], ['Could not load', 'loaderr']], [['Phone', 'SCR-27-phone.html'], ['Tablet', 'SCR-27-tablet.html']]],
    ['SCR-28', 'SCR-28.html', 'Customer import from Excel: file, preview, password, result (CR-04)', 'Admin', 'CR-04 (draft, for review)', 'FR-129 to 134', [['File chosen', 'chosen'], ['Checking the file', 'reading'], ['Preview: to add', 'padd'], ['Preview: to update', 'pupdate'], ['Preview: to restore', 'prest'], ['Preview: problems', 'pprob'], ['Preview: warnings', 'pwarn'], ['Preview: no change', 'psame'], ['Preview: problems only', 'pprobonly'], ['Preview: list downloaded', 'pdl'], ['Preview: download failed', 'pdlerr'], ['Password at Confirm', 'ppw'], ['Wrong password', 'pwerr'], ['Empty password', 'pwempty'], ['Too many wrong passwords', 'pwlocked'], ['Importing', 'confirming'], ['Import failed', 'failed'], ['Preview out of date (409)', 'changed'], ['Result shown again', 'replayed'], ['Result: done', 'done'], ['Result: some skipped', 'partial'], ['File rejected: heading missing', 'rejected'], ['File rejected: heading twice', 'rejdup'], ['File rejected: unnamed column', 'rejnohead'], ['File rejected: sheet missing', 'rejsheet'], ['File rejected: no customers', 'rejnone'], ['File rejected (too many customers)', 'rejmany'], ['File rejected: could not open', 'rejopen'], ['Refused: list downloaded', 'rejdl'], ['Refused (heading twice) and list downloaded (no count)', 'rejdlx'], ['Refused (sheet missing) and list downloaded (1 customer)', 'rejdl1'], ['Refused (no customers) and list downloaded (none)', 'rejdl0'], ['File help: list downloaded', 'helpdl'], ['File rejected: type', 'badfile'], ['File rejected: over 1 MB', 'toobig'], ['Nothing to import', 'nothing'], ['Preview expired', 'expired'], ['Could not check', 'error'], ['Portal busy', 'busy'], ['Upload not readable', 'malformed']], [['Phone', 'SCR-28-phone.html'], ['Tablet', 'SCR-28-tablet.html']]],
    ['SCR-13', 'SCR-13.html', 'Materials, exchange rates, treatment list', 'Admin', 'R1', 'FR-015 to 018', [['Duplicate name', 'dup'], ['Specific gravity 0', 'sg'], ['Delete', 'delete'], ['Delete blocked', 'deleteblocked'], ['Loading', 'loading'], ['Error', 'error']]],
    ['SCR-14', 'SCR-14.html', 'Users', 'Admin', 'R1; hand-over R2', 'FR-004, 005, 006', [['Add user', 'add'], ['Second Admin refused', 'adminerror'], ['Edit user', 'edit'], ['Edit own row', 'editown'], ['Edit with second Admin refused', 'editadmin'], ['Form did not open', 'dialogfail'], ['Password too common', 'toocommon'], ['Needs number and symbol', 'nonumsym'], ['Reset password', 'reset'], ['Password same as e-mail', 'samemail'], ['Reset: needs number and symbol', 'resetweak'], ['Deactivate', 'deactivate'], ['Hand over (R2)', 'handover'], ['Hand over: wrong password', 'handoverpw'], ['Loading', 'loading'], ['Error', 'error']]],
    ['SCR-16', 'SCR-16.html', 'Audit log and change history', 'Admin', 'R1; config events R2', 'FR-011, 079, 104, 107, 108', [['Customer entries (CR-04)', 'cr04'], ['Configuration events', 'config'], ['No entries match', 'empty'], ['No entries yet', 'none'], ['Loading', 'loading'], ['Error', 'error']]],
    ['SCR-15', 'SCR-15.html', 'Settings: Last backup line, e-mail alerts', 'Admin', 'R1 core (Last backup); R2 (alerts)', 'FR-019, 105', [['OFF', 'off'], ['Test sent', 'testok'], ['Test failed', 'testfail'], ['Sender not allowed', 'testsender'], ['Backup late', 'backuplate'], ['Backup late (no good backup yet)', 'backupnever'], ['Disk nearly full', 'diskfull'], ['Save failed', 'saveerr'], ['Loading', 'loading']]],
  ]],
  ['Release 2: configuration, settings, alerts', [
    ['SCR-17', 'SCR-17.html', 'Fields and formulas, column list (Admin)', 'Admin', 'R2', 'FR-072', [['Loading', 'loading'], ['Error', 'error']]],
    ['SCR-17', 'SCR-17-lead.html', 'Fields and formulas (Lead, view only)', 'Lead', 'R2', 'FR-072, 060', []],
    ['SCR-18', 'SCR-18.html', 'Formula editor', 'Admin', 'R2', 'FR-073, 022, 023, 080', [['Unknown name', 'unknown'], ['Syntax error', 'syntax'], ['Loop', 'cycle'], ['Edit BL (SUM)', 'bl'], ['No sample row', 'nosample'], ['Result Not available', 'navail'], ['Password step', 'pwd'], ['Wrong password', 'pwerr'], ['Too many attempts', 'pwlocked'], ['Saved', 'saved']]],
    ['SCR-19', 'SCR-19.html', 'Insert field, with letter preview', 'Admin', 'R2', 'FR-074, 075', [['Step 1', 'step1'], ['Step 2 errors', 'error'], ['Step 3 preview', 'preview'], ['Saved', 'saved']]],
    ['SCR-20', 'SCR-20.html', 'Delete field (dialogs)', 'Admin', 'R2', 'FR-076, 080', [['Blocked by formulas', 'blocked'], ['Confirm', 'confirm'], ['Wrong password', 'pwerr'], ['Too many attempts', 'pwlocked']]],
    ['SCR-21', 'SCR-21.html', 'Checkpoints and versions: revert, delete, Deleted checkpoints with restore and delete permanently (CR-03)', 'Admin', 'R2; CR-03 (draft, for review)', 'FR-077 to 080, 141, 142', S21.slice(1), [['Phone', 'SCR-21-phone.html'], ['Tablet', 'SCR-21-tablet.html']]],
    ['SCR-22', 'SCR-22.html', 'E-mail alert previews', 'Engineer receives', 'R2', 'FR-081 to 084', [['Folder without a link', 'assignedplain'], ['Overdue', 'overdue'], ['Daily digest', 'digest'], ['Alerts OFF', 'off']]],
  ]],
];

function buildIndex() {
  let rowsHtml = '';
  let count = 0, states = 0;
  GROUPS.forEach((g) => {
    rowsHtml += `<tr><th colspan="6" scope="colgroup" style="background:var(--nav);color:#fff;text-transform:none;letter-spacing:0;font-size:var(--fs-body)">${g[0]}</th></tr>`;
    g[1].forEach((r) => {
      count++;
      const st = (r[6] || []).map((s) => `<a href="${r[1]}#state=${s[1]}">${s[0]}</a>`).join(' &middot; ');
      states += (r[6] || []).length;
      const dev = (r[7] || []).map((d) => `<a href="${d[1]}">${d[0]}</a>`).join(' &middot; ');
      rowsHtml += `<tr><td class="mono t-strong nowrap">${r[0]}</td><td><a class="t-strong" href="${r[1]}">${r[2]}</a><div class="t-label t-muted">${r[3]} &middot; ${r[4]}</div></td><td class="hide-md">${r[5]}</td><td>${st || '<span class="t-faint">One state</span>'}</td><td>${dev || '<span class="t-faint">Responsive</span>'}</td></tr>`;
    });
  });
  const html = `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Screens for review · Accucut RFQ Portal</title>
<meta name="description" content="Review mock-ups of every screen of the Accucut RFQ Portal, with fictional data.">
<meta name="robots" content="noindex, nofollow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Accucut RFQ Portal">
<meta property="og:title" content="Screens for review · Accucut RFQ Portal">
<meta property="og:description" content="Review mock-ups of every screen of the Accucut RFQ Portal, with fictional data.">
<link rel="icon" href="../assets/accucut-logo.jpg">
<link rel="stylesheet" href="screens.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
<header class="topbar" style="position:static"><a class="brand" href="index.html"><img src="../assets/accucut-logo.jpg" width="56" height="56" alt="AccuCut logo"><span><span class="brand-name">ACCUCUT LASERS</span> <span class="brand-sub">RFQ Portal &middot; screens for review</span></span></a></header>
<main class="page" id="main">
 <div class="stack-sm"><h1 class="t-heading">Screens for review (G3)</h1><p class="t-body t-muted">Review mock-ups, not production code. Developers rebuild them with shadcn/ui. All names, part numbers, rates and prices are invented. Version 0.5, 2026-11-02 (architecture v0.8 and SPEC v1.10: the whole-order rule with a parent showing only its own row, Warn for a row that costs 0, every calculated figure cleared on any input change, no Excel file until a calculation is current, the approved price kept until a new approval or the Admin removes it, Cancel approval and Remove price for the Admin, the rate-change notice, the optional Part Model and the Last backup line). Specification: <a href="../ux-spec.md">docs/03-ux/ux-spec.md</a>.</p></div>
 <section class="card" aria-labelledby="cr03-t" style="border-top:4px solid var(--primary)"><div class="card-head"><h2 id="cr03-t" class="t-sub">What changed: checkpoints include master data, and a checkpoint can be deleted (CR-03)</h2></div><div class="card-body"><ul class="stack-sm">
  <li>${icon('check', 16)} <span><strong>A checkpoint holds the configuration and the master data</strong> (process rates, materials, exchange rates, the Treatment / Color list and each customer's own rates; never customer details, estimates or settings). <strong>Changed 23 Dec: the "What it holds" column is gone,</strong> on every width. "Configuration only" is now one short note in the revert dialog. A row is "Current" only when both match now. <a href="SCR-21.html">SCR-21</a>, <a href="SCR-21.html#state=saving">saving</a>, <a href="SCR-21.html#state=samestate">same state warning</a>, <a href="SCR-21.html#state=revertold">the revert note</a>. <strong>Changed 23 Dec, second review: a name is unique across the list and Deleted checkpoints together.</strong> A save with a name that is in the list is refused (<a href="SCR-21.html#state=nameused">name already used</a>), and so is a save with the name of a deleted checkpoint (<a href="SCR-21.html#state=namedeleted">name in Deleted checkpoints</a>, with a link to it). The small "Configuration version" line under each saved time is gone. <strong>For your review.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Revert with master data:</strong> the dialog first checks what would change (read only), then shows counts per master list and how many estimates are affected (Draft, Prepared, and Approved or Quoted), asks for your password, and saves an automatic checkpoint first. The result shows the counts and "Undo this revert". <a href="SCR-21.html#state=revertloading">Checking</a>, <a href="SCR-21.html#state=revertfail">check failed</a>, <a href="SCR-21.html#state=revert">dialog</a>, <a href="SCR-21.html#state=revertm">master data only</a>, <a href="SCR-21.html#state=revertnone">nothing to revert</a>, <a href="SCR-21.html#state=revertchanged">something changed</a>, <a href="SCR-21.html#state=revertblocked">refused</a>, <a href="SCR-21.html#state=revertblockedmany">refused, many rows</a>, <a href="SCR-21.html#state=revertblockedold">refused, configuration only</a>, <a href="SCR-21.html#state=reverted">result</a>, <a href="SCR-21.html#state=revertedm">result, master data only</a>. <strong>For your review.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Delete a checkpoint (Admin):</strong> it moves to Deleted checkpoints, so it leaves the list and cannot be reverted to until it is restored there. Your password is asked. The checkpoint that matches now and an automatic "Before revert" checkpoint carry a warning. "Original configuration" has no Delete. <a href="SCR-21.html#state=delete">Dialog</a>, <a href="SCR-21.html#state=deletecurrent">matches now</a>, <a href="SCR-21.html#state=deleteauto">undo point</a>, <a href="SCR-21.html#state=deletelocked">too many attempts</a>, <a href="SCR-21.html#state=deleted">done</a>. <strong>Words changed 23 Dec. For your review.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Deleted checkpoints (Admin), new 23 Dec:</strong> a view like a recycle bin, opened from the button at the top of the checkpoints list. Each deleted checkpoint can be <strong>restored</strong> (back in the list exactly as it was) or <strong>deleted permanently</strong> (it can no longer be restored in the portal; backup copies made before still hold it). Both ask for your password. <a href="SCR-21.html#state=bin">The view</a>, <a href="SCR-21.html#state=binempty">empty</a>, <a href="SCR-21.html#state=restore">restore</a>, <a href="SCR-21.html#state=restoredone">restored</a>, <a href="SCR-21.html#state=purge">delete permanently</a>, <a href="SCR-21.html#state=purgecurrent">matches now</a>, <a href="SCR-21.html#state=purgeauto">undo point</a>, <a href="SCR-21.html#state=purgelocked">too many attempts</a>, <a href="SCR-21.html#state=undogone">undo point deleted</a>, and the two new kinds in <a href="SCR-16.html#state=config">the audit log</a>. <strong>For your review.</strong></span></li>
  <li>${icon('shield', 16)} <span><strong>Names and counts only.</strong> No rate or value is shown on this screen (NFR-002).</span></li>
 </ul></div></section>
 <section class="card" aria-labelledby="cr04-t" style="border-top:4px solid var(--primary)"><div class="card-head"><h2 id="cr04-t" class="t-sub">What changed: customer master, a page for each customer, Excel import (CR-04)</h2></div><div class="card-body"><ul class="stack-sm">
  <li>${icon('check', 16)} <span><strong>The Customers list keeps today's columns.</strong> A click or tap anywhere on a row opens the customer's page, and the customer name is a real link for the keyboard. The Phone column shows every number the customer has. "Download the current list" (Admin only, active customers only) and "Import from Excel" join the header. <a href="SCR-12.html#state=cr04">SCR-12, list from H1</a>, <a href="SCR-12.html#state=cr04dlok">downloaded</a>. <strong>For your review.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>A page for each customer:</strong> all fields, any number of phone numbers, one e-mail address, and the Rates. A customer made by an import shows "All default" rates. Only Short name and Customer name are required; a value that looks wrong warns and still saves. <a href="SCR-27.html">SCR-27</a>, <a href="SCR-27.html#state=imported">added by import</a>, <a href="SCR-27.html#state=edit">edit</a>, <a href="SCR-27.html#state=phones">phone numbers</a>, <a href="SCR-27.html#state=warn">warnings</a>, <a href="SCR-27.html#state=codechange">short name change</a>. <strong>For your review.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Excel import, Admin only, in the format of your workbook (sheet "Customer Master", S.No to GSTIN):</strong> choose a file (up to 1 MB), read the preview in groups (to add, to update, <strong>to restore</strong>, problem rows, warnings, no change), download the current list, tick the box when something is cleared, then <strong>type your password</strong> to confirm. The result shows what was applied beside what was previewed, and lists the customers brought back. <a href="SCR-28.html#state=pupdate">Update</a>, <a href="SCR-28.html#state=prest">restore</a>, <a href="SCR-28.html#state=pprob">problems</a>, <a href="SCR-28.html#state=ppw">password</a>, <a href="SCR-28.html#state=pwerr">wrong password</a>, <a href="SCR-28.html#state=partial">result</a>, <a href="SCR-28.html#state=rejected">file refused</a>. <strong>For your review. No code starts until you confirm these screens (DL-737).</strong></span></li>
  <li>${icon('shield', 16)} <span><strong>Invented data only.</strong> The delivery lead's real customer list was not opened. The Engineer and the Lead see none of this data (NFR-002).</span></li>
 </ul></div></section>
 <section class="card" aria-labelledby="cr02-t" style="border-top:4px solid var(--primary)"><div class="card-head"><h2 id="cr02-t" class="t-sub">What changed: customer feedback of 30/11/2026 (CR-02)</h2></div><div class="card-body"><ul class="stack-sm">
  <li>${icon('check', 16)} <span><strong>Main Assembly and Sub-Assembly keep eight fields:</strong> Sl No, Part Number, Part Model, Description, Material in Drawing, Material Considered, Treatment / Color and Qty / Assy. Their form has two cards, they show no price and no cost details, and they add nothing to the totals. <a href="SCR-05.html#state=assembly">SCR-05, Sub-Assembly</a>, <a href="SCR-06.html#state=assembly">SCR-06, assembly row</a>. <strong>Built.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>A Sub-Assembly can hold Sub-Assemblies,</strong> up to 10 levels deep (a Main Assembly is level 1). Below level 10 the add is refused: "${L.TOO_DEEP}" <a href="SCR-05.html#state=addmenu">The "+" menu</a>, <a href="SCR-05.html#state=toodeep">the refusal</a>. <strong>Built.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Excel download, two tabs:</strong> "Quotation" (values) and "With formulas" (the same rows with live formulas). <a href="SCR-10.html">SCR-10</a>. <strong>Built.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Dates are dd/mm/yyyy</strong> on every screen, for example 06/11/2026, 17:00 IST. The date pickers follow the PC region (English (India) or English (UK)). <a href="SCR-03.html">SCR-03</a>, <a href="SCR-16.html">SCR-16</a>. <strong>Built.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Tool Cost tile:</strong> "Price per Tool Cost" is now "Tool Cost" and shows the total Tool Cost. <a href="SCR-06.html">SCR-06</a>. <strong>Built.</strong></span></li>
 </ul></div></section>
 <section class="card" aria-labelledby="cr01-t" style="border-top:4px solid var(--primary)"><div class="card-head"><h2 id="cr01-t" class="t-sub">What changed: customer feedback of 17/11/2026 (CR-01)</h2></div><div class="card-body"><ul class="stack-sm">
  <li>${icon('check', 16)} <span><strong>Name:</strong> "Quotation Portal" is now "RFQ Portal" on every screen and e-mail. "ACCUCUT LASERS" is unchanged. <strong>Built: before G8.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Compact input and output screens:</strong> the eight input sections sit side by side with several fields to a row, and the output tiles and cost-detail rows are tighter. <a href="SCR-05.html">SCR-05 inputs</a>, <a href="SCR-06.html">SCR-06 review</a>, <a href="SCR-07.html">SCR-07 cost details</a>. <strong>Built: before G8.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Parts tree with five kinds of row</strong> (Main Assembly, Sub-Assembly, Part, Sub-part, Fastener), each shown by its own icon in the manner of a CAD feature tree, with arrows to open and close branches, and a "+" next to each row that offers only what may go under it. "Part" or "Sub-part" is named automatically. More than one main assembly can be added. Fasteners stay in the input section too. A small toolbar under a row (shown on the hovered or focused row with a mouse, and on the open row with a finger) holds "−" to delete it and a handle to drag it to a new place (or Move up / Move down). <a href="SCR-05.html#state=addmenu">See the "+" menu open</a>, <a href="SCR-05.html#state=drag">a row being dragged</a>. <strong>Built: before G8, after the rest of the remaining work.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Assign task:</strong> Customer Name, Customer Short Name (from the <a href="SCR-12.html">Customer master</a>) and Subject (project name); Title and Subject are required. Only a Lead or Admin sets or changes the customer. <a href="SCR-04.html">SCR-04</a>, <a href="SCR-06.html#state=changecust">change customer</a>. <strong>Built: before G8.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Statuses:</strong> Draft, Prepared (was Submitted), Approved, Quoted (a button after the quote is sent) and Ignored (remarks required, can be restored, own tab). <a href="SCR-06.html#state=ignoredlg">Ignore</a>, <a href="SCR-06.html#state=quotedlg">Mark as quoted</a>, <a href="SCR-03.html#state=ignored">Ignored tab</a>. <strong>Built: before G8, after the rest of the remaining work.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Downloaded marker</strong> (not a status): "Downloaded 2&times;, last by whom and when", turning amber "Changed since download" if the estimate is approved again afterwards. <a href="SCR-03.html#state=closed">Queue, Closed tab</a>, <a href="SCR-06.html#state=dlstale">on the estimate</a>. <strong>Built: before G8, follows the statuses.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>Excel file name:</strong> &lt;Customer Short Name&gt;_&lt;Subject&gt;_&lt;DD-MM-YYYY&gt;.xlsx, with the download date. <a href="SCR-10.html">SCR-10</a>. <strong>Built: before G8.</strong></span></li>
  <li>${icon('check', 16)} <span><strong>E-mail on assignment</strong> to the Engineer, from noreply@ the company domain (Google Workspace), with the Lead copied and as Reply-To. <a href="SCR-22.html">SCR-22</a>. <strong>Built: Release 2.</strong></span></li>
 </ul></div></section>
 <section class="card"><div class="card-head"><h2 class="t-sub">How to review</h2></div><div class="card-body"><ul class="stack-sm">
  <li>${icon('check', 16)} Open any page by double-click. Nothing needs a server, a build or a sign-in.</li>
  <li>${icon('check', 16)} The yellow bar at the top of each screen is review-only. Its buttons switch the screen between its states: default, loading, empty, error, success, and the dialogs. Links in the table below open a state directly.</li>
  <li>${icon('check', 16)} Phone (360 px) and tablet (768 px) links open the real screen inside a device-sized frame. You can also narrow your browser window on any screen.</li>
  <li>${icon('check', 16)} Buttons and links between screens click through the main journeys: queue, estimate, cost details, approve, export.</li>
  <li>${icon('check', 16)} Engineer screens (SCR-03 Engineer, SCR-05, SCR-23, SCR-24 and the Engineer's e-mails) show no amount, rate or formula anywhere. The word &quot;cost&quot; appears only in field names, in the one message the specification fixes and in the About sentence the delivery lead approved as written.</li></ul></div></section>
 <section class="card" aria-label="Screen list"><div class="table-wrap"><table class="table index-table"><caption class="sr-only">All screens, by area</caption><thead><tr><th scope="col">ID</th><th scope="col">Screen, role and release</th><th scope="col" class="hide-md">FRs</th><th scope="col">States</th><th scope="col">Devices</th></tr></thead><tbody>${rowsHtml}</tbody></table></div></section>
 <p class="t-label t-muted">29 screens on ${count} pages (Engineer and Lead variants are separate pages), ${DEVICES.length} phone and tablet frames, ${states} state links. Not designed, by decision: "Copy from part" and "Apply to selected" (rejected), a per-section "Not needed for this part" switch (their answer: no switch), a drawing viewer (next release; room is reserved on SCR-05, use the toggle there), offline use, dark mode and the sample's extras. Wording previews, labelled on the screens: the quantity warning notice on SCR-06, 08 and 10, which uses example rows because the sample estimate has no row with 0 in QTY per Assy.</p>
</main>
<footer class="auth-foot">&copy; Accucut Lasers Pvt Ltd. All rights reserved.</footer>
</body>
</html>
`;
  fs.writeFileSync(OUT + 'index.html', html);
  return { count, states };
}

module.exports = { DEVICES, devicePage, buildIndex };
