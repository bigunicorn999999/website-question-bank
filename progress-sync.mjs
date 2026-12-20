import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithCredential, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { collection, doc, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, runTransaction, writeBatch } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const fields = ['answer', 'reviewed', 'reviewedOn', 'bookmarked', 'result', 'draft'];
const validDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
const pack = value => ({
  answer: value.choices?.length ? JSON.stringify([value.choices, value.choiceVersion ?? null]) : null,
  reviewed: value.done === true,
  reviewedOn: value.done === true ? validDate(value.reviewedOn) : null,
  bookmarked: value.saved === true,
  result: value.mistake === true ? 'incorrect' : value.lastResult === 'correct' ? 'correct' : null,
  draft: value.draft || ''
});

function unpack(target, record) {
  if ('answer' in record) {
    const [choices, version] = record.answer ? JSON.parse(record.answer) : [[], null];
    if (record.answer !== pack(target).answer) delete target.crossed;
    if (Array.isArray(choices)) target.choices = choices;
    if (version == null) delete target.choiceVersion;
    else target.choiceVersion = version;
  }
  if ('reviewed' in record) {
    target.done = record.reviewed;
    if (!record.reviewed) delete target.reviewedOn;
  }
  if ('reviewedOn' in record) {
    const d = validDate(record.reviewedOn);
    if (d && target.done !== false) target.reviewedOn = d;
    else delete target.reviewedOn;
  }
  if ('bookmarked' in record) target.saved = record.bookmarked;
  if ('result' in record) {
    target.mistake = record.result === 'incorrect';
    if (record.result) target.lastResult = record.result;
    else delete target.lastResult;
  }
  if ('draft' in record) target.draft = record.draft;
}

export function connect(config, ui, progress) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})
  });
  let session;
  const show = message => { ui.status.textContent = message; };

  // Older deployments validate a smaller question schema. Keep the review date
  // on this device if the optional field is rejected by those rules.
  const withoutDate = ({reviewedOn, ...rest}) => rest;
  async function writeQuestions(current, rows, write) {
    try { await write(rows); }
    catch (error) {
      if (session !== current || error.code !== 'permission-denied' ||
          !rows.some(([,p]) => 'reviewedOn' in p)) throw error;
      const compatible = rows.map(([key, p]) => [key, withoutDate(p)])
        .filter(([,p]) => Object.keys(p).length);
      if (compatible.length) await write(compatible);
    }
  }

  function flush(current) {
    if (session !== current || !current.ready) return;
    clearTimeout(current.timer);
    const pending = current.pending;
    current.pending = new Map();
    for (let start = 0, entries = [...pending]; start < entries.length; start += 400) {
      writeQuestions(current, entries.slice(start, start + 400), rows => {
        const batch = writeBatch(db);
        for (const [id, patch] of rows) {
          batch.set(doc(current.items, id), patch, {merge: true});
        }
        return batch.commit();
      }).catch(() => {
        if (session === current) show('Sync write failed. Progress is saved on this device.');
      });
    }
  }

  ui.signIn.onclick = async () => {
    ui.signIn.disabled = true;
    try {
      if(window.orbitNative){
        show('Continue in Google, then tap Return to Orbit.');
        const {authorize}=await import('./orbit-account.mjs?v=U1');
        const token=JSON.parse(await authorize());
        await signInWithCredential(auth,GoogleAuthProvider.credential(token.id||null,token.access||null));
        return;
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({prompt: 'select_account'});
      await signInWithPopup(auth, provider);
    } catch {
      show(window.orbitNative ? 'Sign-in was cancelled or expired. Tap Sign in to retry.' : 'Google sign-in did not finish. Try again and allow pop-ups.');
    } finally {
      ui.signIn.disabled = false;
    }
  };
  ui.signOut.onclick = async () => {
    if (session) flush(session);
    try {
      await signOut(auth);
    } catch {
      show('Sign-out did not finish. Try again.');
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session) flush(session);
  });

  onAuthStateChanged(auth, user => {
    session?.stop?.();
    clearTimeout(session?.timer);
    session = null;
    ui.signIn.hidden = !!user;
    ui.signOut.hidden = !user;
    progress.onSession(user?.uid ?? null);
    if (!user) { show(''); return; }
    show('Connecting…');
    const items = collection(db, 'studyProgress', user.uid, 'questions');
    const current = {items, pending: new Map(), baseline: new Map(), ready: false};
    session = current;
    progress.whenReady().then(() => {
      if (session !== current) return;
      current.stop = onSnapshot(items, {includeMetadataChanges: true}, snapshot => {
        if (session !== current || (!current.ready && snapshot.metadata.fromCache)) return;
        const first = !current.ready;
        const remoteIds = new Set(snapshot.docs.map(item => item.id));
        const apply = [];
        const changes = first ? snapshot.docs.map(doc => ({doc, type: 'added'})) : snapshot.docChanges();
        for (const {doc: item, type} of changes) {
          if (type === 'removed' || !progress.hasQuestion(item.id)) continue;
          const record = item.data();
          const target = {...progress.read()[item.id]};
          const pending = current.pending.get(item.id) || {};
          const incoming = Object.fromEntries(fields.filter(field => field in record && !(field in pending)).map(field => [field, record[field]]));
          try { unpack(target, incoming); } catch { continue; }
          current.baseline.set(item.id, pack(target));
          if (JSON.stringify(progress.read()[item.id] || {}) !== JSON.stringify(target)) apply.push([item.id, target]);
        }
        if (apply.length) progress.apply(apply);
        if (first) {
          current.ready = true;
          const seeds = [];
          for (const [id, value] of Object.entries(progress.read())) {
            if (!progress.hasQuestion(id) || remoteIds.has(id)) continue;
            const seed = pack(value);
            current.baseline.set(id, seed);
            if (!seed.answer && !seed.reviewed && !seed.bookmarked && !seed.result && !seed.draft) continue;
            seeds.push([doc(items, id), seed]);
          }
          for (let start = 0; start < seeds.length; start += 150) {
            writeQuestions(current, seeds.slice(start, start + 150), group => runTransaction(db, async transaction => {
              const existing = await Promise.all(group.map(([ref]) => transaction.get(ref)));
              if (session !== current) return;
              group.forEach(([ref, seed], index) => {
                if (!existing[index].exists()) transaction.set(ref, seed);
              });
            })).catch(() => {
              if (session === current) show('Some existing progress could not be uploaded.');
            });
          }
        }
        show(snapshot.metadata.fromCache ? 'Offline · saved on this device' :
          snapshot.metadata.hasPendingWrites || current.pending.size ? 'Syncing…' : 'Sync active');
      }, error => {
        if (session !== current) return;
        current.ready = false;
        show(error.code === 'permission-denied' ? 'This Google account is not enabled for sync.' : 'Sync unavailable. Progress is saved on this device.');
      });
    });
  });

  return () => {
    const current = session;
    if (!current?.ready) return;
    for (const [id, value] of Object.entries(progress.read())) {
      if (!progress.hasQuestion(id)) continue;
      const next = pack(value);
      const previous = current.baseline.get(id) || pack({});
      const patch = Object.fromEntries(fields.filter(field => next[field] !== previous[field]).map(field => [field, next[field]]));
      if (!Object.keys(patch).length) continue;
      current.baseline.set(id, next);
      current.pending.set(id, {...current.pending.get(id), ...patch});
    }
    if (!current.pending.size) return;
    show('Syncing…');
    clearTimeout(current.timer);
    current.timer = setTimeout(() => flush(current), 800);
  };
}
