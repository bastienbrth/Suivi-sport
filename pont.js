// Relie la page au Google Sheet. Tout est gardé sur le téléphone, puis envoyé dès que le réseau répond.
(()=>{
const API=window.MUSCU_API||'',K={code:'muscu-code',base:'muscu-base',file:'muscu-file'};
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},garder=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let base=lire(K.base,null),file=lire(K.file,[]),occupe=null,dernier=0;
const ecoutes=[],attente=new Map(),copie=x=>JSON.parse(JSON.stringify(x));
const vueLocale=()=>{const v={...(base||{})};for(const o of file)if(o.op==='set')v[o.chemin]=o.data;else if(o.op==='update'){if(v[o.chemin])v[o.chemin]={...v[o.chemin],...o.data}}else if(o.op==='delete')delete v[o.chemin];return v};
const photo=c=>{const v=vueLocale();return{docs:Object.keys(v).filter(k=>k.startsWith(c+'/')).sort().map(k=>({id:k.slice(c.length+1),exists:true,data:()=>copie(v[k])})),metadata:{fromCache:false,hasPendingWrites:false}}};
const diffuse=()=>{if(base)for(const e of ecoutes){const j=JSON.stringify(photo(e.c).docs.map(d=>[d.id,d.data()]));if(j!==e.j){e.j=j;e.f(photo(e.c))}}};
async function appel(corps){const s=new AbortController(),t=setTimeout(()=>s.abort(),25000);
 try{const r=await fetch(API,{method:'POST',body:JSON.stringify({code:lire(K.code,''),...corps}),signal:s.signal});return await r.json()}finally{clearTimeout(t)}}
const puce=document.createElement('div');puce.id='etat';puce.setAttribute('role','status');puce.hidden=true;document.body.append(puce);
const etat=t=>{puce.textContent=t;puce.hidden=!t};
// envoie la file dans l'ordre, puis relit tout
function synchro(){return occupe||=(async()=>{try{
  while(file.length){const o=file[0],r=await appel(o);
   if(r.erreur==='code'){demande('Ce code ne marche pas. Vérifie-le.');return}
   if(r.erreur&&o.op!=='signal'&&!/^(chemin|op)$/.test(r.erreur))throw Error(r.erreur);
   file.shift();garder(K.file,file);
   if(o.op==='signal'){const a=attente.get(o.id);attente.delete(o.id);r.erreur?a?.non({code:'signal'}):a?.oui({})}
   else if(base){if(o.op==='set')base[o.chemin]=o.data;else if(o.op==='update')base[o.chemin]&&Object.assign(base[o.chemin],o.data);else delete base[o.chemin];garder(K.base,base)}}
  const r=await appel({op:'tout'});if(r.erreur==='code'){demande('Ce code ne marche pas. Vérifie-le.');return}if(!r.docs)throw Error(r.erreur||'vide');
  base=r.docs;dernier=Date.now();garder(K.base,base);etat('');diffuse()
 }catch{etat(file.length?'Hors connexion : gardé ici, envoi automatique au retour du réseau':'Hors connexion : dernières données connues')}
 finally{occupe=null}})()}
const ajoute=o=>{file=file.filter(x=>!(o.op==='signal'&&x.op==='signal'&&x.id===o.id));file.push(o);garder(K.file,file);diffuse();const p=occupe;p?p.then(()=>file.length&&synchro()):synchro()};
const doc=chemin=>{const brouillon=chemin.startsWith('brouillons/'); // la page garde déjà la saisie en cours
 return{set:async data=>{brouillon||ajoute({op:'set',chemin,data:copie(data)})},update:async data=>{ajoute({op:'update',chemin,data:copie(data)})},delete:async()=>{ajoute({op:'delete',chemin})}}};
const db={doc,collection:c=>({onSnapshot:f=>{const e={c,f,j:''};ecoutes.push(e);if(base)setTimeout(()=>{e.j='';diffuse()},0);return()=>{}}})};
const comments={anchorFor:async()=>({}),sendToClaude:({text})=>new Promise((oui,non)=>{const id=(text.match(/seances\/(\S+)/)||[])[1]||'';attente.set(id,{oui,non});ajoute({op:'signal',id,text});setTimeout(()=>{if(attente.delete(id))non({code:'attente'})},30000)})};
// code demandé une seule fois
let pret;const ouvert=new Promise(r=>pret=r);
function demande(msg=''){if(document.getElementById('code'))return;const d=document.createElement('form');d.id='porte';d.innerHTML='<div><h1>Suivi muscu</h1><p>Tape ton code, une seule fois sur ce téléphone.</p><label for="code">Code</label><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"><p id="porte-m" role="alert"></p><button class="p">Ouvrir</button></div>';
 document.body.append(d);const m=d.querySelector('#porte-m'),b=d.querySelector('button');m.textContent=msg;
 d.onsubmit=async e=>{e.preventDefault();const avant=lire(K.code,''),c=d.querySelector('#code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(!c)return;garder(K.code,c);b.disabled=true;m.textContent='Vérification…';
  try{const r=await appel({op:'tout'});if(r.erreur==='code'){garder(K.code,avant);m.textContent='Ce code ne marche pas. Vérifie-le.'}else if(r.docs){base=r.docs;garder(K.base,base);d.remove();pret();diffuse();if(file.length)synchro()}else m.textContent='Le tableau ne répond pas correctement. Réessaie.'}
  catch{m.textContent='Pas de réseau. Réessaie dans un moment.'}b.disabled=false}}
window.claude={use:async n=>{await ouvert;return n==='db'?db:n==='comments'?comments:null}};
if(lire(K.code,''))pret(),synchro();else demande();
const reprise=()=>{if(!document.hidden&&lire(K.code,'')&&!document.getElementById('porte')&&(file.length||Date.now()-dernier>20000))synchro()};
addEventListener('online',reprise);document.addEventListener('visibilitychange',reprise);setInterval(reprise,60000);
navigator.serviceWorker?.register('sw.js').catch(()=>{});
})();
