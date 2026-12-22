/* Feather Arcade Spark — all I/O uses Firebase Auth + Cloud Firestore.
 * Rules enforce ownership, atomic reward counts and server-time cooldown.
 * Random choice is client-side, so it is not cheat-proof. */
const SPARK_WEIGHTS=Object.freeze({common:50,rare:20,epic:15,mythic:12,legendary:3});
export const ROLL_BONUSES=Object.freeze({common:1,rare:3,epic:5,mythic:7,legendary:10});
const SPARK_RARITIES=Object.keys(SPARK_WEIGHTS);
const SPARK_COOLDOWN=1800000;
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
export function rollChance(bonus){return Math.max(0,Math.min(100,(Math.floor(bonus)+1)*5));}
export function normalizeSacrifices(input){
  if(!input||typeof input!=="object"||Array.isArray(input))throw clientError("Seleção inválida.");
  let sum=0;const entries=Object.entries(input);
  if(entries.length>5)throw clientError("Máximo de cinco cópias.");
  for(const [id,q] of entries){if(!validId(id)||!Number.isInteger(q)||q<1||q>5)throw clientError("Seleção inválida.");sum+=q;}
  if(sum>5)throw clientError("Máximo de cinco cópias.");
  return Object.fromEntries(entries);
}
export function normalizeTrade(input,uid){
  const {to,offerId,wantId}=input,offerQty=Number(input.offerQty),wantQty=Number(input.wantQty);
  if(!validId(to)||to===uid||!validId(offerId)||!validId(wantId)||offerId===wantId||
    !Number.isInteger(offerQty)||offerQty<1||offerQty>5||!Number.isInteger(wantQty)||wantQty<1||wantQty>5)
    throw clientError("Seleciona duas cartas diferentes e quantidades de 1 a 5.");
  return {to,offerId,wantId,offerQty,wantQty};
}
export function createArcadeSparkStore(sdk,app){
  const {getFirestore,collection,doc,query,where,getDocFromServer,getDocsFromServer,setDoc,deleteDoc,runTransaction,serverTimestamp}=sdk;
  const db=getFirestore(app),catalog=collection(db,"featherArcadeCatalog");
  const player=uid=>doc(db,"featherArcadePlayers",uid);
  const directoryCollection=collection(db,"featherArcadeDirectory");
  const directoryRef=uid=>doc(directoryCollection,uid);
  const tradesCollection=collection(db,"featherArcadeTrades");
  const tradeRef=id=>doc(tradesCollection,id);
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
    const mine=owned.docs.filter(d=>d.data().count>0).map(d=>{
      const i=d.data(), latest=current.get(d.id);
      return {...(latest||{...i.card,id:d.id,active:false}),count:i.count,storedRarity:i.card.rarity,firstAt:millis(i.firstAt),lastAt:millis(i.lastAt)};
    });
    const ownedIds=new Set(mine.map(c=>c.id));
    const locked=cards.filter(c=>!ownedIds.has(c.id)).map(c=>({id:c.id,rpg:c.rpg,rarity:c.rarity,active:true,count:0}));
    // Names/art are hidden in the normal UI, not secret from direct catalogue reads.
    const roll=profile.roll?{value:profile.roll.value,bonus:profile.roll.bonus,success:profile.roll.value+profile.roll.bonus>=20,sacrifices:profile.roll.sacrifices}:null;
    return {serverNow:estimatedNow(uid),lastOpenedAt:millis(profile.lastOpenedAt),roll,nextAvailableAt:roll?.success?0:profile.lastOpenedAt?millis(profile.lastOpenedAt)+SPARK_COOLDOWN:0,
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
      const next=old.roll&&old.roll.value+old.roll.bonus>=20?0:old.lastOpenedAt?millis(old.lastOpenedAt)+SPARK_COOLDOWN:0;
      if(next>estimatedNow(uid))throw Object.assign(clientError("O baú ainda está a recarregar.","arcade/cooldown"),{details:{nextAvailableAt:next,serverNow:estimatedNow(uid)}});
      const count=(item.count||0)+1,totalOpened=(old.totalOpened||0)+1;
      tx.set(pRef,{lastOpenedAt:serverTimestamp(),lastRewardId:selected.id,totalOpened,roll:null});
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
      duplicate:result.count>1,totalOpened:result.totalOpened,lastOpenedAt:at,roll:null,serverNow:estimatedNow(uid),nextAvailableAt:at+SPARK_COOLDOWN};
  }
  async function rollD20(uid, payload){
    const sacrifices=normalizeSacrifices(payload.sacrifices), value=secureRandomInt(20)+1;
    const refs=Object.keys(sacrifices).map(id=>[id,ownedCard(uid,id)]);
    return runTransaction(db,async tx=>{
      const pRef=player(uid), p=await tx.get(pRef), old=p.data()||{};
      const items=await Promise.all(refs.map(async ([id,ref])=>[id,ref,await tx.get(ref)]));
      if(!p.exists()||old.roll||!millis(old.lastOpenedAt)||estimatedNow(uid)>=millis(old.lastOpenedAt)+SPARK_COOLDOWN)
        throw clientError("Já não tens uma rolagem disponível.");
      let bonus=0;
      for(const [id,,snap] of items){
        const item=snap.data(), q=sacrifices[id];
        if(!item||item.count-q<1||!ROLL_BONUSES[item.card.rarity])throw clientError("Só podes sacrificar cópias repetidas. Atualiza a coleção.");
        bonus+=q*ROLL_BONUSES[item.card.rarity];
      }
      const roll={value,bonus,sacrifices,at:serverTimestamp()};
      tx.update(pRef,{roll});
      for(const [id,ref,snap] of items)tx.update(ref,{count:snap.data().count-sacrifices[id],lastAt:serverTimestamp()});
      return {value,bonus,sacrifices,success:value+bonus>=20,serverNow:estimatedNow(uid),nextAvailableAt:value+bonus>=20?0:millis(old.lastOpenedAt)+SPARK_COOLDOWN};
    });
  }
  async function tradeJoin(uid){
    const profile=(await getDocFromServer(doc(db,"users",uid))).data();
    const name=profile?.displayName;
    if(typeof name!=="string"||name.length<2||name.length>30)throw clientError("Cria primeiro um perfil no Feather Archive.");
    await setDoc(directoryRef(uid),{displayName:name});
    return {joined:true};
  }
  async function tradeList(uid){
    const [directory,incoming,outgoing]=await Promise.all([
      getDocsFromServer(directoryCollection),
      getDocsFromServer(query(tradesCollection,where("to","==",uid))),
      getDocsFromServer(query(tradesCollection,where("from","==",uid)))
    ]);
    const people=allCards(directory).sort((a,b)=>a.displayName.localeCompare(b.displayName,"pt"));
    const trades=[...allCards(incoming),...allCards(outgoing)].map(t=>({...t,createdAt:millis(t.createdAt),updatedAt:millis(t.updatedAt)}))
      .sort((a,b)=>(b.status==="pending")-(a.status==="pending")||b.createdAt-a.createdAt);
    return {joined:people.some(p=>p.id===uid),people:people.filter(p=>p.id!==uid),trades};
  }
  async function tradeInventory(uid,target){
    if(!validId(target)||target===uid)throw clientError("Seleciona outro jogador.");
    const snap=await getDocsFromServer(ownedCollection(target));
    return snap.docs.map(d=>({...d.data().card,id:d.id,count:d.data().count})).filter(c=>c.count>0);
  }
  async function tradePropose(uid,payload){
    const {to,offerId,wantId,offerQty,wantQty}=normalizeTrade(payload,uid);
    const [me,them,offer,want]=await Promise.all([getDocFromServer(directoryRef(uid)),getDocFromServer(directoryRef(to)),
      getDocFromServer(ownedCard(uid,offerId)),getDocFromServer(ownedCard(to,wantId))]);
    if(!me.exists()||!them.exists())throw clientError("Ambos os jogadores têm de ativar as trocas.");
    if((offer.data()?.count||0)<offerQty||(want.data()?.count||0)<wantQty)throw clientError("Quantidade insuficiente.");
    const ref=doc(tradesCollection);
    await setDoc(ref,{from:uid,to,fromName:me.data().displayName,toName:them.data().displayName,
      offerId,wantId,offerQty,wantQty,offerName:offer.data().card.name,wantName:want.data().card.name,
      status:"pending",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    return {id:ref.id};
  }
  async function tradeRespond(uid,payload){
    const {id,action}=payload;
    if(!validId(id)||!["accepted","declined","cancelled"].includes(action))throw clientError("Ação inválida.");
    const ref=tradeRef(id);
    return runTransaction(db,async tx=>{
      const snap=await tx.get(ref), t=snap.data();
      if(!t||t.status!=="pending")throw clientError("Esta proposta já foi resolvida.");
      const expected=action==="cancelled"?t.from:t.to;
      if(expected!==uid)throw clientError("Sem permissão para esta ação.");
      if(action!=="accepted"){tx.update(ref,{status:action,updatedAt:serverTimestamp()});return {status:action};}
      const refs=[ownedCard(t.from,t.offerId),ownedCard(t.to,t.wantId),ownedCard(t.from,t.wantId),ownedCard(t.to,t.offerId)];
      const docs=await Promise.all(refs.map(r=>tx.get(r)));
      const [offer,want,receiveFrom,receiveTo]=docs.map(d=>d.data()||{});
      if((offer.count||0)<t.offerQty||(want.count||0)<t.wantQty)throw clientError("Alguém já não tem as cartas necessárias. A troca não foi realizada.");
      const moveOut=(r,x,count)=>tx.set(r,{card:x.card,firstAt:x.firstAt,count:x.count-count,lastAt:serverTimestamp(),lastTradeId:id});
      const moveIn=(r,x,source,count)=>tx.set(r,{card:source.card,firstAt:x.firstAt||serverTimestamp(),count:(x.count||0)+count,lastAt:serverTimestamp(),lastTradeId:id});
      moveOut(refs[0],offer,t.offerQty);moveOut(refs[1],want,t.wantQty);
      moveIn(refs[2],receiveFrom,want,t.wantQty);moveIn(refs[3],receiveTo,offer,t.offerQty);
      tx.update(ref,{status:"accepted",updatedAt:serverTimestamp()});
      return {status:"accepted"};
    });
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
        case "arcadeRoll":return rollD20(uid,payload);
        case "arcadeTradeJoin":return tradeJoin(uid);
        case "arcadeTradeLeave":await deleteDoc(directoryRef(uid));return {joined:false};
        case "arcadeTradeList":return tradeList(uid);
        case "arcadeTradeInventory":return tradeInventory(uid,payload.target);
        case "arcadeTradePropose":return tradePropose(uid,payload);
        case "arcadeTradeRespond":return tradeRespond(uid,payload);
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
  const NAMES={common:"COMUM",rare:"RARA",epic:"ÉPICA",mythic:"MÍTICA",legendary:"LENDÁRIA"};
  const ORDER=SPARK_RARITIES;
  const COOLDOWN=1800000;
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
    hide("arcadeGoRoll",!(signed&&data?.lastOpenedAt&&!data?.roll&&left>0));
    $("arcadeGoRoll").disabled=busy||fetching||!!err;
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
    ORDER.forEach((r,i)=>text("arcadeOdds"+r[0].toUpperCase()+r.slice(1),fmtPct(data?data.odds[r]??0:SPARK_WEIGHTS[r])));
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
    hide("arcadeDialogRoll",!reward);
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
  // Perfect Roll: selected duplicates are never persisted until the roll commits.
  let sacrificeSelection={}, tradeData=null, tradeCards=[], tradeBusy=false, tradeLoading=false, tradeRequest=0, tradeTargetRequest=0, tradeLoaded=false;
  const rollAvailable=()=>!!(user()&&data?.lastOpenedAt&&!data?.roll&&msLeft()>0&&!busy&&!fetching&&!err);
  function eligibleSacrifices(){
    return (data?.cards||[]).filter(c=>c.count>1&&ROLL_BONUSES[c.storedRarity||c.rarity]);
  }
  function tidySacrifices(){
    const available=new Map(eligibleSacrifices().map(c=>[c.id,c]));
    let remaining=5;
    for(const id of Object.keys(sacrificeSelection)){
      const q=Math.min(sacrificeSelection[id],Math.max(0,(available.get(id)?.count||0)-1),remaining);
      if(q>0){sacrificeSelection[id]=q;remaining-=q;}else delete sacrificeSelection[id];
    }
  }
  function selectedStats(){
    const byId=new Map(eligibleSacrifices().map(c=>[c.id,c]));
    let count=0,bonus=0;
    for(const [id,q] of Object.entries(sacrificeSelection)){const c=byId.get(id);if(c){count+=q;bonus+=q*ROLL_BONUSES[c.storedRarity||c.rarity];}}
    return {count,bonus};
  }
  function paintRollSummary(){
    const {count,bonus}=selectedStats(), result=data?.roll;
    const available=rollAvailable(), effectiveBonus=result?result.bonus:bonus, chance=rollChance(effectiveBonus);
    text("arcadeSacrificeCount",count+"/5");
    text("arcadeRollChance",chance+"%");
    $("arcadeRollMeter").style.width=chance+"%";
    text("arcadeDiceNumber",result?String(result.value):"D20");
    text("arcadeRollEquation",result?result.value+" + "+result.bonus+" = "+(result.value+result.bonus):"1D20 + "+bonus+"  •  "+(bonus>=19?"SUCESSO GARANTIDO":"NECESSITAS DE "+Math.max(1,20-bonus)+"+"));
    $("arcadeDice").classList.toggle("perfect",!!result?.success);
    text("arcadeRollState",result?(result.success?"PERFECT!":"TENTATIVA USADA"):available?"DISPONÍVEL":"BLOQUEADO");
    text("arcadeRollMessage",result?(result.success?"PERFECT! O baú está desbloqueado.":"Falhaste. O temporizador mantém-se.") : available?"Rola com ou sem cópias. Um total de 20 ou mais desbloqueia o próximo baú.":"Abre um baú para desbloquear uma rolagem.");
    $("arcadeRollBtn").disabled=!available;
    $("arcadeRollBtn").textContent=busy?"A PROCESSAR…":"ROLAR D20";
    $("arcadeSacrificeList").querySelectorAll("button").forEach(b=>{
      const c=eligibleSacrifices().find(x=>x.id===b.dataset.card);
      b.disabled=!available||!c||(b.dataset.step==="1"?(count>=5||(sacrificeSelection[c.id]||0)>=c.count-1):!(sacrificeSelection[c.id]>0));
    });
  }
  function renderSacrifices(){
    tidySacrifices();const list=$("arcadeSacrificeList");list.replaceChildren();
    const eligible=eligibleSacrifices();
    for(const c of eligible){
      const rarity=c.storedRarity||c.rarity;
      const row=node("div","arcade-sacrifice-row "+rarity);
      row.append(image(c.imageUrl,c.name));
      const info=node("div","arcade-sacrifice-info");info.append(node("strong","",c.name),node("small","",NAMES[rarity]+" +"+ROLL_BONUSES[rarity]+" • "+(c.count-1)+" repetida(s)"));
      row.append(info);
      const controls=node("div","arcade-sacrifice-controls");
      for(const step of [-1,1]){
        const b=node("button","arcade-btn",step<0?"−":"+");b.type="button";b.dataset.card=c.id;b.dataset.step=String(step);
        b.setAttribute("aria-label",(step<0?"Retirar ":"Adicionar ")+c.name);
        b.addEventListener("click",()=>{
          if(!rollAvailable())return;
          const old=sacrificeSelection[c.id]||0, sum=selectedStats().count;
          if(step>0&&(sum>=5||old>=c.count-1)||step<0&&!old)return;
          if(old+step===0)delete sacrificeSelection[c.id];else sacrificeSelection[c.id]=old+step;
          renderSacrifices();
        });
        if(step>0)controls.append(node("strong","arcade-sacrifice-number",String(sacrificeSelection[c.id]||0)));
        controls.append(b);
      }
      row.append(controls);list.append(row);
    }
    text("arcadeSacrificeEmpty",user()?"Não tens cartas repetidas para sacrificar. Podes rolar sem bónus.":"Identifica-te para utilizar o dado.");
    hide("arcadeSacrificeEmpty",eligible.length>0);
    paintRollSummary();
  }
  async function doRoll(){
    if(!rollAvailable())return;
    const {count,bonus}=selectedStats();
    if(count&&!confirm("Sacrificar "+count+" cópia(s) por +"+bonus+"? São consumidas mesmo se falhares."))return;
    const token=generation, chosen={...sacrificeSelection};
    busy=true;paintTimer();paintRollSummary();$("arcadeDice").classList.add("rolling");
    try{
      const result=await call("arcadeRoll",{sacrifices:chosen});if(token!==generation)return;
      data.roll={value:result.value,bonus:result.bonus,success:result.success,sacrifices:result.sacrifices};
      data.nextAvailableAt=result.nextAvailableAt;
      for(const c of data.cards)if(chosen[c.id])c.count-=chosen[c.id];
      sacrificeSelection={};
      anchor(result);paint();
      toast(result.success?"PERFECT! O teu próximo baú está livre.":"DADO // A tentativa foi utilizada.");
    }catch(e){if(token===generation){toast(errorMessage(e));text("arcadeRollMessage",errorMessage(e));}}
    finally{if(token===generation){busy=false;$("arcadeDice").classList.remove("rolling");paint();await refresh();}}
  }
  $("arcadeRollBtn").addEventListener("click",doRoll);
  function goRoll(){if(dialog.open)dialog.close();$("arcadeRollPanel").scrollIntoView({behavior:"smooth",block:"start"});}
  $("arcadeGoRoll").addEventListener("click",goRoll);
  $("arcadeDialogRoll").addEventListener("click",goRoll);

  // Trading is explicitly opt-in: no email or private user profile is exposed.
  const tradeStatus=message=>text("arcadeTradeStatus",message);
  function tradeChoice(select,cards,placeholder){
    const was=select.value;
    select.replaceChildren(new Option(placeholder,""));
    cards.forEach(c=>select.add(new Option(c.name+" • "+NAMES[c.rarity]+" • ×"+c.count,c.id)));
    if([...select.options].some(o=>o.value===was))select.value=was;
  }
  function ownTradeCards(){return (data?.cards||[]).filter(c=>c.count>0);}
  function renderTradePreviews(){
    const offer=ownTradeCards().find(c=>c.id===$("arcadeTradeOffer").value), want=tradeCards.find(c=>c.id===$("arcadeTradeWant").value);
    for(const [id,c,qty] of [["arcadeTradeOfferPreview",offer,"arcadeTradeOfferQty"],["arcadeTradeWantPreview",want,"arcadeTradeWantQty"]]){
      const target=$(id);target.replaceChildren();
      if(c){target.append(image(c.imageUrl,c.name));target.append(node("strong","",c.name));}
      else target.append(node("span","","Seleciona uma carta"));
      const input=$(qty), max=Math.max(1,Math.min(5,c?.count||1));
      input.max=String(max);if(Number(input.value)>max)input.value=String(max);
    }
    $("arcadeTradeSend").disabled=tradeBusy||tradeLoading||!tradeData?.joined||!offer||!want||offer.id===want.id||!$("arcadeTradeTarget").value;
  }
  function renderTrades(){
    $("arcadeTradeJoinBtn").textContent=tradeData?.joined?"DESATIVAR TROCAS":"ATIVAR TROCAS";
    $("arcadeTradeJoinBtn").disabled=tradeBusy||tradeLoading;
    $("arcadeTradeReload").disabled=tradeBusy||tradeLoading;
    hide("arcadeTradeForm",!tradeData?.joined);
    if(tradeData?.joined){
      const target=$("arcadeTradeTarget"), old=target.value;
      target.replaceChildren(new Option("Seleciona um jogador",""));
      // The short UID suffix disambiguates identical nicknames without exposing email.
      tradeData.people.forEach(p=>target.add(new Option(p.displayName+" · "+p.id.slice(-4),p.id)));
      if([...target.options].some(o=>o.value===old))target.value=old;
      else tradeCards=[];
      tradeChoice($("arcadeTradeOffer"),ownTradeCards(),"Escolhe uma carta tua");
      tradeChoice($("arcadeTradeWant"),tradeCards,"Escolhe uma carta do jogador");
      renderTradePreviews();
    }
    const list=$("arcadeTradeList");list.replaceChildren();
    const labels={pending:"PENDENTE",accepted:"ACEITE",declined:"RECUSADA",cancelled:"CANCELADA"};
    const trades=tradeData?.trades||[];
    const displayed=[...trades.filter(t=>t.status==="pending"),...trades.filter(t=>t.status!=="pending").slice(0,30)];
    for(const t of displayed){
      const incoming=t.to===user()?.uid;
      const row=node("article","arcade-trade-row "+t.status);
      const top=node("div","arcade-trade-row-head");
      top.append(node("strong","",(incoming?"DE: ":"PARA: ")+(incoming?t.fromName:t.toName)),node("span","arcade-trade-state",labels[t.status]||t.status));
      const give=incoming?t.wantName:t.offerName, giveQty=incoming?t.wantQty:t.offerQty, receive=incoming?t.offerName:t.wantName, receiveQty=incoming?t.offerQty:t.wantQty;
      const summary=node("div","arcade-trade-summary");summary.append(node("span","","DÁS: "+give+" ×"+giveQty),node("span","","RECEBES: "+receive+" ×"+receiveQty));
      row.append(top,summary,node("small","",fmtDate(t.createdAt)));
      if(t.status==="pending"){
        const actions=node("div","arcade-trade-row-actions");
        const add=(name,action,primary=false)=>{const b=node("button","arcade-btn"+(primary?" arcade-primary":""),name);b.type="button";b.disabled=tradeBusy||(action==="accepted"&&!tradeData.joined);b.addEventListener("click",()=>respondTrade(t,action));actions.append(b);};
        if(incoming){add("ACEITAR","accepted",true);add("RECUSAR","declined");}else add("CANCELAR","cancelled");
        row.append(actions);
      }
      list.append(row);
    }
    text("arcadeTradeEmpty",user()?"Ainda não tens propostas.":"Identifica-te para ver as trocas.");
    hide("arcadeTradeEmpty",displayed.length>0);
  }
  async function loadTrades(){
    if(!user()||tradeLoading||tradeBusy)return;
    const gen=generation, request=++tradeRequest;tradeLoading=true;tradeLoaded=true;renderTrades();tradeStatus("A sincronizar propostas…");
    try{const result=await call("arcadeTradeList");if(gen!==generation||request!==tradeRequest)return;tradeData=result;tradeStatus("");}
    catch(e){if(gen===generation&&request===tradeRequest)tradeStatus(errorMessage(e));}
    finally{if(gen===generation&&request===tradeRequest){tradeLoading=false;renderTrades();}}
  }
  async function tradeAction(name,payload,success){
    if(tradeBusy||tradeLoading)return;
    if(!user()){login();return;}
    const gen=generation;tradeBusy=true;renderTrades();tradeStatus("A processar…");
    try{
      const result=await call(name,payload);if(gen!==generation)return;
      toast(success);tradeStatus(success);
      if(name==="arcadeTradePropose"){$("arcadeTradeOffer").value="";$("arcadeTradeWant").value="";}
      if(name==="arcadeTradeLeave")tradeCards=[];
      return result;
    }catch(e){if(gen===generation){tradeStatus(errorMessage(e));toast(errorMessage(e));}}
    finally{if(gen===generation){tradeBusy=false;renderTrades();await Promise.all([loadTrades(),refresh()]);}}
  }
  async function respondTrade(t,action){
    if(action==="accepted"&&!confirm("Aceitar esta troca? As cartas serão transferidas imediatamente e não poderás desfazer a troca."))return;
    if(action==="cancelled"&&!confirm("Cancelar esta proposta?"))return;
    await tradeAction("arcadeTradeRespond",{id:t.id,action},action==="accepted"?"TROCA CONCLUÍDA!":action==="declined"?"Proposta recusada.":"Proposta cancelada.");
  }
  $("arcadeTradeJoinBtn").addEventListener("click",()=>{
    if(!user()){login();return;}
    if(tradeData?.joined){
      if(confirm("Desativar trocas? A tua coleção deixa de estar visível a outros utilizadores. Propostas pendentes continuam no histórico."))tradeAction("arcadeTradeLeave",{},"Trocas desativadas.");
    }else if(confirm("Ativar as trocas e mostrar o teu nickname e coleção às outras contas identificadas?"))tradeAction("arcadeTradeJoin",{},"Trocas ativadas.");
  });
  $("arcadeTradeReload").addEventListener("click",loadTrades);
  if("IntersectionObserver" in window){
    const observer=new IntersectionObserver(entries=>{
      if(visible&&user()&&!tradeLoaded&&entries.some(e=>e.isIntersecting))loadTrades();
    },{rootMargin:"150px"});
    observer.observe($("arcadeTradePanel"));
  }
  $("arcadeGoTrade").addEventListener("click",()=>{$("arcadeTradePanel").scrollIntoView({behavior:"smooth",block:"start"});loadTrades();});
  $("arcadeTradeTarget").addEventListener("change",async()=>{
    const target=$("arcadeTradeTarget").value, gen=generation, request=++tradeTargetRequest;tradeCards=[];
    tradeChoice($("arcadeTradeWant"),[],"A carregar coleção…");renderTradePreviews();
    if(!target){tradeChoice($("arcadeTradeWant"),[],"Escolhe um jogador");return;}
    try {const result=await call("arcadeTradeInventory",{target});if(gen!==generation||request!==tradeTargetRequest)return;tradeCards=result;tradeChoice($("arcadeTradeWant"),result,"Escolhe uma carta do jogador");renderTradePreviews();}
    catch(e){if(gen===generation&&request===tradeTargetRequest)tradeStatus(errorMessage(e));}
  });
  ["arcadeTradeOffer","arcadeTradeWant","arcadeTradeOfferQty","arcadeTradeWantQty"].forEach(id=>$(id).addEventListener("change",renderTradePreviews));
  $("arcadeTradeForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!tradeData?.joined||tradeBusy)return;
    const payload={to:$("arcadeTradeTarget").value,offerId:$("arcadeTradeOffer").value,wantId:$("arcadeTradeWant").value,offerQty:Number($("arcadeTradeOfferQty").value),wantQty:Number($("arcadeTradeWantQty").value)};
    if(payload.offerId===payload.wantId){tradeStatus("Escolhe duas cartas diferentes.");return;}
    await tradeAction("arcadeTradePropose",payload,"Proposta enviada.");
  });
  function paint(){paintTimer();renderStats();renderFilters();renderCards();renderSacrifices();renderTrades();}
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
      data.nextAvailableAt=result.nextAvailableAt;data.totalOpened=result.totalOpened;data.lastRewardId=result.card.id;data.lastOpenedAt=result.lastOpenedAt;data.roll=null;sacrificeSelection={};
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
  setInterval(()=>{if(visible){paintTimer();paintRollSummary();}},1000);
  setInterval(()=>{if(visible&&!document.hidden){refresh();if(tradeLoaded)loadTrades();}},300000);
  document.addEventListener("visibilitychange",()=>{if(visible&&!document.hidden)refresh();});
  window.addEventListener("focus",()=>{if(visible){refresh();if(tradeLoaded)loadTrades();}});
  function setVisible(value){visible=value;if(!visible){if(dialog.open)dialog.close();return;}paint();refresh();if(tradeLoaded)loadTrades();}
  function authChanged(){
    storePromise?.then(store=>store.resetClock()).catch(()=>{});
    generation++;adminRequest++;tradeRequest++;tradeTargetRequest++;sacrificeSelection={};tradeData=null;tradeCards=[];tradeBusy=false;tradeLoading=false;tradeLoaded=false;tradeStatus("");data=null;err="";fetching=false;busy=false;adminBusy=false;adminLoading=false;adminCards=[];adminStatus.textContent="";serverAnchor=0;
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
