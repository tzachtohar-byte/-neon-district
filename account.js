// Neon District account gate and isolated saves. No service-account secrets in client code.
const keys=['neon-v1','neon-wardrobe','neon-avatar'];
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
export async function openAccount(){
 const panel=document.createElement('section');
 panel.style.cssText='position:fixed;inset:0;z-index:10000;background:linear-gradient(150deg,#071521,#142f40);display:grid;place-items:center;padding:18px;overflow:auto;color:#edfaff;direction:rtl';
 panel.innerHTML='<div style="width:min(440px,100%);padding:24px;border:1px solid #3c6474;border-radius:18px;background:#102435;box-sizing:border-box;text-align:center"><div style="color:#72e8da;letter-spacing:3px">NEON DISTRICT</div><h1 style="font-size:32px;margin:18px 0">החיים שלך בעיר</h1><p>התחברי עם Google כדי לשמור נכסים, כסף, בגדים ומשימות בין מכשירים.</p><button id="ndGoogle" disabled style="width:100%;height:48px;background:#fff;color:#253243;border-radius:9px;margin:10px 0">התחברות עם Google</button><button id="ndGuest" style="width:100%;height:46px;border-radius:9px">המשך כאורחת · שמירה במכשיר</button><p id="ndAccountStatus" role="status" style="font-size:13px;color:#b2d0df">בודק חיבור לענן…</p></div>';
 document.body.append(panel);
 const google=panel.querySelector('#ndGoogle'),guest=panel.querySelector('#ndGuest'),status=panel.querySelector('#ndAccountStatus');
 let auth,api,db,fs,finished=false,resolve;
 const selection=new Promise(r=>resolve=r);
 const select=account=>{if(finished)return;finished=true;panel.remove();resolve(account)};
 const local=()=>({storage:localStorage,label:'אורחת · שמירה במכשיר',sync:async()=>{},logout:null});
 guest.onclick=()=>select(local());
 async function accountFor(user){
  guest.disabled=google.disabled=true;status.textContent='טוען שמירה אישית…';
  const prefix='neon-account:'+user.uid+':',ref=fs.doc(db,'neonSaves',user.uid);
  let remote,version=0,blocked=false,dirty=false,last=0,saving=false;
  const cache=()=>Object.fromEntries(keys.map(k=>[k,read(prefix+k)]).filter(([,v])=>v!==null));
  const show=msg=>{const el=document.getElementById('ndCloudStatus');if(el)el.textContent=msg};
  try{
   const snap=await fs.getDocFromServer(ref);remote=snap.exists()?snap.data():null;version=remote?.revision||0;
   const cached=cache(),cachedVersion=Number(read(prefix+'revision')||0),pending=read(prefix+'dirty')==='1';
   if(remote&&pending&&cachedVersion!==version){
    const keep=confirm('קיימות שתי שמירות שונות. אישור = שמירת הענן האחרונה; ביטול = המשך מקומי בלי לדרוס את הענן.');
    if(!keep){blocked=true}else{for(const k of keys){if(typeof remote.data?.[k]==='string')write(prefix+k,remote.data[k]);else try{localStorage.removeItem(prefix+k)}catch{}}write(prefix+'dirty','0')}
   }else if(remote&&(!pending||!cached['neon-v1'])){
    for(const k of keys){if(typeof remote.data?.[k]==='string')write(prefix+k,remote.data[k]);else try{localStorage.removeItem(prefix+k)}catch{}}
   }else if(!remote&&!cached['neon-v1']&&read('neon-v1')&&confirm('להעתיק את ההתקדמות המקומית הקיימת לחשבון Google הזה? ההתקדמות המקורית תישאר במכשיר.')){
    for(const k of keys){const v=read(k);if(v!==null)write(prefix+k,v)}dirty=true;
   }
   if(!blocked)write(prefix+'revision',String(version));
   dirty=dirty||(!blocked&&read(prefix+'dirty')==='1');
  }catch(e){blocked=true;status.textContent='לא ניתן לקרוא את הענן. אפשר להמשיך עם שמירה מקומית של החשבון.';if(!cache()['neon-v1']){guest.disabled=false;google.disabled=false;return}}
  if(finished)return;
  const storage={getItem:k=>read(keys.includes(k)?prefix+k:k),setItem(k,v){write(keys.includes(k)?prefix+k:k,String(v));if(keys.includes(k)){dirty=true;write(prefix+'dirty','1')}}};
  async function sync(force=false){
   if(blocked||saving||!dirty||(!force&&Date.now()-last<45000))return;
   const data=cache();if(!data['neon-v1'])return;
   saving=true;dirty=false;last=Date.now();
   try{
    await fs.runTransaction(db,async tx=>{const snap=await tx.get(ref),rev=snap.exists()?(snap.data().revision||0):0;if(rev!==version)throw Error('save-conflict');tx.set(ref,{data,revision:version+1,updatedAt:fs.serverTimestamp()})});
    version++;write(prefix+'revision',String(version));write(prefix+'dirty',dirty?'1':'0');show('נשמר בענן ✓');
   }catch(e){dirty=true;write(prefix+'dirty','1');if(e.message==='save-conflict'){blocked=true;show('שמירה אחרת בענן · רענני כדי לבחור גרסה')}else show('אין סנכרון כרגע · נשמר במכשיר')}
   finally{saving=false}
  }
  select({storage,label:user.displayName||'חשבון Google',sync,cloudState:blocked?'שמירה מקומית בלבד':'חשבון Google מחובר',logout:async()=>{await sync(true);if(dirty&&!confirm('יש שינויים שלא סונכרנו. לצאת בכל זאת? הם יישארו במכשיר.'))return;await api.signOut(auth);location.reload()}});
 }
 google.onclick=async()=>{google.disabled=guest.disabled=true;try{const result=await api.signInWithPopup(auth,new api.GoogleAuthProvider());await accountFor(result.user)}catch(e){status.textContent='לא ניתן להתחבר כרגע: '+(e.code||'שגיאת חיבור');google.disabled=guest.disabled=false}};
 (async()=>{try{
  const cfg=await fetch('./firebase-config.json',{cache:'no-store',signal:AbortSignal.timeout(6000)}).then(r=>{if(!r.ok)throw Error('config');return r.json()});
  if(!cfg.apiKey||!cfg.projectId||!cfg.authDomain||!cfg.appId)throw Error('config');
  const base='https://www.gstatic.com/firebasejs/10.14.1/';
  const [app,authApi,firestore]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  if(finished)return;api=authApi;fs=firestore;const instance=app.initializeApp(cfg);auth=api.getAuth(instance);db=fs.getFirestore(instance);await api.setPersistence(auth,api.browserLocalPersistence);
  await auth.authStateReady();if(finished)return;
  if(auth.currentUser)await accountFor(auth.currentUser);else{google.disabled=false;status.textContent='בחרי איך להיכנס לעיר'}
 }catch{if(!finished){google.disabled=true;status.textContent='Google עדיין לא הוגדר או שאין חיבור. השמירה המקומית זמינה.'}}})();
 return selection;
}
