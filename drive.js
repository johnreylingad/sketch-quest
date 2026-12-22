/* Google Drive through Google Identity Services (browser token flow).
   Scope drive.file: the app can only see files and folders it created itself. */
const Drive = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const FOLDER = 'Sketch Quest', SKETCHES = 'Sketches', REFS = 'Reference uploads'; // drawings go in Sketch Quest/Sketches
  const K = {cid: 'sq.drive.cid', tok: 'sq.drive.tok', folder: 'sq.drive.folder', sketches: 'sq.drive.sketches', refs: 'sq.drive.refs', email: 'sq.drive.on'};
  let client = null, gisLoading = null, pending = null;

  const get = k => { try { return TEST.ls.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { v == null ? TEST.ls.removeItem(k) : TEST.ls.setItem(k, v); } catch (e) {} };

  const clientId = () => get(K.cid) || '';
  const setClientId = id => { set(K.cid, id || null); client = null; set(K.tok, null); set(K.folder, null); set(K.sketches, null); set(K.refs, null); };
  const wasConnected = () => get(K.email) === '1';
  function token() {
    if (TEST.on) return null; // test mode never reads from or writes to your Drive
    try { const t = JSON.parse(get(K.tok) || 'null'); if (t && t.exp > Date.now() + 60000) return t.v; } catch (e) {}
    return null;
  }

  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gisLoading) return gisLoading;
    gisLoading = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gisLoading = null; rej(new Error('Could not reach Google. Check your connection.')); };
      document.head.appendChild(s);
    });
    return gisLoading;
  }

  /* Must be called from a tap or click, because it may open a Google popup. */
  async function connect() {
    if (TEST.on) throw new Error('Google Drive is paused in test mode.');
    if (!clientId()) throw new Error('Add your Google client ID first.');
    await loadGis();
    if (!client) {
      client = google.accounts.oauth2.initTokenClient({
        client_id: clientId(), scope: SCOPE,
        callback: r => {
          const p = pending; pending = null; if (!p) return;
          if (r.error) return p.rej(new Error(r.error_description || r.error));
          set(K.tok, JSON.stringify({v: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000}));
          set(K.email, '1'); p.res(r.access_token);
        },
        error_callback: e => { const p = pending; pending = null; if (p) p.rej(new Error(e && e.type === 'popup_closed' ? 'Google sign-in was closed.' : 'Google sign-in did not finish.')); }
      });
    }
    return new Promise((res, rej) => { pending = {res, rej}; client.requestAccessToken({prompt: wasConnected() ? '' : 'consent'}); });
  }
  function disconnect() {
    const t = token(); set(K.tok, null); set(K.email, null); set(K.folder, null); set(K.sketches, null); set(K.refs, null);
    if (t && window.google && google.accounts) try { google.accounts.oauth2.revoke(t); } catch (e) {}
  }

  async function api(url, opt = {}, as = 'json') {
    const t = token(); if (!t) { const e = new Error('Google Drive needs you to sign in again.'); e.auth = true; throw e; }
    const res = await fetch(url, {...opt, headers: {...(opt.headers || {}), Authorization: 'Bearer ' + t}});
    if (res.status === 401) { set(K.tok, null); const e = new Error('Google Drive needs you to sign in again.'); e.auth = true; throw e; }
    if (!res.ok) { let m = 'Google Drive said ' + res.status; try { const j = await res.json(); if (j.error && j.error.message) m = j.error.message; } catch (e) {} throw new Error(m); }
    return res.status === 204 ? null : res[as]();
  }
  const q = s => encodeURIComponent(s);

  const FOLDER_TYPE = 'application/vnd.google-apps.folder';
  /* The app's folders with this name, oldest first. */
  const foldersNamed = async (name, parent) => (await api(`https://www.googleapis.com/drive/v3/files?q=${q(`name='${name.replace(/[\\']/g, '\\$&')}' and mimeType='${FOLDER_TYPE}' and trashed=false${parent ? ` and '${parent}' in parents` : ''}`)}&orderBy=createdTime&fields=files(id)&spaces=drive`)).files || [];
  /* Finds one of the app's folders, or makes it. Calls at the same time share one search, so it is never made twice. */
  const finding = {};
  function findFolder(key, name, parent) {
    return finding[key] || (finding[key] = (async () => {
      const cached = get(key);
      if (cached) {
        try { const f = await api(`https://www.googleapis.com/drive/v3/files/${cached}?fields=id,trashed,name,parents`); if (f && !f.trashed && (!key.startsWith(K.refs + '/') || (f.name === name && (f.parents || []).includes(parent)))) return cached; } catch (e) { if (e.auth) throw e; }
      }
      const found = await foldersNamed(name, parent);
      let id = found[0] && found[0].id;
      if (!id) {
        const f = await api('https://www.googleapis.com/drive/v3/files?fields=id', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name, mimeType: FOLDER_TYPE, ...(parent ? {parents: [parent]} : {})})});
        id = f.id;
      }
      set(key, id); return id;
    })().finally(() => { delete finding[key]; }));
  }
  const folder = () => findFolder(K.folder, FOLDER);
  const sketches = async () => findFolder(K.sketches, SKETCHES, await folder());

  async function multipart(meta, blob, method, fileId) {
    const fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify(meta)], {type: 'application/json'}));
    fd.append('file', blob);
    const url = fileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart&fields=id,webViewLink`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink';
    return api(url, {method, body: fd});
  }

  async function uploadImage(blob, name, description, props) {
    const parent = await sketches();
    return multipart({name, parents: [parent], description: description || '', appProperties: props || {}}, blob, 'POST');
  }
  /* Reference pictures added in the app. They get their own private folder, because the app can't write to
     a folder made by hand. `kind` keeps them out of the gallery. */
  async function uploadRef(blob, name, id, dir, made, sha) {
    const parent = await refFolder(dir, made);
    return multipart({name, parents: [parent], description: dir, appProperties: {kind: 'ref', sq: id, ...(sha ? {sha} : {})}}, blob, 'POST');
  }
  /* The Drive folder for a path like "Portraits/Light". The path is also kept in each picture's description, which is
     what other devices read. `made` remembers the folders found during one round of uploads. */
  async function refFolder(dir, made) {
    if (made.has(dir)) return made.get(dir);
    const cut = dir.lastIndexOf('/');
    const id = dir ? await findFolder(K.refs + '/' + dir, dir.slice(cut + 1), await refFolder(cut < 0 ? '' : dir.slice(0, cut), made)) : await findFolder(K.refs, REFS, await folder());
    made.set(dir, id); return id;
  }
  async function moveRef(file, dir, made) {
    const to = await refFolder(dir, made), from = (file.parents || []).filter(p => p !== to);
    return api(`https://www.googleapis.com/drive/v3/files/${q(file.id)}?fields=id${(file.parents || []).includes(to) ? '' : '&addParents=' + q(to)}${from.length ? '&removeParents=' + q(from.join()) : ''}`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({description: dir})});
  }
  /* Moves or renames the folder itself. The pictures' descriptions still hold the old path, so follow with moveRef for each.
     Does nothing when there's no such folder, or when the new place already has one: moveRef then moves the pictures over. */
  async function moveRefDir(from, to) {
    const cut = to.lastIndexOf('/'), name = to.slice(cut + 1), made = new Map(); let id = await refFolder('', made);
    for (const part of from.split('/')) { const f = (await foldersNamed(part, id))[0]; if (!f) return; id = f.id; }
    const parent = await refFolder(cut < 0 ? '' : to.slice(0, cut), made);
    if ((await foldersNamed(name, parent)).some(f => f.id !== id)) return;
    const old = ((await api(`https://www.googleapis.com/drive/v3/files/${q(id)}?fields=parents`)).parents || []), away = old.filter(p => p !== parent);
    await api(`https://www.googleapis.com/drive/v3/files/${q(id)}?fields=id${old.includes(parent) ? '' : '&addParents=' + q(parent)}${away.length ? '&removeParents=' + q(away.join()) : ''}`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name})});
    set(K.refs + '/' + from, null); set(K.refs + '/' + to, id);
  }
  /* Includes the ones in Drive's trash, so other devices know to remove their copy. */
  const listRefs = () => listAll("appProperties has { key='kind' and value='ref' }");
  const trash = id => api(`https://www.googleapis.com/drive/v3/files/${q(id)}?fields=id`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({trashed: true})});
  /* Every drawing this app has uploaded, from any device, newest first.
     Not limited to one folder, so drawings moved around in Drive are still found. */
  const listImages = async () => (await listAll("mimeType='image/jpeg' and trashed=false")).filter(f => (f.appProperties || {}).kind !== 'ref');
  async function listAll(query) {
    const out = []; let page = '';
    do {
      const r = await api(`https://www.googleapis.com/drive/v3/files?q=${q(query)}&spaces=drive&orderBy=${q('createdTime desc')}&pageSize=200&fields=${q('nextPageToken,files(id,name,description,createdTime,appProperties,parents,trashed)')}${page ? '&pageToken=' + q(page) : ''}`);
      out.push(...(r.files || [])); page = r.nextPageToken;
    } while (page);
    return out;
  }
  /* Drawings used to be saved straight into Sketch Quest. Moves those into Sketches and leaves any you filed elsewhere. */
  async function tidy(files) {
    const root = await folder(), loose = files.filter(f => (f.parents || []).includes(root));
    if (!loose.length) return;
    const to = await sketches();
    for (const f of loose) await api(`https://www.googleapis.com/drive/v3/files/${q(f.id)}?addParents=${q(to)}&removeParents=${q(root)}&fields=id`, {method: 'PATCH'});
  }
  const download = id => api(`https://www.googleapis.com/drive/v3/files/${q(id)}?alt=media`, {}, 'blob');

  const PROG = 'sketch-quest-progress.json';
  async function findFile(name) {
    const parent = await folder();
    const r = await api(`https://www.googleapis.com/drive/v3/files?q=${q(`name='${name}' and '${parent}' in parents and trashed=false`)}&fields=files(id,modifiedTime)`);
    return r.files && r.files[0];
  }
  async function loadJson(name) {
    const f = await findFile(name); if (!f) return null;
    return api(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`);
  }
  async function saveJson(name, obj) {
    const blob = new Blob([JSON.stringify(obj)], {type: 'application/json'});
    const f = await findFile(name);
    if (f) return multipart({}, blob, 'PATCH', f.id);
    const parent = await folder();
    return multipart({name, parents: [parent], mimeType: 'application/json'}, blob, 'POST');
  }
  const loadProgress = () => loadJson(PROG);
  const saveProgress = obj => saveJson(PROG, obj);

  return {clientId, setClientId, token, connect, disconnect, wasConnected, uploadImage, uploadRef, moveRef, moveRefDir, listRefs, trash, listImages, tidy, download, loadJson, saveJson, loadProgress, saveProgress};
})();
