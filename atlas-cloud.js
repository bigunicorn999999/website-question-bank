/* Uses the planner's private draft convention and the Question Bank's existing Firebase user.
 * One record per graph entity, never a user's whole map in one transaction. */
async function loadOrbitSession(){
  await startProgressSync();
  if(!progressSyncStarted)throw Error('No session');
  const path='https://www.gstatic.com/firebasejs/13.4.0/';
  return Promise.all([import(path+'firebase-auth.js'),import(path+'firebase-firestore.js')]);
}
async function orbitConnectAtlas(db, update, load=loadOrbitSession) {
  const {PREFIX,valid,normalize,newer}=OrbitGraph;
  const sign=document.querySelector('#sync-sign-in');
  let client, generation=0, unsubscribe, ready=false, sending=false;
  let pending=new Map(), retryTimer;
  const status=(text,redraw=false)=>update(text,redraw);
  function schedule(ms=180){
    clearTimeout(retryTimer);
    retryTimer=setTimeout(flush,ms);
  }
  async function flush(){
    if(!client||!ready||sending||!pending.size)return;
    const active=generation,scope=client;
    const batch=[...pending.values()].slice(0,18);
    sending=true;
    status(navigator.onLine?'Saving…':'Offline · saved locally');
    try{
      const accepted=await scope.api.runTransaction(scope.store,async tx=>{
        const refs=batch.map(v=>scope.api.doc(scope.col,PREFIX+v.id));
        const docs=await Promise.all(refs.map(ref=>tx.get(ref)));
        if(active!==generation)throw Error('Account changed');
        const fresher=[];
        for(const [i,v] of batch.entries()){
          const prev=docs[i].exists()?normalize(JSON.parse(docs[i].data().draft)):null;
          if(prev&&newer(prev,v)){fresher.push(prev);continue}
          if(prev?.op!==v.op)tx.set(refs[i],{draft:JSON.stringify(v)});
        }
        return fresher;
      });
      if(active!==generation)return;
      batch.forEach(v=>{if(pending.get(v.id)?.op===v.op)pending.delete(v.id)});
      for(const v of accepted)db.merge(v);
      status(pending.size?'Saving…':'Synced',accepted.length>0);
      if(pending.size)schedule(40);
    }catch(e){
      if(active!==generation)return;
      status(!navigator.onLine?'Offline · saved locally':'Local copy · '+(e.code||'retrying sync'));
      if(e.code!=='permission-denied')schedule(12000);
    }finally{if(active===generation)sending=false}
  }
  db.publish=items=>{
    if(!db.account)return;
    for(const v of items)pending.set(v.id,v);
    status(ready?'Saving…':'Saved locally');schedule();
  };
  window.addEventListener('online',()=>schedule(10));
  window.addEventListener('storage',e=>{
    if(!e.key?.startsWith(db.key)||!e.newValue)return;
    try{const v=normalize(JSON.parse(e.newValue));if(newer(v,db.rows.get(v.id))){db.rows.set(v.id,v);update(null,true)}}catch{}
  });
  try{
    const [auth,api]=await load();
    const store=api.getFirestore();
    auth.onAuthStateChanged(auth.getAuth(),user=>{
      const active=++generation;
      unsubscribe?.();clearTimeout(retryTimer);pending=new Map();client=null;sending=ready=false;
      const uid=user?.uid||null;
      if(db.account!==uid){db.select(uid);update(uid?'Connecting…':'This device',true,true)}
      if(!uid){status('This device');return}
      const col=api.collection(store,'studyProgress',uid,'questions');
      client={col,store,api};
      // Share the bank's collection listener. Never pass a bare reserved prefix as a document ID.
      let invalid=false;
      unsubscribe=api.onSnapshot(col,{includeMetadataChanges:true},snap=>{
        if(active!==generation)return;
        let dirty=false;
        const initial=!ready&&!snap.metadata.fromCache;
        const remote=initial?new Map():null;
        for(const item of initial?snap.docs:snap.docChanges().map(c=>c.doc)){
          if(!item.id.startsWith(PREFIX))continue;
          try{
            const v=normalize(JSON.parse(item.data().draft));
            if(!valid(v.id)||PREFIX+v.id!==item.id)throw Error('ID mismatch');
            remote?.set(v.id,v);
            if(db.merge(v))dirty=true;
            const queued=pending.get(v.id);
            if(queued&&!newer(queued,v))pending.delete(v.id);
          }catch{invalid=true}
        }
        if(initial){
          ready=true;
          for(const v of db.rows.values())if(newer(v,remote.get(v.id)))pending.set(v.id,v);
        }
        status(invalid?'Check storage / record':snap.metadata.fromCache?'Offline · saved locally':pending.size?'Saving…':'Synced',dirty||initial);
        if(ready&&pending.size)schedule();
      },error=>{if(active===generation){ready=false;status('Local copy · '+(error.code||'sync unavailable'))}});
    });
  }catch{status(sign?.onclick?'Local only · retry':'Local only · offline')}
}
