// Neon District account gate and isolated saves. No service-account secrets in client code.
const keys=['neon-v1','neon-wardrobe','neon-avatar'];
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{localStorage.setItem(k,v)};
// A stalled network request must not permanently lock the login screen.
function loginDeadline57(promise,ms,code){let timer;return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error(code),{code})),ms)})]).finally(()=>clearTimeout(timer))}
function loginMessage57(e){switch(e?.code){case 'auth/popup-blocked':return 'הדפדפן חסם את חלון Google. פתחי את המשחק ב-Chrome או אפשרי חלונות קופצים ונסי שוב.';case 'auth/popup-closed-by-user':case 'auth/cancelled-popup-request':return 'חלון ההתחברות נסגר. אפשר לנסות שוב.';case 'auth/unauthorized-domain':return 'כתובת האתר אינה מורשית להתחברות. פתחי את כתובת המשחק הראשית ב-Chrome.';case 'auth/operation-not-supported-in-this-environment':case 'auth/web-storage-unsupported':return 'הדפדפן הזה אינו תומך בהתחברות. פתחי את המשחק ב-Chrome רגיל.';case 'auth/network-request-failed':case 'login-timeout':case 'cloud-timeout':return 'החיבור מתעכב. אפשר לנסות שוב או להיכנס כאורחת.';default:return 'לא ניתן להתחבר כרגע'+(e?.code?' ('+e.code+')':'')+'. אפשר לנסות שוב.'}}
export async function openAccount(local){
 const panel=document.getElementById('ndAccountEntry');
 const google=panel.querySelector('#ndGoogle'),guest=document.getElementById('play'),status=panel.querySelector('#ndAccountStatus'),retry=panel.querySelector('#ndRetry'),cachedButton=panel.querySelector('#ndCached');
 let auth,api,db,fs,finished=false,resolve,attempt=0,appInstance=null;
 guest.textContent='כניסה לעיר';guest.disabled=false;
 const valid=id=>!finished&&id===attempt;
 function pending(message){google.disabled=true;guest.disabled=false;retry.hidden=true;cachedButton.hidden=true;status.textContent=message}
 function failed(e,action){if(finished)return;status.textContent=loginMessage57(e);google.disabled=!auth;guest.disabled=false;retry.hidden=false;retry.onclick=action}
 const selection=new Promise(r=>resolve=r);
 const select=account=>{if(finished)return;finished=true;attempt++;guest.disabled=true;guest.onclick=null;google.disabled=true;retry.hidden=true;cachedButton.hidden=true;status.textContent='';panel.hidden=true;resolve(account)};
 guest.onclick=()=>{window.neonEnterAfterBoot=true;select(local())};
 async function accountFor(user,id=++attempt,offline=false){
  if(!valid(id))return;pending('טוען שמירה אישית…');
  const prefix='neon-account:'+user.uid+':',ref=fs.doc(db,'neonSaves',user.uid);
  let remote,version=0,blocked=false,dirty=false,last=0,inFlight=null,cloudState='חשבון Google מחובר',localError=false;
  const cache=()=>Object.fromEntries(keys.map(k=>[k,read(prefix+k)]).filter(([,v])=>v!==null));
  const show=msg=>{cloudState=msg;const el=document.getElementById('ndCloudStatus');if(el)el.textContent=msg};
  try{
   if(offline){if(!cache()['neon-v1'])throw Error('no-cache');blocked=true}else{
   const snap=await loginDeadline57(fs.getDocFromServer(ref),12000,'cloud-timeout');if(!valid(id))return;remote=snap.exists()?snap.data():null;version=remote?.revision||0;
   const cached=cache(),cachedVersion=Number(read(prefix+'revision')||0),pending=read(prefix+'dirty')==='1';
   if(remote&&pending&&cachedVersion!==version){
    const keep=confirm('קיימות שתי שמירות שונות. אישור = שמירת הענן האחרונה; ביטול = המשך מקומי בלי לדרוס את הענן.');
    if(!keep){blocked=true}else{write(prefix+'conflict-backup',JSON.stringify(cached));for(const k of keys){if(typeof remote.data?.[k]==='string')write(prefix+k,remote.data[k]);else try{localStorage.removeItem(prefix+k)}catch{}}write(prefix+'dirty','0')}
   }else if(remote&&(!pending||!cached['neon-v1'])){
    for(const k of keys){if(typeof remote.data?.[k]==='string')write(prefix+k,remote.data[k]);else try{localStorage.removeItem(prefix+k)}catch{}}
   }else if(!remote&&!cached['neon-v1']&&local().storage.getItem('neon-v1')&&confirm('להעתיק את ההתקדמות המקומית הקיימת לחשבון Google הזה? ההתקדמות המקורית תישאר במכשיר.')){
    for(const k of keys){const v=local().storage.getItem(k);if(v!==null)write(prefix+k,v)}dirty=true;write(prefix+'dirty','1');
   }
   if(!blocked)write(prefix+'revision',String(version));
   dirty=dirty||(!blocked&&read(prefix+'dirty')==='1');}
  }catch(e){if(!valid(id))return;failed(e,()=>accountFor(user));status.textContent='לא ניתן לטעון את השמירה בענן. לא שינינו את השמירה שלך. אפשר לנסות שוב.';if(cache()['neon-v1']){cachedButton.hidden=false;cachedButton.onclick=()=>accountFor(user,++attempt,true)}return}
  if(!valid(id))return;
  const storage={getItem:k=>read(keys.includes(k)?prefix+k:k),setItem(k,v){const key=keys.includes(k)?prefix+k:k;try{if(read(key)===String(v))return;write(key,String(v));if(keys.includes(k)){dirty=true;write(prefix+'dirty','1');if(!blocked)show('ממתין לסנכרון בענן')}}catch(e){localError=true;show('שגיאת אחסון במכשיר · השמירה לא הושלמה');throw e}}};
  async function sync(force=false){
   if(blocked||localError)return false;
   while(inFlight){if(!force)return false;await inFlight;if(blocked||localError)return false}
   if(!dirty)return true;
   if(!force&&Date.now()-last<45000)return false;
   const data=cache();if(!data['neon-v1'])return false;
   dirty=false;last=Date.now();
   const task=(async()=>{
    try{
     await fs.runTransaction(db,async tx=>{const snap=await tx.get(ref),rev=snap.exists()?(snap.data().revision||0):0;if(rev!==version)throw Error('save-conflict');tx.set(ref,{data,revision:version+1,updatedAt:fs.serverTimestamp()})});
     version++;write(prefix+'revision',String(version));write(prefix+'dirty',dirty?'1':'0');show(dirty?'ממתין לסנכרון בענן':'נשמר בענן ✓');return !dirty;
    }catch(e){dirty=true;try{write(prefix+'dirty','1')}catch{localError=true}if(e.message==='save-conflict'){blocked=true;show('שמירה אחרת בענן · רענני כדי לבחור גרסה')}else show('אין סנכרון כרגע · נשמר במכשיר');return false}
   })();
   inFlight=task;try{return await task}finally{if(inFlight===task)inFlight=null}
  }
  if(blocked)show('שמירה מקומית בלבד · הענן לא מסונכרן');
  else if(dirty)show('ממתין לסנכרון בענן');else if(remote)show('שמירת הענן נטענה ✓');

  select({storage,label:user.displayName||'חשבון Google',sync,backupLegacy:raw=>{if(!read(prefix+'before-57'))write(prefix+'before-57',raw)},get cloudState(){return cloudState},logout:async()=>{await sync(true);if((dirty||localError)&&!confirm('יש שינויים שלא סונכרנו. לצאת בכל זאת? הם יישארו במכשיר.'))return;await api.signOut(auth);location.reload()}});
 }
 google.onclick=async()=>{if(!auth||!api||finished)return;const id=++attempt;pending('ממתין לבחירת חשבון Google…');try{const result=await loginDeadline57(api.signInWithPopup(auth,new api.GoogleAuthProvider()),90000,'login-timeout');if(valid(id))await accountFor(result.user,id)}catch(e){if(valid(id))failed(e,()=>google.click())}};
 async function initialize(){const id=++attempt;pending('בודק חיבור לענן…');try{
  const cfg=await loginDeadline57(fetch('/firebase-config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('config');return r.json()}),8000,'login-timeout');
  if(!cfg.apiKey||!cfg.projectId||!cfg.authDomain||!cfg.appId)throw Error('config');
  const base='https://www.gstatic.com/firebasejs/10.14.1/';
  const [app,authApi,firestore]=await loginDeadline57(Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]),15000,'login-timeout');
  if(!valid(id))return;api=authApi;fs=firestore;appInstance=appInstance||app.getApps().find(a=>a.name==='[DEFAULT]')||app.initializeApp(cfg);auth=api.getAuth(appInstance);db=fs.getFirestore(appInstance);
  try{await loginDeadline57(api.setPersistence(auth,api.browserLocalPersistence),5000,'login-timeout')}catch(e){console.warn('Login persistence unavailable',e)}
  await loginDeadline57(auth.authStateReady(),10000,'login-timeout');if(!valid(id))return;
  if(auth.currentUser)await accountFor(auth.currentUser,id);else{google.disabled=false;status.textContent=''}
 }catch(e){if(valid(id)){failed(e,initialize);google.disabled=true;status.textContent='החיבור ל-Google לא זמין כרגע. אפשר להיכנס לעיר או לנסות שוב.'}}}
 initialize();
 return selection;
}
