/* Feather Arcade Spark — all I/O uses Firebase Auth + Cloud Firestore.
 * Rules enforce ownership, atomic reward counts and server-time cooldown.
 * Random choice is client-side, so it is not cheat-proof. */
const SPARK_WEIGHTS=Object.freeze({common:60,epic:25,mythic:12,legendary:3});
const SPARK_RARITIES=Object.keys(SPARK_WEIGHTS);
const SPARK_COOLDOWN=3600000;
const millis=t=>t?.toMillis?.()??0;
const clientError=(message,code="arcade/invalid")=>Object.assign(new Error(message),{code});
export function sparkOdds(cards){
  const has=new Set(cards.filter(c=>c.active===true).map(c=>c.rarity));
  const sum=SPARK_RARITIES.reduce((n,r)=>n+(has.has(r)?SPARK_WEIGHTS[r]:0),0);
  return Object.fromEntries(SPARK_RARITIES.map(r=>[r,sum&&has.has(r)?100*SPARK_WEIGHTS[r]/sum:0]));
}
function secureRandomInt(n){
  if(!Number.isSafeInteger(n)||n<1||n>0x100000000)throw Error("Invalid random range");
  const buffer=new Uint32Array(1), limit=Math.floor(0x100000000/n)*n;
  do{globalThis.crypto.getRandomValues(buffer);}while(buffer[0]>=limit);
  return buffer[0]%n;
}
export function sparkChoose(cards,rng=secureRandomInt){
  const groups=SPARK_RARITIES.map(r=>({weight:SPARK_WEIGHTS[r],cards:cards.filter(c=>c.active===true&&c.rarity===r)})).filter(g=>g.cards.length);
  const total=groups.reduce((n,g)=>n+g.weight,0);
  if(!total)return null;
  let roll=rng(total);
  for(const g of groups){if(roll<g.weight)return g.cards[rng(g.cards.length)];roll-=g.weight;}
  throw Error("Invalid random result");
}
export function sparkNormalizeCard(input){
  function field(key,max,required=true){
    const val=typeof input[key]==="string"?input[key].trim():"";
    if((required&&!val)||val.length>max)throw clientError("Campo inválido: "+key);
    return val;
  }
  const name=field("name",100),rpg=field("rpg",100),rarity=field("rarity",20);
  if(!SPARK_RARITIES.includes(rarity))throw clientError("Raridade inválida.");
  let imageUrl;
  try{const u=new URL(field("imageUrl",1800));if(u.protocol!=="https:"||!u.hostname||u.username||u.password||u.href.length>1800)throw Error();imageUrl=u.href;}
  catch{throw clientError("Usa um link HTTPS direto para a imagem.");}
  return {name,rpg,rarity,imageUrl,description:field("description",600,false),active:input.active===true};
}
const validId=id=>typeof id==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(id);
export function createArcadeSparkStore(sdk,app){
  const {getFirestore,collection,doc,query,where,getDocFromServer,getDocsFromServer,setDoc,runTransaction,serverTimestamp}=sdk;
  const db=getFirestore(app),catalog=collection(db,"featherArcadeCatalog");
  const player=uid=>doc(db,"featherArcadePlayers",uid);
  const ownedCollection=uid=>collection(db,"featherArcadePlayers",uid,"cards");
  const ownedCard=(uid,id)=>doc(db,"featherArcadePlayers",uid,"cards",id);
  const clockRef=uid=>doc(db,"featherArcadePlayers",uid,"meta","clock");
  const allCards=snap=>snap.docs.map(d=>({...d.data(),id:d.id}));
  const activeCatalog=async()=>allCards(await getDocsFromServer(query(catalog,where("active","==",true))));
  let calibration=null, inFlight=null;
  const estimatedNow=uid=>calibration?.uid===uid?calibration.ms+Math.max(0,performance.now()-calibration.perf):Date.now();
  function remember(uid,serverMs){if(serverMs>0)calibration={uid,ms:serverMs,perf:performance.now()};}
  // A tiny private server-timestamp document calibrates the displayed clock.
  // Refresh only every 10 minutes; game writes never trust the device time.
  async function synchronizeClock(uid){
    if(calibration?.uid===uid&&performance.now()-calibration.perf<600000)return estimatedNow(uid);
    if(inFlight?.uid===uid)return inFlight.promise;
    const promise=(async()=>{
      const ref=clockRef(uid);
      let wrote=false;
      try{await setDoc(ref,{at:serverTimestamp()});wrote=true;}
      catch(e){if(e.code!=="permission-denied")return estimatedNow(uid);}
      try{
        const snap=await getDocFromServer(ref), ms=millis(snap.data()?.at);
        // A successful write is a fresh server timestamp. A rejected write may
        // be caused by another tab's rate limit; its old probe isn't reliable.
        if(wrote&&ms)remember(uid,ms);
      }catch{}
      return estimatedNow(uid);
    })();
    inFlight={uid,promise};
    try{return await promise;}finally{if(inFlight?.promise===promise)inFlight=null;}
  }
  async function getState(uid){
    const [p, cards, owned]=await Promise.all([
      getDocFromServer(player(uid)),activeCatalog(),getDocsFromServer(ownedCollection(uid)),synchronizeClock(uid)
    ]);
    const profile=p.data()||{}, current=new Map(cards.map(c=>[c.id,c]));
    const mine=owned.docs.map(d=>{
      const i=d.data(), latest=current.get(d.id);
      return {...(latest||{...i.card,id:d.id,active:false}),count:i.count,firstAt:millis(i.firstAt),lastAt:millis(i.lastAt)};
    });
    const ownedIds=new Set(mine.map(c=>c.id));
    const locked=cards.filter(c=>!ownedIds.has(c.id)).map(c=>({id:c.id,rpg:c.rpg,rarity:c.rarity,active:true,count:0}));
    // Names/art are hidden in the normal UI, not secret from direct catalogue reads.
    return {serverNow:estimatedNow(uid),nextAvailableAt:profile.lastOpenedAt?millis(profile.lastOpenedAt)+SPARK_COOLDOWN:0,
      totalOpened:profile.totalOpened||0,lastRewardId:profile.lastRewardId||null,
      catalogCount:cards.length,odds:sparkOdds(cards),cards:[...mine,...locked]};
  }
  async function openChest(uid){
    const pool=await activeCatalog(), selected=sparkChoose(pool);
    if(!selected)throw clientError("Ainda não há cartas disponíveis.");
    const pRef=player(uid), cRef=doc(catalog,selected.id), iRef=ownedCard(uid,selected.id);
    // Pick exactly once before the retryable callback. Re-read the selected card
    // inside the transaction so it cannot be claimed after being retired.
    const result=await runTransaction(db,async tx=>{
      const p=await tx.get(pRef), c=await tx.get(cRef), i=await tx.get(iRef);
      const old=p.data()||{}, item=i.data()||{}, card=c.data();
      if(!card||card.active!==true)throw clientError("Esta carta deixou de estar disponível. Tenta novamente.");
      const next=old.lastOpenedAt?millis(old.lastOpenedAt)+SPARK_COOLDOWN:0;
      if(next>estimatedNow(uid))throw Object.assign(clientError("O baú ainda está a recarregar.","arcade/cooldown"),{details:{nextAvailableAt:next,serverNow:estimatedNow(uid)}});
      const count=(item.count||0)+1,totalOpened=(old.totalOpened||0)+1;
      tx.set(pRef,{lastOpenedAt:serverTimestamp(),lastRewardId:selected.id,totalOpened});
      tx.set(iRef,{card,count,firstAt:i.exists()?item.firstAt:serverTimestamp(),lastAt:serverTimestamp()});
      return {id:selected.id,card,count,totalOpened,firstAt:millis(item.firstAt)};
    });
    // The transaction has committed. If the read fails, still show the awarded
    // card; normal refresh will retrieve the authoritative timestamps later.
    let at=estimatedNow(uid);
    try{
      const latest=await getDocFromServer(pRef);
      const stored=latest.data();
      if(stored?.totalOpened===result.totalOpened&&millis(stored.lastOpenedAt)){
        at=millis(stored.lastOpenedAt);remember(uid,at);
      }
    }catch{}
    return {card:{...result.card,id:result.id,count:result.count,firstAt:result.firstAt||at,lastAt:at},
      duplicate:result.count>1,totalOpened:result.totalOpened,serverNow:estimatedNow(uid),nextAvailableAt:at+SPARK_COOLDOWN};
  }
  async function adminSave(payload){
    const id=payload.id;
    if(id&&!validId(id))throw clientError("ID inválido.");
    const card=sparkNormalizeCard(payload),ref=id?doc(catalog,id):doc(catalog);
    if(id&&!(await getDocFromServer(ref)).exists())throw clientError("Carta não encontrada.");
    await setDoc(ref,card);
    return {card:{...card,id:ref.id}};
  }
  return {
    resetClock(){calibration=null;inFlight=null;},
    async call(uid,name,payload={}){
      if(!uid)throw clientError("Identifica-te primeiro.","arcade/unauthenticated");
      switch(name){
        case "arcadeGetState":return getState(uid);
        case "arcadeOpenChest":return openChest(uid);
        case "arcadeAdminList":return {cards:allCards(await getDocsFromServer(catalog))};
        case "arcadeAdminSave":return adminSave(payload);
        default:throw clientError("Operação desconhecida.");
      }
    }
  };
}

