// Keeps everything on this device, in the browser's own database.
{
const DB='my-life-wheel',ROOT='data/users/me/';let S={},ls=new Set,con;
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('blocked'))});
const tx=f=>new Promise((ok,no)=>{const t=con.transaction('docs','readwrite');f(t.objectStore('docs'));t.oncomplete=ok;t.onabort=t.onerror=()=>no({code:'unavailable',message:String(t.error)})});
const load=()=>new Promise((ok,no)=>{const o={},r=con.transaction('docs').objectStore('docs').openCursor();r.onsuccess=()=>{const c=r.result;if(c){o[c.key]=c.value;c.continue()}else ok(o)};r.onerror=()=>no(r.error)});
const ready=(async()=>{con=await open();S=await load()})();ready.catch(()=>{});
const ch='BroadcastChannel'in self?new BroadcastChannel(DB):null;
const fire=()=>ls.forEach(f=>f()),tell=()=>{fire();ch?.postMessage(1)};
if(ch)ch.onmessage=async()=>{try{S=await load();fire()}catch{}};
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]=='object'&&!Array.isArray(b[k])?merge(o[k]&&typeof o[k]=='object'?o[k]:{},b[k]):b[k];return o};
const meta={fromCache:false,hasPendingWrites:false},snap=p=>({id:p.split('/').pop(),exists:p in S,data:()=>S[p],metadata:meta});
const sub=g=>{ls.add(g);setTimeout(g,0);return()=>ls.delete(g)};
let line=Promise.resolve();const turn=f=>{const r=line.then(f);line=r.catch(()=>{});return r}; // one write at a time
const put=async(p,v)=>{await tx(s=>s.put(v,p));S[p]=v;tell()};
const doc=p=>({get:async()=>snap(p),set:d=>turn(()=>put(p,d)),update:d=>turn(async()=>{const cur=(await load())[p];if(!cur)throw{code:'invalid_argument'};return put(p,merge(cur,d))}),onSnapshot:f=>sub(()=>f(snap(p)))});
const collection=p=>{const q={where:()=>q,orderBy:()=>q,limit:()=>q,onSnapshot:f=>sub(()=>f({docs:Object.keys(S).filter(k=>k.startsWith(p+'/')).sort().map(snap),metadata:meta}))};return q};
window.claude={use:async n=>{await ready;return n=='db'?{doc,collection}:n=='user'?{id:async()=>'me'}:null}};
const OK=/^(settings|lists\/(days|meds|books|goals|checks|tasks|habits)\/[\w.~:@+-]+)$/;
const mine=()=>Object.fromEntries(Object.keys(S).filter(k=>k.startsWith(ROOT)).sort().map(k=>[k.slice(ROOT.length),S[k]]));
const write=async d=>{await tx(s=>{s.clear();for(const k in d)s.put(d[k],ROOT+k)});S=await load();tell()};
window.vault={
 count:()=>Object.keys(mine()).length,
 dump:()=>JSON.stringify({app:DB,version:1,saved:new Date().toISOString(),data:mine()},null,1),
 // Accepts a backup file, or the text from "Copy all my data" in the Claude version.
 read:t=>{let o;try{o=JSON.parse(t)}catch{throw Error('That isn’t a My life wheel backup.')}const d=o&&o.app==DB?o.data:o;
  if(!d||typeof d!='object'||Array.isArray(d))throw Error('That isn’t a My life wheel backup.');const k=Object.keys(d);
  if(!k.length)throw Error('That backup is empty.');if(!k.every(x=>OK.test(x)&&d[x]&&typeof d[x]=='object'&&!Array.isArray(d[x])))throw Error('That isn’t a My life wheel backup.');return d},
 replace:d=>turn(async()=>{const old=mine();await write(d);return old})
};
}
