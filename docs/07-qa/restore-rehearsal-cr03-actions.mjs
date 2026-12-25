// CR-03 restore rehearsal (AQP-680): the portal actions, through the portal's own API. Plan: restore-rehearsal-cr03-plan.md.
// NOT YET RUN. It refuses any address that is not on this machine, so it cannot act on a hosted portal. It prints no password
// and no cookie. Settings are environment variables: AQP680_APP_ORIGIN, AQP680_ADMIN_EMAIL, AQP680_ADMIN_PASSWORD.
//
//   list                        listed checkpoints, then Deleted checkpoints
//   audit                       the configuration entries of the audit log
//   rate <value>                set the default value of the first Process master rate
//   formula [letter]            add +0 to one formula, which makes a new configuration version
//   save <name> [--confirm]     --confirm saves although the state already has a checkpoint
//   revert <name|auto>          preview, then revert
//   delete <name|auto>          move to Deleted checkpoints
//   restore <name|auto>         from Deleted checkpoints
//   purge <name|auto>           delete permanently, from Deleted checkpoints
//   approve <estimateId> <calculationId>   approve a calculated estimate with an invented price
//                                          (the two IDs come from `restore-rehearsal-cr03.sh estimate`)
//
// `auto` means the one automatic "Before revert" checkpoint.

const env = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

const origin = env('AQP680_APP_ORIGIN').replace(/\/+$/, '');
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) throw new Error('AQP680_APP_ORIGIN must be on this machine');

const jar = new Map();
const remember = (response) => {
  for (const line of response.headers.getSetCookie()) {
    const pair = line.split(';')[0] ?? '';
    const at = pair.indexOf('=');
    if (at > 0) jar.set(pair.slice(0, at), pair.slice(at + 1));
  }
};
const cookie = () => [...jar].map(([name, value]) => `${name}=${value}`).join('; ');

async function signIn() {
  const token = await fetch(`${origin}/api/auth/csrf`);
  remember(token);
  const { csrfToken } = await token.json();
  const answer = await fetch(`${origin}/api/auth/callback/credentials`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookie(), origin },
    body: new URLSearchParams({ csrfToken, email: env('AQP680_ADMIN_EMAIL'), password: env('AQP680_ADMIN_PASSWORD'), json: 'true' }),
  });
  remember(answer);
  const { url } = await answer.json();
  if (!answer.ok || new URL(url, origin).searchParams.get('error') !== null) throw new Error('sign-in refused');
}

async function call(method, path, body) {
  const response = await fetch(`${origin}/api/v1${path}`, {
    method,
    headers: { cookie: cookie(), origin, ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} answered ${response.status}: ${text.slice(0, 500)}`);
  console.log(`${method} ${path} -> ${response.status}`);
  return text ? JSON.parse(text) : null;
}

const listed = async () => (await call('GET', '/config/checkpoints')).checkpoints;
const deleted = async () => (await call('GET', '/config/checkpoints/deleted')).checkpoints;

function pick(rows, wanted) {
  if (!wanted) throw new Error('a checkpoint name is needed');
  const found = rows.filter((row) => (wanted === 'auto' ? row.kind === 'AUTO_BEFORE_REVERT' : row.name === wanted));
  if (found.length !== 1) throw new Error(`expected exactly one checkpoint for "${wanted}", found ${found.length}`);
  return found[0];
}

const password = () => env('AQP680_ADMIN_PASSWORD');

const commands = {
  async list() {
    for (const row of await listed()) console.log(`  listed  | ${row.name} | ${row.kind} | ${row.scope} | current=${row.current} | ${row.savedAt}`);
    for (const row of await deleted()) console.log(`  deleted | ${row.name} | ${row.kind} | ${row.scope} | current=${row.matchesCurrent} | saved ${row.savedAt} | deleted ${row.deletedAt}`);
  },
  async audit() {
    const page = await call('GET', '/audit?limit=200');
    for (const entry of page.entries.filter((e) => e.category?.id === 'config_change')) console.log(`  ${JSON.stringify(entry)}`);
  },
  async rate(value) {
    const { processItems } = await call('GET', '/process-items');
    const item = processItems[0];
    await call('PATCH', `/process-items/${item.id}`, { defaultValue: value });
    console.log(`  ${item.name}: default value set to ${value}`);
  },
  async formula(letter) {
    const { fields } = await call('GET', '/config/fields');
    const current = await call('GET', '/config/current');
    const field = letter ? fields.find((f) => f.letter === letter) : fields.findLast((f) => f.formula !== null && f.systemRole === null);
    if (!field || field.formula === null) throw new Error('no formula field found; pass a column letter');
    const answer = await call('PUT', `/config/fields/${field.id}/formula`, { text: `${field.formula}+0`, password: password(), baseVersion: current.number });
    console.log(`  column ${field.letter}: configuration version ${answer.version}, changed=${answer.changed}`);
  },
  async save(name, flag) {
    await call('POST', '/config/checkpoints', { name, confirmSameState: flag === '--confirm' });
  },
  async revert(name) {
    const target = pick(await listed(), name);
    const preview = await call('GET', `/config/checkpoints/${target.id}/revert-preview`);
    console.log(`  preview: ${preview.outcome} scope=${preview.checkpoint.scope} ${JSON.stringify(preview.masters)}`);
    if (preview.outcome !== 'ready') throw new Error('the preview is not ready; nothing was reverted');
    const answer = await call('POST', `/config/checkpoints/${target.id}/revert`, { password: password(), baseVersion: preview.base.version, baseMasterState: preview.base.masterState });
    console.log(`  reverted: ${JSON.stringify(answer.masters)}`);
  },
  async delete(name) {
    await call('DELETE', `/config/checkpoints/${pick(await listed(), name).id}`, { password: password() });
  },
  async restore(name) {
    await call('POST', `/config/checkpoints/deleted/${pick(await deleted(), name).id}/restore`, { password: password() });
  },
  async purge(name) {
    await call('DELETE', `/config/checkpoints/deleted/${pick(await deleted(), name).id}`, { password: password() });
  },
  async approve(estimateId, calculationId) {
    if (!estimateId || !calculationId) throw new Error('approve needs <estimateId> <calculationId>');
    await call('POST', `/estimates/${estimateId}/approve`, { calculationId, price: '1000.00' });
  },
};

const [command, ...args] = process.argv.slice(2);
if (!Object.hasOwn(commands, command ?? '')) throw new Error(`use: ${Object.keys(commands).join(' | ')}`);
await signIn();
await commands[command](...args);
