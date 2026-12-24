import { deepFreeze } from '../../lib/deep-freeze';
import type { RoleName } from '../../lib/auth/roles';

/**
 * The route manifest (STORY-01.02, architecture sections 4.1, 6 and 8): one table of every page and API route with the
 * roles that may open it. Four things read it, so a role can never be allowed in one place and refused in another:
 *   - `withRoute` takes a handler's roles from its row (API routes);
 *   - `authorizePage` takes a page's roles from its row (pages);
 *   - the navigation (side menu, drawer and `GET /api/v1/me`) lists the rows that carry `nav`, are implemented and allow
 *     the role (`navigation.ts`);
 *   - the tests: the role matrix calls every implemented row as each role, and the completeness test fails when a route
 *     file has no row or a row has no route file.
 *
 * The file is plain data, with no `server-only` and no Next.js import, so the JS budget check (scripts) can read it.
 *
 * A story that adds a route adds its row in the same change; one that leaves a row `planned` has no route file yet, and
 * a planned row is neither reachable nor listed in the menu. The `planned` rows below are proposed from the screen list
 * (SPEC section 9, UX spec section 4, SCR-25) and the page addresses of architecture section 6; the story that builds
 * the page confirms or corrects the address. Engineer rows are the ones that list `ENGINEER`: nothing else is reachable
 * to an Engineer, whatever the menu shows (BR-003, NFR-001). A path has one row for each set of roles: when the methods of one file differ in who may call
 * them (`GET` and `POST` of `/api/v1/tasks`), each method has its own row, and `findRoute` takes the row that lists the method.
 */

export type HttpMethod = 'GET' | 'HEAD' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** `'public'` is for the sign-in page and next-auth's own routes: no session is needed. Otherwise the roles allowed. */
export type RouteAccess = 'public' | ReadonlyArray<RoleName>;

/** The names of the icons the menu draws; the mapping to the drawing is in the page frame (`portal-frame-props.tsx`). */
export type NavIcon =
  | 'list-checks'
  | 'house'
  | 'palette'
  | 'user-plus'
  | 'database'
  | 'users-round'
  | 'package'
  | 'sliders'
  | 'flag'
  | 'users'
  | 'settings'
  | 'scroll-text'
  | 'info';

/** The order of the menu's groups (SCR-25). `Review` is the non-production reference page and comes last. */
export const NAV_GROUP_ORDER = ['Work', 'Masters', 'Configuration', 'Administration', 'Help', 'Review'] as const;

export type NavGroupName = (typeof NAV_GROUP_ORDER)[number];

export interface NavMeta {
  readonly group: NavGroupName;
  readonly label: string;
  /** Where it sits within its group, ascending. */
  readonly order: number;
  readonly icon: NavIcon;
  /** A different label for a role, for example "My tasks" for an Engineer. */
  readonly labelFor?: Readonly<Partial<Record<RoleName, string>>>;
}

export interface RouteRow {
  /** A Next.js route pattern: `/queue`, `/estimates/[code]`, `/api/v1/me`. No route group. */
  readonly path: string;
  readonly kind: 'page' | 'api';
  readonly methods: ReadonlyArray<HttpMethod>;
  readonly roles: RouteAccess;
  /** `implemented` has a route file; `planned` does not, and is not reachable. */
  readonly status: 'implemented' | 'planned';
  /** The release that builds it (PRD). */
  readonly stage: 'R1' | 'R2';
  /** The screen it shows, for a page. */
  readonly screen?: string;
  /** Present when the route is a menu entry; only a page with a fixed address can be one. */
  readonly nav?: NavMeta;
  /**
   * A route that a person who still has to set a new password may use (STORY-01.05 AC-5, FR-004): the account page and the change itself.
   * Every other page redirects to the account page and every other API route answers 403 `PASSWORD_CHANGE_REQUIRED` until the flag is
   * cleared. Deny by default: a row without this is closed to them.
   */
  readonly mustChangeAllowed?: true;
  /** A review page that a production build answers "not found" for (`/design-system`). */
  readonly hiddenInProduction?: true;
  /**
   * A route that exists only when `NODE_ENV` is `test` and answers 404 everywhere else (STORY-01.03 AC-4: the negative control
   * of the confidentiality scan). It is public, so it is in no role's list; the scan iterates the roles' rows and so never
   * counts it as an Engineer route. At most one row carries it (`tests/unit/http-route-manifest.test.ts`).
   */
  readonly testOnly?: true;
}

