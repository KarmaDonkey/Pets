/*
  Microsoft sign-in (OAuth 2.0 + PKCE, no server, no secret) and OneDrive, from
  Abroad's onedrive.js. What is different in Pets:
  - Microsoft answers to the shared page Familjeappar/auth.html, which passes
    the answer on here. It finds the app from state = "pets.<random>".
  - A first save never replaces a file that turns out to exist already.
  - A file that cannot be read is an error, never treated as empty.
  Folders others share are only opened by id from an invitation link.
*/
const AUTHORITY = 'https://login.microsoftonline.com/consumers';
// .All is needed to write in a folder someone else has shared with you.
const SCOPES = 'Files.ReadWrite.All offline_access User.Read';
const GRAPH = 'https://graph.microsoft.com/v1.0';
const APPS_FOLDER = 'FamilyApps';
// In the signed-in person's own app folder: what all the family apps use, such as the Claude key. Never shared.
const FAMILY_PATH = '/me/drive/special/approot:/familjeappar.json:';

function fail(code, status) { return Object.assign(new Error(code), { code, status }); }

export function createOneDrive({ clientId, storeKey, redirectUri, app, accountHint, store = localStorage }) {
  const SILENT_KEY = storeKey + '.silentAt', SESSION = app + '.od.';
  const blank = { refreshToken: null, account: '', displayName: '', signInExpired: false, signedOut: false, folder: null, pending: null, hadShared: false, savedRef: '' };
  const cfg = Object.assign({}, blank, read());
  let accessToken = null, expiry = 0, renewing = null;

  function read() { try { return JSON.parse(store.getItem(storeKey)) || {}; } catch (e) { return {}; } }
  function saveCfg() { try { store.setItem(storeKey, JSON.stringify(cfg)); } catch (e) { /* ignore */ } }
  function b64url(bytes) { return btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function random(n) { return b64url(crypto.getRandomValues(new Uint8Array(n))); }
  function lastSilent() { try { return Number(store.getItem(SILENT_KEY)) || 0; } catch (e) { return 0; } }

  async function startLogin({ silent = false, choose = false } = {}) {
    if (silent) { try { store.setItem(SILENT_KEY, String(Date.now())); } catch (e) { return; } }
    const verifier = random(48), state = app + '.' + random(18);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    sessionStorage.setItem(SESSION + 'verifier', verifier);
    sessionStorage.setItem(SESSION + 'state', state);
    sessionStorage.setItem(SESSION + 'hash', location.hash);
    // Where nothing is stored, an invitation would otherwise be lost on the way to Microsoft.
    if (cfg.pending) sessionStorage.setItem(SESSION + 'pending', JSON.stringify(cfg.pending));
    const p = new URLSearchParams({
      client_id: clientId, response_type: 'code', response_mode: 'query', redirect_uri: redirectUri, scope: SCOPES,
      state, code_challenge: b64url(new Uint8Array(hash)), code_challenge_method: 'S256'
    });
    const hint = cfg.account || accountHint();
    if (choose) p.set('prompt', 'select_account');
    else if (hint) p.set('login_hint', hint);
    if (silent) p.set('prompt', 'none');
    location.assign(AUTHORITY + '/oauth2/v2.0/authorize?' + p);
  }

  async function tokenRequest(params) {
    const res = await fetch(AUTHORITY + '/oauth2/v2.0/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(Object.assign({ client_id: clientId, scope: SCOPES }, params)).toString()
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw fail(j.error || 'token_error', res.status);
    accessToken = j.access_token;
    expiry = Date.now() + (j.expires_in || 0) * 1000 - 60000;
    if (j.refresh_token) cfg.refreshToken = j.refresh_token;
    cfg.signInExpired = false; cfg.signedOut = false;
    saveCfg();
  }

  // null when there was nothing to handle, otherwise { ok } or { error, silent }.
  async function handleRedirect() {
    const q = new URLSearchParams(location.search);
    const code = q.get('code'), error = q.get('error'), state = q.get('state');
    if (!code && !error) return null;
    const expected = sessionStorage.getItem(SESSION + 'state'), verifier = sessionStorage.getItem(SESSION + 'verifier');
    history.replaceState(null, '', location.pathname + (sessionStorage.getItem(SESSION + 'hash') || ''));
    try { cfg.pending = cfg.pending || JSON.parse(sessionStorage.getItem(SESSION + 'pending')); } catch (e) { /* ignore */ }
    ['state', 'verifier', 'hash', 'pending'].forEach((k) => sessionStorage.removeItem(SESSION + k));
    if (!verifier || state !== expected) return { error: 'state_mismatch' };
    if (error) {
      const silent = /^(login|interaction|consent|account_selection)_required$/.test(error);
      if (silent) { cfg.signInExpired = true; saveCfg(); }
      return { error, silent };
    }
    try {
      await tokenRequest({ code, redirect_uri: redirectUri, grant_type: 'authorization_code', code_verifier: verifier });
      const me = await (await graph('/me')).json();
      cfg.account = me.mail || me.userPrincipalName || ''; cfg.displayName = me.displayName || '';
      saveCfg();
      return { ok: true };
    } catch (e) { return { error: e.code || 'network' }; }
  }

  async function token() {
    if (accessToken && Date.now() < expiry) return accessToken;
    if (!cfg.refreshToken) throw fail('signed_out', 401);
    renewing = renewing || tokenRequest({ refresh_token: cfg.refreshToken, grant_type: 'refresh_token' }).finally(() => { renewing = null; });
    try { await renewing; } catch (e) {
      if (e.code !== 'invalid_grant' && e.code !== 'interaction_required') throw e;
      cfg.refreshToken = null; accessToken = null; cfg.signInExpired = true; saveCfg();
      throw fail('signed_out', 401);
    }
    return accessToken;
  }

  // At start: sign in without asking, at most once per 10 minutes. Also the
  // very first time, if another family app on this phone knows the account.
  function maybeSilentSignIn() {
    if (cfg.refreshToken || cfg.signedOut || !(cfg.signInExpired || accountHint())) return false;
    if (navigator.onLine === false || Date.now() - lastSilent() < 600000) return false;
    startLogin({ silent: true });
    return true;
  }

  async function graph(path, o = {}) {
    const headers = Object.assign({}, o.headers, { Authorization: 'Bearer ' + await token() });
    const res = await fetch(GRAPH + path, Object.assign({ cache: 'no-store' }, o, { headers }));
    if (!res.ok && !(o.allow || []).includes(res.status)) throw fail('graph', res.status);
    return res;
  }
  const json = (method, body, allow) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), allow });
  const itemPath = (ref, file) => '/drives/' + encodeURIComponent(ref.driveId) + '/items/' + encodeURIComponent(ref.id) + (file ? ':/' + file.split('/').map(encodeURIComponent).join('/') + ':' : '');

  async function ownFolder(path) {
    const res = await graph('/me/drive/root:/' + path.split('/').map(encodeURIComponent).join('/'), { allow: [404] });
    if (res.status === 404) return null;
    const j = await res.json();
    return j.folder ? { driveId: j.parentReference.driveId, id: j.id, mode: 'own' } : null;
  }
  // 409 means another device made it in the meantime; it is read again after.
  async function makeFolder(parentPath, name) {
    await graph(parentPath + '/children', json('POST', { name, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }, [409]));
  }
  const findFolder = (name) => ownFolder(APPS_FOLDER + '/' + name);
  async function createFolder(name) {
    let apps = await ownFolder(APPS_FOLDER);
    if (!apps) { await makeFolder('/me/drive/root', APPS_FOLDER); apps = await ownFolder(APPS_FOLDER); }
    if (!apps) throw fail('no_folder');
    await makeFolder(itemPath(apps), name);
    const ref = await findFolder(name);
    if (!ref) throw fail('no_folder');
    return ref;
  }

  // The ids in a link are not a login: the folder only opens for accounts it is shared with.
  async function openFolder(ptr) {
    const res = await graph(itemPath(ptr), { allow: [400, 403, 404] });
    if (!res.ok) throw fail('no_access', res.status);
    const j = await res.json();
    if (!j.folder) throw fail('wrong_folder');
    const mine = (await (await graph('/me/drive')).json()).id;
    const own = String(mine).toLowerCase() === ptr.driveId.toLowerCase();
    const who = (j.createdBy && j.createdBy.user) || {};
    return { driveId: ptr.driveId, id: ptr.id, mode: own ? 'own' : 'shared', owner: own ? '' : String(who.displayName || who.email || ''), name: j.name };
  }

  // The eTag comes with the metadata, so a later if-match compares like with like.
  async function readJson(ref, file) {
    const meta = await graph(itemPath(ref, file), { allow: [404] });
    if (meta.status === 404) {
      await graph(itemPath(ref)); // the folder itself is gone or closed: not the same as "no file yet"
      return { data: null, etag: null };
    }
    return content(await meta.json(), itemPath(ref, file));
  }
  async function content(m, path) {
    const url = m['@microsoft.graph.downloadUrl'];
    const res = url ? await fetch(url, { cache: 'no-store' }) : await graph(path + '/content');
    if (!res.ok) throw fail('graph', res.status);
    try { return { data: await res.json(), etag: m.eTag }; } catch (e) { throw fail('bad_file'); }
  }
  // false when someone else saved in the meantime. Without an etag the file is new and must not exist.
  const writeJson = (ref, file, data, etag) => put(itemPath(ref, file), data, etag);
  async function put(path, data, etag) {
    const o = json('PUT', data, [409, 412]);
    Object.assign(o.headers, etag ? { 'If-Match': etag } : { 'If-None-Match': '*' });
    const res = await graph(path + '/content' + (etag ? '' : '?@microsoft.graph.conflictBehavior=fail'), o);
    return res.ok;
  }

  // Photos and finished sheets. They are never merged: the last one written is the one that counts.
  // The folder in the path is made by OneDrive if it is not there.
  const writeBlob = (ref, file, blob) => graph(itemPath(ref, file) + '/content', { method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream' }, body: blob });
  async function readBlob(ref, file) {
    const meta = await graph(itemPath(ref, file), { allow: [404] }); if (meta.status === 404) return null;
    const url = (await meta.json())['@microsoft.graph.downloadUrl'], res = url ? await fetch(url, { cache: 'no-store' }) : await graph(itemPath(ref, file) + '/content');
    if (!res.ok) throw fail('graph', res.status);
    return res.blob();
  }
  const deleteFile = (ref, file) => graph(itemPath(ref, file).replace(/:$/, ''), { method: 'DELETE', allow: [404] });

  async function readFamily() {
    const meta = await graph(FAMILY_PATH, { allow: [404] });
    return meta.status === 404 ? { data: null, etag: null } : content(await meta.json(), FAMILY_PATH);
  }
  // Other apps save here too, so their part is kept and a change in between is read again.
  async function updateFamily(change) {
    for (let i = 0; i < 3; i++) {
      const { data, etag } = await readFamily();
      if (await put(FAMILY_PATH, Object.assign(change(data || {}), { updatedAt: Date.now() }), etag)) return;
    }
    throw fail('conflict');
  }

  async function invite(ref, email, message) {
    await graph(itemPath(ref) + '/invite', json('POST', { recipients: [{ email }], message, requireSignIn: true, sendInvitation: true, roles: ['write'] }));
  }
  async function people(ref) {
    const list = (await (await graph(itemPath(ref) + '/permissions')).json()).value || [];
    return list.filter((p) => !(p.roles || []).includes('owner')).map((p) => {
      const u = (p.grantedToV2 && p.grantedToV2.user) || (p.grantedTo && p.grantedTo.user);
      return { name: (u && (u.displayName || u.email)) || (p.invitation && p.invitation.email) || 'Inbjuden', pending: !u };
    });
  }
  function disconnect() { Object.assign(cfg, blank, { signedOut: true }); accessToken = null; saveCfg(); }

  // Microsoft's own sign-out page. It says itself when the sign-out is done.
  const logoutUrl = AUTHORITY + '/oauth2/v2.0/logout';

  return { cfg, saveCfg, logoutUrl, connected: () => !!cfg.refreshToken, startLogin, handleRedirect, maybeSilentSignIn,
    findFolder, createFolder, openFolder, readJson, writeJson, writeBlob, readBlob, deleteFile, readFamily, updateFamily, invite, people, disconnect };
}