/* Feather Arcade — interface gráfica */
export function createArcade({app,user,isAdmin,campaigns,login,toast,configured}) {
  const $=id=>document.getElementById(id);
  const NAMES={common:"COMUM",epic:"ÉPICA",mythic:"MÍTICA",legendary:"LENDÁRIA"};
  const ORDER=["common","epic","mythic","legendary"];
  const COOLDOWN=3600000;
  let visible=false, generation=0, data=null, fetching=false, busy=false, err="", tab="all", adminCards=[], adminBusy=false, adminLoading=false, adminRequest=0;
  let serverAnchor=0, perfAnchor=0, storePromise;
  const timer=$("arcadeTimer"), openBtn=$("arcadeOpenBtn"), chest=$("arcadeChestVisual"), chestImg=$("arcadeChestImg");
  const dialog=$("arcadeCardDialog"), form=$("arcadeAdminForm"), adminStatus=$("arcadeAdminStatus");
  const text=(id,value)=>{$(id).textContent=value;};
  const hide=(id,yes)=>$(id).classList.toggle("hidden",yes);
  const node=(tag,cls,value)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=value;return el;};
  function image(url,alt) {
    const img=node("img","");img.alt=alt;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
    img.addEventListener("error",()=>{img.replaceWith(node("div","arcade-image-error","IMAGEM INDISPONÍVEL"));},{once:true});
    try {const u=new URL(url);if(u.protocol!=="https:")throw Error();img.src=u.href;} catch {return node("div","arcade-image-error","IMAGEM INDISPONÍVEL");}
    return img;
  }
  async function call(name,payload={}) {
    if(!configured())throw Error("Firebase ainda não configurado.");
    const uid=user()?.uid;
    if(!uid)throw clientError("Identifica-te primeiro.","arcade/unauthenticated");
    if(!storePromise)storePromise=import("https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js").then(m=>createArcadeSparkStore(m,app)).catch(e=>{storePromise=null;throw e;});
    const store=await storePromise;
    if(user()?.uid!==uid)throw clientError("A sessão mudou.","arcade/unauthenticated");
    return store.call(uid,name,payload);
  }
  const clock=()=>serverAnchor?serverAnchor+Math.max(0,performance.now()-perfAnchor):Date.now();
  function anchor(result) {if(Number.isFinite(result.serverNow)){serverAnchor=result.serverNow;perfAnchor=performance.now();}}
  const msLeft=()=>Math.max(0,(data?.nextAvailableAt||0)-clock());
  const fmtTime=ms=>{const sec=Math.ceil(ms/1000);return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,"0")).join(":");};
  const fmtDate=ms=>ms?new Intl.DateTimeFormat("pt-PT",{dateStyle:"medium",timeStyle:"short"}).format(new Date(ms)):"—";
  const fmtPct=n=>new Intl.NumberFormat("pt-PT",{maximumFractionDigits:1}).format(n)+"%";
  function errorMessage(e) {
    if(e?.code==="arcade/unauthenticated"||e?.code==="unauthenticated")return "Identifica-te primeiro.";
    if(e?.code==="permission-denied")return "O Firebase recusou esta ação. Confirma as Rules da versão Spark; o baú pode ainda estar a recarregar.";
    if(e?.code?.startsWith("arcade/"))return e.message;
    return "Não foi possível contactar o Arcade. Confirma a ligação e as Rules do Firestore.";
  }
  function chestState(open) {
    chest.classList.toggle("opened",open);
    const src=open?"./bauaberto.png":"./baufechado.png";
    if(chestImg.getAttribute("src")!==src){chestImg.hidden=false;chestImg.src=src;}
  }
  chestImg.addEventListener("error",()=>{chestImg.hidden=true;});
  chestImg.addEventListener("load",()=>{chestImg.hidden=false;});
  if(chestImg.complete&&!chestImg.naturalWidth)chestImg.hidden=true;
  const navImg=$("arcadeBtn").querySelector("img");
  navImg.addEventListener("error",()=>navImg.hidden=true);
  if(navImg.complete&&!navImg.naturalWidth)navImg.hidden=true;
  function paintTimer() {
    const signed=!!user(), left=msLeft(), ready=signed&&data&&data.catalogCount>0&&left<=0&&!busy&&!fetching&&!err;
    timer.textContent=data?fmtTime(left):"--:--:--";
    $("arcadeMeterFill").style.width=data?Math.max(0,Math.min(100,(1-left/COOLDOWN)*100))+"%":"0%";
    text("arcadeReadyBadge",busy?"A ABRIR":!signed?"VISITANTE":err?"INDISPONÍVEL":!data||fetching?"A SINCRONIZAR":!data.catalogCount?"SEM CARTAS":left>0?"A RECARREGAR":"DISPONÍVEL");
    openBtn.disabled=signed?!ready:false;
    openBtn.textContent=!signed?"IDENTIFICAR-ME":busy?"A ABRIR...":left>0?"BAÚ A RECARREGAR":"ABRIR BAÚ";
    text("arcadeStatus",!signed?"Entra na tua conta para guardar as cartas em qualquer dispositivo.":err||(!data||fetching?"A sincronizar com o servidor…":!data.catalogCount?"Ainda não há cartas disponíveis.":busy?"A sortear a tua carta…":left>0?"Podes voltar a abrir o baú quando o tempo terminar.":"O teu baú está pronto!"));
    hide("arcadeReloadBtn",!err||!signed||busy);
  }
  function renderRecent() {
    const target=$("arcadeRecent");target.replaceChildren();
    const card=data?.cards.find(c=>c.id===data.lastRewardId&&c.count>0);
    target.classList.toggle("hidden",!card);
    if(!card)return;
    target.append(node("h2","","ÚLTIMA CARTA"));
    const button=node("button","arcade-recent-button "+card.rarity);
    button.type="button";button.append(image(card.imageUrl,card.name));
    const details=node("div");details.append(node("strong","",card.name),node("small","",NAMES[card.rarity]+" • ×"+card.count));button.append(details);
    button.addEventListener("click",()=>showCard(card,false));target.append(button);
  }
  function renderStats() {
    const acquired=data?.cards.filter(c=>c.count>0)||[];
    const activeOwned=acquired.filter(c=>c.active).length;
    text("arcadeUnique",data?acquired.length:"—");
    text("arcadeTotal",data?data.totalOpened:"—");
    text("arcadeProgressText",data?activeOwned+" / "+data.catalogCount:"—");
    $("arcadeProgressFill").style.width=(data?.catalogCount?100*activeOwned/data.catalogCount:0)+"%";
    ORDER.forEach((r,i)=>text("arcadeOdds"+r[0].toUpperCase()+r.slice(1),fmtPct(data?data.odds[r]??0:[60,25,12,3][i])));
    text("arcadeOddsNote",data?"Sorteio por raridade; as cartas dessa raridade têm a mesma probabilidade.":"Probabilidades base; ajustam-se às raridades disponíveis.");
    renderRecent();
  }
  function renderFilters() {
    const select=$("arcadeRpgFilter"), previous=select.value;
    select.replaceChildren(new Option("Todos os RPGs",""));
    [...new Set((data?.cards||[]).map(c=>c.rpg))].sort((a,b)=>a.localeCompare(b,"pt")).forEach(r=>select.add(new Option(r,r)));
    if([...select.options].some(o=>o.value===previous))select.value=previous;
  }
  function showCard(card,reward=false,duplicate=false) {
    if(!visible)return;
    const target=$("arcadeDialogContent");target.replaceChildren();
    dialog.className="arcade-card-dialog "+card.rarity+(reward?" reward":"");
    if(reward)target.append(node("div","arcade-reward-label",duplicate?"CARTA REPETIDA • +1 CÓPIA":"NOVA CARTA DESBLOQUEADA!"));
    target.append(node("div","arcade-dialog-rarity","◆ "+NAMES[card.rarity]));
    const art=node("div","arcade-dialog-art");art.append(image(card.imageUrl,card.name));target.append(art);
    const title=node("h2","",card.name);title.id="arcadeDialogTitle";target.append(title,node("p","arcade-dialog-rpg",card.rpg),node("p","arcade-copy-info","CÓPIAS: "+card.count+"  •  "+(!card.active?"EDIÇÃO RETIRADA":"COLEÇÃO")));
    if(card.description)target.append(node("p","arcade-description",card.description));
    if(card.firstAt)target.append(node("p","arcade-card-date","Obtida pela primeira vez: "+fmtDate(card.firstAt)));
    if(!dialog.open)dialog.showModal();
  }
  function renderCards() {
    const grid=$("arcadeCards");grid.replaceChildren();
    const rpg=$("arcadeRpgFilter").value, rarity=$("arcadeRarityFilter").value, search=$("arcadeSearch").value.trim().toLocaleLowerCase("pt");
    let cards=(data?.cards||[]).filter(c=>(!rpg||c.rpg===rpg)&&(!rarity||c.rarity===rarity)&&(tab==="all"||(tab==="owned"?c.count>0:!c.count))&&(!search||(c.name||"").toLocaleLowerCase("pt").includes(search)||c.rpg.toLocaleLowerCase("pt").includes(search)));
    const sort=$("arcadeSort").value;
    cards.sort((a,b)=>sort==="name"?(a.name||"~").localeCompare(b.name||"~","pt"):sort==="recent"?(b.lastAt||0)-(a.lastAt||0):ORDER.indexOf(b.rarity)-ORDER.indexOf(a.rarity)||(b.count||0)-(a.count||0));
    for(const c of cards) {
      const owned=c.count>0, item=node(owned?"button":"article","arcade-card "+c.rarity+(owned?"":" locked"));
      if(owned)item.type="button";
      const art=node("div","arcade-card-art");
      if(owned){art.append(image(c.imageUrl,c.name));art.append(node("span","arcade-card-count","×"+c.count));}
      else {const mystery=node("div","arcade-mystery");mystery.append(node("b","","?"),node("span","","POR DESCOBRIR"));art.append(mystery);}
      const caption=node("div","arcade-card-caption");caption.append(node("small","arcade-card-rarity","◆ "+NAMES[c.rarity]),node("strong","",owned?c.name:"???"),node("span","",c.rpg));
      if(!c.active)caption.append(node("small","arcade-retired","EDIÇÃO RETIRADA"));
      item.append(art,caption);
      if(owned)item.addEventListener("click",()=>showCard(c,false));
      grid.append(item);
    }
    text("arcadeEmpty",!user()?"Identifica-te para ver o álbum.":err&&!data?err:!data?"A carregar coleção…":!data.cards.length?"O catálogo ainda está vazio.":!cards.length?"Não há cartas com estes filtros.":"");
    hide("arcadeEmpty",cards.length>0);
  }
  function paint(){paintTimer();renderStats();renderFilters();renderCards();}
  async function refresh() {
    if(!user()||fetching||busy)return;
    const token=generation;fetching=true;err="";paintTimer();
    try {const result=await call("arcadeGetState");if(token!==generation)return;data=result;anchor(result);}
    catch(e){if(token!==generation)return;err=errorMessage(e);}
    finally{if(token===generation){fetching=false;paint();}}
  }
  async function openChest() {
    if(!user()){login();return;}
    if(!data||busy||fetching||err||msLeft()>0||!data.catalogCount)return;
    const token=generation;busy=true;paintTimer();chest.classList.add("shaking");
    try {
      const result=await call("arcadeOpenChest");
      if(token!==generation)return;
      anchor(result);
      data.nextAvailableAt=result.nextAvailableAt;data.totalOpened=result.totalOpened;data.lastRewardId=result.card.id;
      data.cards=data.cards.filter(c=>c.id!==result.card.id);data.cards.push(result.card);
      chestState(true);paint();
      if(visible)showCard(result.card,true,result.duplicate);
      setTimeout(()=>{if(token===generation)chestState(false);},2500);
    } catch(e) {
      if(token!==generation)return;
      err=errorMessage(e);toast(err);
      if(e.details?.serverNow){anchor(e.details);data.nextAvailableAt=e.details.nextAvailableAt;}
    } finally {
      if(token===generation){busy=false;chest.classList.remove("shaking");paint();await refresh();}
    }
  }
  openBtn.addEventListener("click",openChest);
  $("arcadeReloadBtn").addEventListener("click",refresh);
  $("arcadeDialogClose").addEventListener("click",()=>dialog.close());
  $("arcadeDialogDone").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
  document.querySelectorAll("[data-arcade-tab]").forEach(b=>b.addEventListener("click",()=>{
    tab=b.dataset.arcadeTab;document.querySelectorAll("[data-arcade-tab]").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b));});renderCards();
  }));
  ["arcadeRpgFilter","arcadeRarityFilter","arcadeSort"].forEach(id=>$(id).addEventListener("change",renderCards));
  $("arcadeSearch").addEventListener("input",renderCards);
  setInterval(()=>{if(visible)paintTimer();},1000);
  setInterval(()=>{if(visible&&!document.hidden)refresh();},300000);
  document.addEventListener("visibilitychange",()=>{if(visible&&!document.hidden)refresh();});
  window.addEventListener("focus",()=>{if(visible)refresh();});
  function setVisible(value){visible=value;if(!visible){if(dialog.open)dialog.close();return;}paint();refresh();}
  function authChanged(){
    storePromise?.then(store=>store.resetClock()).catch(()=>{});
    generation++;adminRequest++;data=null;err="";fetching=false;busy=false;adminBusy=false;adminLoading=false;adminCards=[];adminStatus.textContent="";serverAnchor=0;
    chest.classList.remove("shaking");chestState(false);if(dialog.open)dialog.close();
    resetForm();renderAdminList();paint();if(visible)refresh();
  }
  function preview() {
    const container=$("arcadeAdminPreview"), url=$("arcadeAdminImage").value.trim();container.replaceChildren();
    if(url)container.append(image(url,"Pré-visualização"));else container.textContent="Pré-visualização da carta";
  }
  function resetForm(){
    form.reset();$("arcadeAdminId").value="";$("arcadeAdminActive").checked=true;text("arcadeAdminFormTitle","Nova carta");preview();
    $("arcadeAdminSave").disabled=false;
  }
  function editCard(c){
    $("arcadeAdminId").value=c.id;$("arcadeAdminName").value=c.name;$("arcadeAdminRpg").value=c.rpg;
    $("arcadeAdminRarity").value=c.rarity;$("arcadeAdminImage").value=c.imageUrl;$("arcadeAdminDescription").value=c.description||"";
    $("arcadeAdminActive").checked=c.active;text("arcadeAdminFormTitle","Editar: "+c.name);preview();
    form.scrollIntoView({block:"nearest",behavior:"smooth"});
  }
  function renderAdminList(){
    const list=$("arcadeAdminList");list.replaceChildren();
    const q=$("arcadeAdminSearch").value.trim().toLocaleLowerCase("pt");
    text("arcadeAdminCount","("+adminCards.length+")");
    const filtered=adminCards.filter(c=>(c.name+" "+c.rpg+" "+NAMES[c.rarity]).toLocaleLowerCase("pt").includes(q)).sort((a,b)=>a.name.localeCompare(b.name,"pt"));
    for(const c of filtered){
      const row=node("button","arcade-admin-row");row.type="button";row.append(image(c.imageUrl,c.name));
      const info=node("div");info.append(node("strong","",c.name),node("small","",c.rpg),node("span","arcade-admin-rarity "+c.rarity,NAMES[c.rarity]+" • "+(c.active?"ATIVA":"OCULTA")));row.append(info,node("span","arcade-admin-edit","EDITAR"));
      row.addEventListener("click",()=>{if(!adminBusy)editCard(c);});list.append(row);
    }
    if(!filtered.length)list.append(node("p","arcade-admin-empty",q?"Nenhum resultado.":"Ainda não há cartas."));
  }
  async function openAdmin(){
    if(!isAdmin()||adminLoading||adminBusy)return;
    const token=generation, request=++adminRequest;adminLoading=true;
    const dl=$("arcadeRpgList");dl.replaceChildren();campaigns().forEach(c=>{if(c.title)dl.append(new Option(c.title,c.title));});
    adminStatus.textContent="A carregar catálogo…";
    try{const result=await call("arcadeAdminList");if(token!==generation||request!==adminRequest)return;adminCards=result.cards;adminStatus.textContent="";renderAdminList();}
    catch(e){if(token===generation&&request===adminRequest)adminStatus.textContent=errorMessage(e);}
    finally{if(token===generation&&request===adminRequest)adminLoading=false;}
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();if(!isAdmin()||adminBusy||adminLoading)return;
    const token=generation;adminBusy=true;$("arcadeAdminSave").disabled=true;
    adminStatus.textContent="A guardar carta…";
    const payload={id:$("arcadeAdminId").value,name:$("arcadeAdminName").value,rpg:$("arcadeAdminRpg").value,rarity:$("arcadeAdminRarity").value,imageUrl:$("arcadeAdminImage").value,description:$("arcadeAdminDescription").value,active:$("arcadeAdminActive").checked};
    try {
      const result=await call("arcadeAdminSave",payload);if(token!==generation)return;
      adminCards=adminCards.filter(c=>c.id!==result.card.id);adminCards.push(result.card);renderAdminList();resetForm();adminStatus.textContent="Carta guardada.";toast("ARCADE // Carta guardada.");if(visible)refresh();
    }catch(error){if(token===generation)adminStatus.textContent=errorMessage(error);}
    finally{if(token===generation){adminBusy=false;$("arcadeAdminSave").disabled=false;}}
  });
  $("arcadeAdminNew").addEventListener("click",()=>{if(!adminBusy)resetForm();});
  $("arcadeAdminReload").addEventListener("click",openAdmin);
  $("arcadeAdminImage").addEventListener("change",preview);
  $("arcadeAdminSearch").addEventListener("input",renderAdminList);
  return {setVisible,authChanged,openAdmin};
}