const ALL_ROLES: ReadonlyArray<RoleName> = ['ADMIN', 'LEAD', 'ENGINEER'];
const ADMIN_AND_LEAD: ReadonlyArray<RoleName> = ['ADMIN', 'LEAD'];
const ADMIN_ONLY: ReadonlyArray<RoleName> = ['ADMIN'];

const ROWS: ReadonlyArray<RouteRow> = [
  // ---- Implemented -------------------------------------------------------------------------------------------------
  { path: '/sign-in', kind: 'page', methods: ['GET'], roles: 'public', status: 'implemented', stage: 'R1', screen: 'SCR-01' },
  { path: '/api/auth/[...nextauth]', kind: 'api', methods: ['GET', 'POST'], roles: 'public', status: 'implemented', stage: 'R1' },
  // STORY-09.07 (SCR-02, architecture section 6 "Forgot password" and "Reset password"). Reset a password by an e-mailed link: four public rows, because the person cannot sign in. The two pages are open to
  // a signed-in person too (no redirect), and neither API route reads a session, so `mustChangeAllowed` has nothing to decide on a public row. The API routes are declared with `withPublicRoute`.
  { path: '/forgot-password', kind: 'page', methods: ['GET'], roles: 'public', status: 'implemented', stage: 'R2', screen: 'SCR-02' },
  { path: '/reset-password', kind: 'page', methods: ['GET'], roles: 'public', status: 'implemented', stage: 'R2', screen: 'SCR-02' },
  { path: '/api/v1/account/password/forgot', kind: 'api', methods: ['POST'], roles: 'public', status: 'implemented', stage: 'R2' },
  { path: '/api/v1/account/password/reset', kind: 'api', methods: ['POST'], roles: 'public', status: 'implemented', stage: 'R2' },
  // STORY-10.04 (architecture sections 9.4, 9.9). The health check the Windows install, the update and the uptime monitor call: public, no input, answers `ok` or `unavailable` and nothing else.
  { path: '/api/health', kind: 'api', methods: ['GET'], roles: 'public', status: 'implemented', stage: 'R1' },
  {
    path: '/queue',
    kind: 'page',
    methods: ['GET'],
    roles: ALL_ROLES,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-03',
    nav: { group: 'Work', label: 'Task queue', order: 10, icon: 'list-checks', labelFor: { ENGINEER: 'My tasks' } },
  },
  // AQP-530 (DEF-164): "/" is not a page of its own. It checks the person, then redirects to their landing page (`HOME_PATH`). The row stays because `authorizePage('/')` needs it,
  // and it carries no `nav`: the menu's first item (Task queue, My tasks) is the landing page, so a "Home" item would be a second link to the same page (ux-spec section 4).
  { path: '/', kind: 'page', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  {
    path: '/design-system',
    kind: 'page',
    methods: ['GET'],
    roles: ALL_ROLES,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-00',
    nav: { group: 'Review', label: 'Design system', order: 10, icon: 'palette' },
    hiddenInProduction: true,
  },
  { path: '/api/v1/me', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-01.04 (SCR-14). The Admin only; the address `/users` and the three API paths are as architecture section 6 plans them.
  {
    path: '/users',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_ONLY,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-14',
    nav: { group: 'Administration', label: 'Users', order: 10, icon: 'users' },
  },
  { path: '/api/v1/users', kind: 'api', methods: ['GET', 'POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/users/[id]', kind: 'api', methods: ['PATCH'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/users/[id]/password-reset', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-01.09 (SCR-14's Hand over Admin role; architecture section 6 "Hand over Admin": A only, step-up): the Admin hands the role to another active person with their own password, which the route checks in the same
  // request (`verifyStepUp`, STORY-06.14). Only the Admin is listed, so a Lead and an Engineer are refused 403 before the ID is looked at.
  { path: '/api/v1/users/[id]/admin-handover', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  // STORY-01.07 (SCR-16). The Admin only. The API has GET and nothing else: the log has no write route (PATCH, PUT and DELETE are 405).
  {
    path: '/audit',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_ONLY,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-16',
    nav: { group: 'Administration', label: 'Audit log', order: 30, icon: 'scroll-text' },
  },
  { path: '/api/v1/audit', kind: 'api', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-02.01 (SCR-11). The Admin only (BR-004). Story 02.08 adds `/process-items/{id}/propagation`, below.
  {
    path: '/masters/process',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_ONLY,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-11',
    nav: { group: 'Masters', label: 'Process master', order: 10, icon: 'database' },
  },
  { path: '/api/v1/process-items', kind: 'api', methods: ['GET', 'POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/process-items/[id]', kind: 'api', methods: ['PATCH', 'DELETE'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-02.08 (SCR-11 "Customers differ"): Save choices after a changed default. The Admin only, like the rest of the Process Master.
  { path: '/api/v1/process-items/[id]/propagation', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-02.03 (SCR-13, the Materials tab). The page and the two Admin routes are the Admin's (BR-004); `DELETE /materials/{id}` is the Admin's too (STORY-02.07
  // AC-6, the delete of a material no open estimate uses). `/api/v1/options/materials` is the one route of the story that every role may call (AC-4): IDs, names and Material
  // Considered, and no rate of any kind, so the cost scan covers it as an Engineer route. The nav entry is the page's, from the planned row.
  {
    path: '/masters/materials',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_ONLY,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-13',
    nav: { group: 'Masters', label: 'Materials and lists', order: 30, icon: 'package' },
  },
  { path: '/api/v1/materials', kind: 'api', methods: ['GET', 'POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/materials/[id]', kind: 'api', methods: ['PATCH', 'DELETE'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/options/materials', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-02.04 (SCR-13, the Exchange rates tab). The Admin only (BR-004); an Engineer never receives a rate (BR-003), so the route is in no Engineer list.
  // The tab is in the page of the Materials row above: no new page, no new menu entry.
  { path: '/api/v1/exchange-rates', kind: 'api', methods: ['GET', 'PUT'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-02.05 (SCR-13, the Treatment / Color tab). The Admin only (BR-004); the tab is in the page of the Materials row above. `/api/v1/options/treatments` is
  // the one route of the story that every role may call (AC-5): IDs and names, "Other" included, and no rate of any kind, so the cost scan covers it as an Engineer route.
  { path: '/api/v1/treatments', kind: 'api', methods: ['GET', 'POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/treatments/[id]', kind: 'api', methods: ['PATCH', 'DELETE'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/options/treatments', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-01.05 (SCR-23). Every role. The page and the change are the two routes open to a person who must set a new password first (`mustChangeAllowed`).
  { path: '/account', kind: 'page', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1', screen: 'SCR-23', mustChangeAllowed: true },
  { path: '/api/v1/account/password', kind: 'api', methods: ['POST'], roles: ALL_ROLES, status: 'implemented', stage: 'R1', mustChangeAllowed: true },
  // STORY-02.02 (SCR-12). The Admin only (BR-004): the list and the edit page are pages (adding a customer is a dialog on the list); `DELETE /customers/{id}` is story 02.07's (AC-6).
  // `/api/v1/options/customers` is the one route of the story that every role may call (AC-5): IDs and names, and no contact detail or rate of any kind, so
  // the cost scan covers it as an Engineer route.
  {
    path: '/masters/customers',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_ONLY,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-12',
    nav: { group: 'Masters', label: 'Customers', order: 20, icon: 'users-round' },
  },
  // CR-04 story 14.01 (AQP-593, AQP-594): the customer page and the New customer page are SCR-27 (the page that replaces the Add customer dialog); the Admin only, refused before anything is read.
  { path: '/masters/customers/[id]', kind: 'page', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1', screen: 'SCR-27' },
  { path: '/masters/customers/new', kind: 'page', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1', screen: 'SCR-27' },
  { path: '/api/v1/customers', kind: 'api', methods: ['GET', 'POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/customers/[id]', kind: 'api', methods: ['PATCH', 'DELETE'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/customers/[id]/reset-rates', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-14.02 (CR-04, SCR-28). The customer import's page and its preview route: the Admin only, and the route is refused before a byte of the body is read (BR-094, NFR-040). The confirm route is story 14.03's.
  { path: '/masters/customers/import', kind: 'page', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1', screen: 'SCR-28' },
  { path: '/api/v1/customers/import/preview', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-14.03 (CR-04, AQP-613): the confirm. The Admin only, refused before a byte of the body is read; the password is the first part of the body and is checked with the shared step-up check before the rest is read (DL-739).
  { path: '/api/v1/customers/import/confirm', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-14.04 (CR-04, SCR-12, SCR-28). The customer list's download: the active customers in the import's columns, for the Admin only, refused before anything is read (BR-094, NFR-040); each download is one audit entry.
  { path: '/api/v1/customers/export', kind: 'api', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/options/customers', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-04.01 (SCR-04). A Lead and an Admin assign (BR-004); an Engineer is refused on all three, with 403 for the routes and SCR-26 for the page (AC-5). The
  // options route is for the same two roles, so it is in no Engineer's list and the cost scan never calls it as an Engineer. Reassign (`PATCH /tasks/{id}`) is story 04.07's, below.
  {
    path: '/assign',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_AND_LEAD,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-04',
    nav: { group: 'Work', label: 'Assign task', order: 20, icon: 'user-plus' },
  },
  { path: '/api/v1/tasks', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // STORY-04.02 (SCR-03). The queue read: every role, because an Engineer's own list is the same call (architecture section 6, "Tasks": A L, E own). It is a second row for the
  // same path, one per method, because the roles differ: the POST row above stays Lead and Admin, so an Engineer's POST is still the fixed 403 before the body is read.
  // The answer is cut to the caller's own tasks by the service, from the session, and parsed with a strict schema that names no cost.
  { path: '/api/v1/tasks', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-04.04. One task and the status of its estimate: every role, because an Engineer's own task is the same call (architecture section 6, "Task detail": A L, E own).
  // One route, one schema: a Lead and an Admin are answered with the same shape, and an Engineer's other-person task is the same 404 as a task that does not exist.
  { path: '/api/v1/tasks/[id]', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-04.07. Reassign or change the deadline (architecture section 6 "Change task": A L): its own row, for the Lead and the Admin only, so an Engineer's PATCH is the fixed 403 before the
  // task is read or the body is parsed. Any Lead or Admin may change any open task, not only one they assigned (decision D-f); the page is `/assign` with the task chosen by `?task=`.
  { path: '/api/v1/tasks/[id]', kind: 'api', methods: ['PATCH'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/options/assign-context', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // STORY-05.01 (SCR-05). Every role opens the address and the server decides what it shows (UX spec section 4): an Engineer the workspace of their own task and SCR-26
  // for any other, a Lead and an Admin the estimate review SCR-06 (STORY-06.02, loaded only for them). The customer is set when the task is assigned and changed through `PUT /estimates/{id}/customer`:
  // an Admin and a Lead only (CR-01 item 6, AQP-390; architecture section 4.11 b). The Engineer sees it read-only, so the route is not in the Engineer's list: an Engineer's PUT is the fixed 403 before the ID is read.
  { path: '/estimates/[code]', kind: 'page', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1', screen: 'SCR-05' },
  { path: '/api/v1/estimates/[id]/customer', kind: 'api', methods: ['PUT'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // STORY-05.02 (SCR-05's parts tree; architecture section 6 "Tree", "Node", "Reorder"): A L, and an Engineer on their own estimate; a write only while this person may change its inputs (`assertEditable`, STORY-06.01). One response
  // schema per route for every role, with no figure in it, so every one is in the Engineer's list and the cost scan calls it.
  { path: '/api/v1/estimates/[id]/tree', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/estimates/[id]/tree/move', kind: 'api', methods: ['POST'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/estimates/[id]/nodes', kind: 'api', methods: ['POST'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/estimates/[id]/nodes/[nodeId]', kind: 'api', methods: ['GET', 'PUT', 'DELETE'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-05.03 (SCR-05's part form; architecture section 6 "Estimate form", "Save inputs"): A L, and an Engineer on their own estimate; a save only while this person may change its inputs. The form is built
  // from the registry through one strict schema with no rate, cost or formula in it, and a save answers with the part's revision and what is stored, so both are in the Engineer's list and the cost scan calls them.
  { path: '/api/v1/estimates/[id]/form', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/estimates/[id]/nodes/[nodeId]/inputs', kind: 'api', methods: ['PATCH'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-05.07 (SCR-05's part picture; architecture section 6 "Image", ADR-013): A L, and an Engineer on their own estimate. `PUT` and `DELETE` change the part's picture, only while this person may change the estimate's inputs; the
  // upload is one multipart file read within a hard cap. `GET /api/v1/images/{id}` serves the stored file for a plain `<img>` to the same three roles, only for the estimate's owner: a picture of a part is no cost data, and the
  // answers carry an ID, a sanitised name and a size, never a rate or a figure, so the cost scan reads them.
  { path: '/api/v1/estimates/[id]/nodes/[nodeId]/image', kind: 'api', methods: ['PUT', 'DELETE'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/images/[id]', kind: 'api', methods: ['GET'], roles: ALL_ROLES, status: 'implemented', stage: 'R1' },
  // STORY-08.01 (SCR-17). The Admin and the Lead (architecture section 6, "Configuration": A L): the list of every field with its letter, kind and formula. A Lead reads it and has no action
  // (the page is told the role and offers none), and the side menu marks it "View only". The two API routes are for the same two roles and are in no Engineer's list, so a formula and a rate
  // name never reach an Engineer (NFR-002); the cost scan covers them as routes an Engineer is refused. The edit routes follow below (STORY-08.02: the formula; insert, delete and revert are stories 08.03 onward).
  {
    path: '/config/fields',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_AND_LEAD,
    status: 'implemented',
    stage: 'R2',
    screen: 'SCR-17',
    nav: { group: 'Configuration', label: 'Fields and formulas', order: 10, icon: 'sliders', labelFor: { LEAD: 'Fields and formulas (view only)' } },
  },
  { path: '/api/v1/config/fields', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/current', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R2' },
  // STORY-08.02 (SCR-18, the formula editor; architecture section 6 "Formula check", "Sample rows" and "Save formula": A, and the save with the Admin's password). The Admin alone (NFR-001): a Lead and an Engineer are refused
  // 403 and a signed-out caller 401, before anything is looked up. The answers hold formulas, rate names and the figures of a stored calculation, so none is in any Engineer's list and the cost scan calls all four as
  // routes an Engineer is refused (NFR-002). The page is opened from SCR-17 and is no menu entry.
  { path: '/api/v1/config/formula-check', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/sample-rows', kind: 'api', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/fields/[id]/formula', kind: 'api', methods: ['PUT'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/config/fields/[id]/formula', kind: 'page', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2', screen: 'SCR-18' },
  // STORY-08.03 (SCR-19, the insert wizard; architecture section 6 "Insert preview" and "Insert field": A, no password step, FR-080). The Admin alone (NFR-001): a Lead and an Engineer are refused 403 and a signed-out caller 401, before anything
  // is looked up. `POST /config/fields` is a row of its own because `GET` of the same file is for the Admin and the Lead. The answers hold formulas and column labels, so none is in any Engineer's list and the cost scan calls all
  // of them as routes an Engineer is refused (NFR-002). The page is opened from SCR-17 ("Insert after") and is no menu entry.
  { path: '/api/v1/config/fields', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/fields/preview', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/insert-options', kind: 'api', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/config/fields/new', kind: 'page', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2', screen: 'SCR-19' },
  // STORY-08.04 (SCR-20, the delete dialog over SCR-17; architecture section 6 "Delete field": A, with the password step, FR-080). The Admin alone (NFR-001): a Lead and an Engineer are refused 403 and a signed-out caller 401, before the
  // field or the body is looked at. The references read is the dialog's own (it must know what uses the field before it asks for a password) and is not in section 6 yet; the answers hold formulas, so neither route is in any
  // Engineer's list and the cost scan calls both as routes an Engineer is refused (NFR-002). The dialog is opened from SCR-17 ("Delete") and has no page of its own.
  { path: '/api/v1/config/fields/[id]', kind: 'api', methods: ['DELETE'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/fields/[id]/references', kind: 'api', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  // STORY-05.09 (SCR-05's Calculate; architecture section 6 "Calculate"): the Engineer's own, on their own draft. Only the Engineer is listed (a Lead's and an Admin's is Recalculate, STORY-06.04), so
  // every other role is refused 403 before the ID is looked at. The answer is `{status, message}` through one strict schema with two literals, so it is in the Engineer's list and the cost scan calls it.
  // STORY-05.12 adds an optional body, `{acknowledge: {inputsRevision}}`, and the 409 `CALCULATE_ACK_REQUIRED` a 0 in QTY per Assy earns a first press (one strict schema, no figure, the same for every role).
  { path: '/api/v1/estimates/[id]/calculate', kind: 'api', methods: ['POST'], roles: ['ENGINEER'], status: 'implemented', stage: 'R1' },
  // STORY-06.04 (SCR-06's Recalculate; architecture section 6 "Recalculate": A L): the Lead's and the Admin's own press, which is the same calculation as the Engineer's Calculate (one service, one path). Only the Lead and the Admin are
  // listed, so an Engineer is refused 403 before the ID is looked at. The answer is the costs view (`costsSchema`), so it is in no Engineer's list and the cost scan calls it as a route an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/recalculate', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // STORY-06.05 (SCR-06's Approve and lock; architecture section 6 "Approve": A L): the guard of an approval. Only the Lead and the Admin are listed, so an Engineer is refused 403 before the ID is looked at. Until STORY-06.06
  // writes the approval, a request that passes the guard is the fixed 501 and nothing is written; every refusal is a fixed sentence that names the missing step and holds no figure, so the cost scan calls it as a route an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/approve', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // STORY-06.08 (SCR-09's Unlock; architecture section 6 "Unlock preview" and "Unlock": A L): what changed since the approval (counts by kind) and the unlock itself. Only the Lead and the Admin are listed, so an Engineer
  // is refused 403 before the ID is looked at. The preview answers two version numbers and counts, the unlock a status and a time; neither is in any Engineer's list, so the cost scan calls both as routes an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/unlock-preview', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/estimates/[id]/unlock', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // CR-02 AQP-521 (SCR-06's Send back to Engineer; DL-523): a Lead or an Admin sends a PREPARED estimate back to the Engineer with a reason. Only the Lead and the Admin are listed, so an Engineer is refused 403 before the ID is
  // looked at. The answer is the status DRAFT and nothing else, so no figure and no ID leave and the cost scan calls it as a route an Engineer is refused (NFR-002). No step-up, as Unlock has none.
  { path: '/api/v1/estimates/[id]/send-back', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // CR-01 item 7C (AQP-400; SCR-06's Mark as quoted; architecture section 4.12 c: A L, no step-up): a Lead or an Admin marks an APPROVED estimate as quoted once the quote has gone to the customer. Only the Lead and the Admin
  // are listed, so an Engineer is refused 403 before the ID is looked at. The answer is the status QUOTED and the marker (a time and a name), so no figure and no ID leave and the cost scan calls it as a route an Engineer is
  // refused (NFR-002). There is no route that un-marks a quote: the only way back is Unlock (A-CR01-3).
  { path: '/api/v1/estimates/[id]/quoted', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // CR-01 item 7D (AQP-401; SCR-06's Ignore and Restore; architecture section 4.12 c: A L, no step-up): a Lead or an Admin sets an estimate aside with remarks, and brings it back. Only the Lead and the Admin are listed, so an
  // Engineer is refused 403 before the ID is looked at. The answers are the status underneath and the layer (a time, a name, the Lead's words) or the status alone, so no figure and no ID leave and the cost scan calls both as
  // routes an Engineer is refused (NFR-002). An ignored estimate is read-only until it is restored: every other estimate route refuses it by its own check (A-CR01-8, DL-304).
  { path: '/api/v1/estimates/[id]/ignore', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/estimates/[id]/restore', kind: 'api', methods: ['POST'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // STORY-06.12 (SCR-06's Cancel approval; architecture sections 4.10 and 6 "Cancel approval": A only, step-up): the Admin cancels an approval with a reason and their password, which the route checks in the same request
  // (`verifyStepUp`, STORY-06.14). Only the Admin is listed, so a Lead and an Engineer are refused 403 before the ID is looked at. The answer is a status and a time, with no price and no ID, so the cost scan calls it as a route an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/approval/cancel', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-06.13 (SCR-06's Remove price; architecture sections 4.10 and 6 "Remove price": A only, step-up): the Admin removes the price of a cancelled approval with their password, which the route checks in the same request
  // (`verifyStepUp`, STORY-06.14). Only the Admin is listed, so a Lead and an Engineer are refused 403 before the ID is looked at. The answer is a time, with no price and no ID, so the cost scan calls it as a route an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/approval/remove-price', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  // STORY-06.02 (SCR-06; architecture section 6 "Cost": A L). The figures of the estimate review, for the Lead and the Admin alone. An Engineer is refused with the fixed 403 before the ID is
  // looked at, and this route is in no Engineer's list, so the cost scan calls it as a route an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/costs', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  // STORY-06.03 (SCR-07; architecture section 6 "Cost details": A L). The six stages of one row with each formula, rate and working, for the Lead and the Admin alone: the page and the read. An Engineer
  // is refused with the fixed 403 (the page: SCR-26 with HTTP 403) before either ID is looked at, and neither row is in any Engineer's list, so the cost scan calls both as routes an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/nodes/[nodeId]/costs', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  { path: '/estimates/[code]/costs/[slNo]', kind: 'page', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1', screen: 'SCR-07' },
  // STORY-02.09 (SCR-15, the Last backup line). The Admin only (BR-004, AC-6): the page and the read. Both are read-only: the page has no control that starts, restores or deletes a
  // backup, and the API has GET (the alert switch and the sender are read there too) and, since STORY-09.02, PUT for them. The rows it reads are `job_runs` (cost data is never in them), so the
  // cost scan covers both as routes an Engineer is refused.
  {
    path: '/settings',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_ONLY,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-15',
    nav: { group: 'Administration', label: 'Settings', order: 20, icon: 'settings' },
  },
  // STORY-09.02 (SCR-15, e-mail alerts): `PUT` saves the switch and the sender, and `POST /settings/test-email` sends one message to the Admin's own address. Admin only, decided before anything is read.
  { path: '/api/v1/settings', kind: 'api', methods: ['GET', 'PUT'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/settings/test-email', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  // STORY-01.03 (AC-4). The scan's negative control: leaks one invented sentinel under NODE_ENV=test and answers 404 anywhere else.
  // Public and `testOnly`, so no role's list holds it and no navigation, menu or role matrix row is made for it.
  { path: '/api/test-only/leak', kind: 'api', methods: ['GET'], roles: 'public', status: 'implemented', stage: 'R1', testOnly: true },

  // STORY-07.01 (SCR-10; architecture section 6 rows "Export" and "Export summary": A L). The Excel file and what the page shows before it, for the Lead and the Admin alone. An Engineer is refused with
  // the fixed 403, and no file, before the ID is looked at (the page: SCR-26 with HTTP 403, before anything is read), and none of the three rows is in any Engineer's list, so the cost scan calls
  // all of them as routes an Engineer is refused (NFR-002).
  { path: '/api/v1/estimates/[id]/export', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  { path: '/api/v1/estimates/[id]/export-summary', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },
  { path: '/estimates/[code]/export', kind: 'page', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1', screen: 'SCR-10' },
  // STORY-CR01.7E (AQP-402; CR-01 item 7c; architecture section 4.12 d): the download marker of the rows of the Closed tab, for the Lead and the Admin alone. The queue's answer is one strict schema for every role and carries
  // no marker, so this is a route of its own: an Engineer is refused with the fixed 403 before the query is read, and it is in no Engineer's list, so the cost scan calls it a route an Engineer is refused (NFR-002).
  { path: '/api/v1/download-markers', kind: 'api', methods: ['GET'], roles: ADMIN_AND_LEAD, status: 'implemented', stage: 'R1' },

  // STORY-08.06 (SCR-21, Checkpoints and versions; architecture section 6 rows "Checkpoints" and "Revert": A, and the revert with the Admin's password, FR-078, FR-080). The Admin alone (NFR-001): a Lead and an Engineer are
  // refused 403 and a signed-out caller 401, before anything is looked up (the page: SCR-26 with HTTP 403). The answers hold a checkpoint's name, a version number and a person's name, never a snapshot or a formula, and
  // none of the three routes is in any Engineer's list, so the cost scan calls all of them as routes an Engineer is refused (NFR-002). The page is a menu entry of the Configuration group.
  { path: '/api/v1/config/checkpoints', kind: 'api', methods: ['GET', 'POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/checkpoints/[id]/revert', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  // CR-03 (AQP-672 C3-3b; ADR-022 Addendum 1 point 1): the revert preview, read only, no password and no audit entry; the Admin alone, like the revert it previews. Counts, names and one opaque hash, never a value (NFR-002).
  { path: '/api/v1/config/checkpoints/[id]/revert-preview', kind: 'api', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  // CR-03 C3-7 (AQP-675; ADR-022 Decision 4, FR-141): the delete of a checkpoint, which hides it, with the Admin's password. The Admin alone, and in no Engineer's list, like the rows above. The answer is 204 with no body.
  { path: '/api/v1/config/checkpoints/[id]', kind: 'api', methods: ['DELETE'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  // CR-03 C3-8 (AQP-678; FR-142; ADR-022 Addendum 2): the Deleted checkpoints view and Restore, for the Admin alone, like every checkpoint route (a Lead and an Engineer: the fixed 403, a signed-out caller 401, before
  // anything is looked up; the page: SCR-26 with HTTP 403). The answers hold a checkpoint's name, numbers, times and people's names, never a snapshot, a hash or a formula, and neither route is in any Engineer's list
  // (NFR-002). The page is reached from the Checkpoints screen and from a delete's notice, not from the menu.
  { path: '/api/v1/config/checkpoints/deleted', kind: 'api', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/checkpoints/deleted/[id]/restore', kind: 'api', methods: ['POST'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  { path: '/api/v1/config/checkpoints/deleted/[id]', kind: 'api', methods: ['DELETE'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2' },
  {
    path: '/config/checkpoints',
    kind: 'page',
    methods: ['GET'],
    roles: ADMIN_ONLY,
    status: 'implemented',
    stage: 'R2',
    screen: 'SCR-21',
    nav: { group: 'Configuration', label: 'Checkpoints', order: 20, icon: 'flag' },
  },
  { path: '/config/checkpoints/deleted', kind: 'page', methods: ['GET'], roles: ADMIN_ONLY, status: 'implemented', stage: 'R2', screen: 'SCR-21' },
  // ---- Planned: Masters (Admin) ------------------------------------------------------------------------------------

  // ---- Help (every role) ---------------------------------------------------------------------------------------------
  // STORY-01.08 (SCR-24). Every role, Engineer included: the page holds fixed words and no data (NFR-002).
  {
    path: '/about',
    kind: 'page',
    methods: ['GET'],
    roles: ALL_ROLES,
    status: 'implemented',
    stage: 'R1',
    screen: 'SCR-24',
    nav: { group: 'Help', label: 'About', order: 10, icon: 'info' },
  },
];

export const ROUTE_MANIFEST: ReadonlyArray<RouteRow> = deepFreeze([...ROWS]);

/** The methods that change nothing, and so need no origin check (architecture section 8, CSRF). */
export const SAFE_METHODS: ReadonlyArray<string> = ['GET', 'HEAD', 'OPTIONS'];

export function isStateChanging(method: string): boolean {
  return !SAFE_METHODS.includes(method.toUpperCase());
}

/** The row for a path and method, or `undefined` when the manifest has none (a route outside it is refused by the tests). */
export function findRoute(path: string, method: HttpMethod, manifest: ReadonlyArray<RouteRow> = ROUTE_MANIFEST): RouteRow | undefined {
  return manifest.find((row) => row.path === path && row.methods.includes(method));
}

/** The page row for a path. */
export function findPage(path: string, manifest: ReadonlyArray<RouteRow> = ROUTE_MANIFEST): RouteRow | undefined {
  return manifest.find((row) => row.kind === 'page' && row.path === path);
}

/** Is this role listed on the row? A public row lists no role: it needs none. Deny by default. */
export function allowsRole(row: RouteRow, role: RoleName): boolean {
  return row.roles === 'public' ? true : row.roles.includes(role);
}
