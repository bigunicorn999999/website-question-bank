/* Orbit Atlas. Pure operations on a set of independently saved map records. */
(function (root) {
  'use strict';
  const PREFIX = '__orbit_atlas_1__';
  const valid = id => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id);
  const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2,'0')).join('');
  const prefsID = '000000000000000000000000';
  const hex = v => /^#[a-f0-9]{6}$/i.test(v);
  const clean = (v,n=90) => String(v??'').trim().slice(0,n);
  const newer = (a,b) => !b || a.rev > b.rev || (a.rev === b.rev && a.op > b.op);
  function normalize(r) {
    if(!r || !valid(r.id) || !valid(r.op) || !Number.isSafeInteger(r.rev) || r.rev<1) throw Error('Invalid record');
    const item = { id:r.id, op:r.op, rev:r.rev, kind:r.kind, course:clean(r.course,72) };
    if(r.dead) return {...item,dead:true};
    if(r.kind==='prefs' && r.id===prefsID) {
      return {...item, palette:/^[a-z0-9-]{1,20}$/.test(r.palette)&&r.palette!=='constructor'?r.palette:'default',sky:clean(r.sky,28),motion:!!r.motion,
        glow:Math.max(0,Math.min(100,Number(r.glow)||0)),speed:Math.max(0,Math.min(100,Number(r.speed)||0)),
        star:hex(r.star)?r.star:'#80d5ff',accent:hex(r.accent)?r.accent:'#9be7d8',
        nebula:hex(r.nebula)?r.nebula:'#6551b4',planet:hex(r.planet)?r.planet:'#c6a8ff',
        finish:clean(r.finish,32),layout:clean(r.layout,20), labels:r.labels!==false,order:Array.isArray(r.order)?[...new Set(r.order.filter(x=>typeof x==='string'&&x.length<55))].slice(0,80):[]};
    }
    if(!item.course || r.id===prefsID)throw Error('Invalid course');
    if(r.kind==='preview' && valid(r.parent) && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.src) && r.src.length<47000)
      return {...item,parent:r.parent,src:r.src,name:clean(r.name)};
    if(!['map','unit','topic','tag','attempt'].includes(r.kind) || !clean(r.name))throw Error('Name required');
    if(['unit','topic','attempt'].includes(r.kind) && !valid(r.parent))throw Error('Choose a parent');
    return {...item,name:clean(r.name),icon:clean(r.icon,8),parent:valid(r.parent)?r.parent:null,
      color:hex(r.color)?r.color:'#92dbff',tags:[...new Set((r.tags||[]).filter(valid))].slice(0,80),
      questions:[...new Set((r.questions||[]).filter(v=>typeof v==='string'&&v.length<151))].slice(0,200),
      x:Number.isFinite(r.x)?Math.min(20000,Math.max(-20000,r.x)):null,
      y:Number.isFinite(r.y)?Math.min(20000,Math.max(-20000,r.y)):null,
      memo:clean(r.memo,1200),created:Number.isFinite(r.created)?r.created:r.rev};
  }
  class Records {
    constructor(storage) { this.storage=storage; this.select(null); }
    select(account) {
      this.account=account;
      this.key='orbit-atlas-1/'+(account||'guest')+'/';
      this.rows=new Map();this.undo=[];this.redo=[];
      for(let i=0;i<this.storage.length;i++){
        const k=this.storage.key(i);
        if(!k?.startsWith(this.key))continue;
        try{const v=normalize(JSON.parse(this.storage.getItem(k)));this.rows.set(v.id,v)}catch{}
      }
    }
    find(id){const r=this.rows.get(id);return r&&!r.dead?r:null}
    all(kind,course){return [...this.rows.values()].filter(r=>!r.dead&&(!kind||r.kind===kind)&&(!course||r.course===course))
      .sort((a,b)=>a.created-b.created||a.id.localeCompare(b.id))}
    children(id){return this.all().filter(r=>r.parent===id)}
    descendants(id){const ids=new Set([id]);for(const key of ids)for(const c of this.children(key))ids.add(c.id);return [...ids]}
    related(item){return this.all(null,item.course).filter(n=>n.id!==item.id&&['unit','topic'].includes(n.kind)&&n.tags.some(t=>this.find(t)&&item.tags.includes(t)))}
    apply(records,track=true) {
      const before=[], after=[];
      for(const obj of records){
        const id=obj.id||uid(),old=this.rows.get(id);
        const v=normalize({...obj,id,op:uid(),rev:Math.max(Date.now(),(old?.rev||0)+1)});
        if(JSON.stringify(v).length>49300)throw Error('Shorten this item to save.');
        before.push(old||{id,kind:v.kind,course:v.course,dead:true});after.push(v);
      }
      // Stage the entire local operation before publishing it to sync.
      let written=0;
      try{for(const v of after){this.storage.setItem(this.key+v.id,JSON.stringify(v));written++}}
      catch(e){
        for(let i=0;i<written;i++){const id=after[i].id,prev=this.rows.get(id);
          if(prev)this.storage.setItem(this.key+id,JSON.stringify(prev));else this.storage.removeItem(this.key+id)}
        throw Error('Device storage full. Free space before adding previews.');
      }
      after.forEach(v=>this.rows.set(v.id,v));
      if(track){this.undo.push([before,after]);if(this.undo.length>40)this.undo.shift();this.redo=[]}
      this.publish?.(after);return after
    }
    step(back) {
      const from=back?this.undo:this.redo,to=back?this.redo:this.undo,pair=from.at(-1);
      if(!pair)return;
      if(pair[1].some(v=>this.rows.get(v.id)?.op!==v.op))throw Error('This item changed elsewhere. Reopen it before editing.');
      const next=this.apply(pair[0],false);from.pop();to.push([pair[1],next]);
      for(const v of next){
        const prior=from.slice().reverse().find(p=>p[1].some(o=>o.id===v.id));
        if(prior){const index=prior[1].findIndex(o=>o.id===v.id);prior[1][index]=v}
      }
    }
    merge(row){
      const v=normalize(row);
      if(!newer(v,this.rows.get(v.id)))return false;
      this.storage.setItem(this.key+v.id,JSON.stringify(v));this.rows.set(v.id,v);
      return true;
    }
  }
  root.OrbitGraph={Records,uid,normalize,newer,valid,hex,clean,prefsID,PREFIX};
})(globalThis);
