/* Feather System: catalogue, edition management and on-demand PDF reader.
 * No cloud storage, Functions or paid Firebase services are required. */
const COLLECTION = "featherSystems";
const $ = id => document.getElementById(id);
const show = (el, visible=true) => el.classList.toggle("hidden", !visible);
function node(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
}
function button(txt, cls, click) {
  const b = node("button", cls, txt);
  b.type = "button";
  b.addEventListener("click", click);
  return b;
}
function dateLabel(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return "Sem data";
  return value.split("-").reverse().join("/");
}
export function secureUrl(raw, required = false) {
  const value = String(raw || "").trim();
  if (!value && !required) return "";
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || !u.hostname || u.username || u.password || u.href.length > 1800) throw Error();
    return u.href;
  } catch { throw Error("Usa um link HTTPS válido (sem credenciais)."); }
}
const cleanText = (raw, max, required = false) => {
  const value = String(raw || "").trim();
  if (value.length > max || (required && !value)) throw Error("Preenche os campos obrigatórios e respeita os limites de texto.");
  return value;
};
export function normalizeSystem(input) {
  if (!["feather", "external"].includes(input.origin)) throw Error("Origem inválida.");
  if (!Array.isArray(input.versions) || !input.versions.length || input.versions.length > 30) throw Error("Adiciona entre 1 e 30 versões.");
  const seen = new Set(), labels = new Set();
  const versions = input.versions.map(v => {
    const id = cleanText(v.id, 100, true);
    if (!/^[\w-]+$/.test(id) || seen.has(id)) throw Error("Identificador de versão inválido.");
    seen.add(id);
    const label = cleanText(v.label, 50, true);
    if (labels.has(label.toLowerCase())) throw Error("Cada versão deve ter um nome diferente.");
    labels.add(label.toLowerCase());
    const date = cleanText(v.date, 10, true);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) throw Error("Indica uma data válida em cada versão.");
    return {id, label, date, pdfUrl: secureUrl(v.pdfUrl, true), changelog: cleanText(v.changelog, 4000)};
  });
  if (!seen.has(input.currentVersionId)) throw Error("Seleciona a versão atual.");
  return {name:cleanText(input.name,100,true), origin:input.origin, creator:cleanText(input.creator,100,true),
    coverUrl:secureUrl(input.coverUrl), description:cleanText(input.description,2000), public:input.public===true,
    currentVersionId:input.currentVersionId, versions};
}
export function sortedSystems(items) {
  return [...items].sort((a,b) => Number(b.origin === "feather") - Number(a.origin === "feather")
    || String(a.name).localeCompare(String(b.name), "pt", {numeric:true}));
}
export function sortedVersions(system) {
  return [...(Array.isArray(system?.versions) ? system.versions : [])].sort((a,b) =>
    Number(b.id===system.currentVersionId)-Number(a.id===system.currentVersionId)
    || String(b.date).localeCompare(String(a.date)) || String(b.label).localeCompare(String(a.label),"pt",{numeric:true}));
}
const normalizedSearch = v => String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const todayLocal = () => {
  const d = new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
};
const newVersionId = () => globalThis.crypto.randomUUID();

export function createSystems({db,sdk,isAdmin,user,configured,toast,onChange}) {
  const {collection,doc,addDoc,updateDoc,writeBatch,onSnapshot,query,where,serverTimestamp} = sdk;
  const catalog=collection(db,COLLECTION);
  let entries=[], roleKey=null, unsubscribe=null, roleEpoch=0, status="A carregar biblioteca…";
  let selectedId=null, currentReader=null, visible=false, adminEditId=null, saving=false;
  let loadTask=null, pdf=null, rendering=null, generation=0, renderSequence=0, findSequence=0, pageNo=1, zoom=1, downloading=false;
  let libraryPromise=null, resizeTimer=null;
  const form=$("fsAdminForm");
  const field = name => form.elements.namedItem(name);
  const versionsEditor = $("fsVersionEditor");
  const findSystem = id => entries.find(s=>s.id===id);
  const publicItems = () => entries.filter(s=>s.public===true);
  function syncRole() {
    const admin=isAdmin()===true, key=(user()?.uid||"guest") + ":" + admin;
    if (key===roleKey) return;
    roleKey=key;
    unsubscribe?.();
    unsubscribe=null;
    const turn=++roleEpoch;
    entries=[];
    backLibrary();
    if (!admin) cancelEdit();
    else if (!form.classList.contains("hidden")) cancelEdit();
    status=configured()?"A carregar biblioteca…":"Configura o Firebase para publicar sistemas.";
    renderLibrary(); renderAdmin(); onChange?.();
    if (!configured()) return;
    unsubscribe=onSnapshot(admin?catalog:query(catalog,where("public","==",true)),snapshot=>{
      if(turn!==roleEpoch)return;
      entries=snapshot.docs.map(d=>({...d.data(),id:d.id}));
      status="";
      if(selectedId && !publicItems().some(s=>s.id===selectedId)) backLibrary();
      if(selectedId && currentReader) {
        const updated=findSystem(selectedId)?.versions?.find(v=>v.id===currentReader.versionId);
        if(!updated || updated.pdfUrl!==currentReader.url)closeReader();
      }
      renderLibrary();
      if (selectedId&&!currentReader)renderDetail();
      renderAdmin(); onChange?.();
    },error=>{
      if(turn!==roleEpoch)return;
      console.error("[FEATHER SYSTEM]",error);
      status="Não foi possível carregar os sistemas. Verifica as regras do Firestore.";
      renderLibrary(); renderAdmin();
    });
  }
  function cover(system) {
    const holder=node("div","fs-cover");
    const fallback=node("span","fs-cover-placeholder","PDF");
    holder.append(fallback);
    try {
      const url=secureUrl(system.coverUrl);
      if(url){const img=node("img");img.alt="";img.loading="lazy";img.referrerPolicy="no-referrer";
        img.addEventListener("error",()=>img.remove(),{once:true});img.src=url;holder.append(img);}
    }catch{}
    return holder;
  }
  function renderLibrary() {
    const needle=normalizedSearch($("fsSearch").value);
    const all=sortedSystems(publicItems()).filter(s=>normalizedSearch([s.name,s.creator,s.description].join(" ")).includes(needle));
    $("fsCatalogStatus").textContent=status;
    show($("fsCatalogStatus"),!!status);
    for(const [origin,id,countId] of [["feather","fsOfficial","fsOfficialCount"],["external","fsExternal","fsExternalCount"]]){
      const root=$(id), items=all.filter(s=>s.origin===origin);
      $(countId).textContent=items.length===1?"1 sistema":items.length+" sistemas";
      root.replaceChildren();
      if(!items.length){root.append(node("p","fs-empty",status?"—":needle?"Nenhum resultado.":origin==="feather"?"Ainda não há manuais oficiais publicados.":"Ainda não há sistemas externos publicados."));continue;}
      for(const sys of items){
        const card=button("","fs-card",()=>openDetail(sys.id));
        const info=node("div","fs-card-info"), v=sortedVersions(sys)[0];
        info.append(node("h3","",sys.name),node("p","fs-creator",sys.creator),
          node("span","fs-card-version",v?"Versão "+v.label:"Sem versões"));
        const image=cover(sys);card.append(image,info,node("span","fs-card-open","VER SISTEMA →"));
        root.append(card);
      }
    }
  }
  function setVisible(value){
    visible=value;syncRole();
    if(!value){if(currentReader)closeReader();return;}
    if(selectedId)renderDetail();else renderLibrary();
  }
  function openDetail(id) {
    const s=findSystem(id);if(!s?.public)return;
    selectedId=id;renderDetail();window.scrollTo({top:0,behavior:"smooth"});
  }
  function renderDetail(){
    const s=findSystem(selectedId);
    if(!s?.public){backLibrary();return;}
    show($("fsLibrary"),false);show($("fsReader"),false);show($("fsDetail"));
    const info=$("fsDetailInfo"), copy=node("div","fs-detail-copy");
    copy.append(node("span","eyebrow",s.origin==="feather"?"SISTEMA OFICIAL FEATHER":"SISTEMA EXTERNO"),
      node("h2","",s.name),node("p","fs-creator",s.creator));
    if(s.description)copy.append(node("p","fs-description",s.description));
    info.replaceChildren(cover(s),copy);
    const list=$("fsVersions");list.replaceChildren();
    for(const v of sortedVersions(s)){
      const row=node("article","fs-version-row"), text=node("div","fs-version-text"), title=node("div","fs-version-title");
      title.append(node("strong","","Versão "+v.label));
      if(v.id===s.currentVersionId)title.append(node("span","fs-current","ATUAL"));
      text.append(title,node("small","",dateLabel(v.date)));
      if(v.changelog)text.append(node("p","fs-changelog",v.changelog));
      const saved=getBookmark(s.id,v.id);
      const b=button(saved>1?"CONTINUAR · PÁG. "+saved:"LER PDF","btn",()=>openReader(s,v));
      row.append(text,b);list.append(row);
    }
    if(!list.children.length)list.append(node("p","fs-empty","Ainda não há versões."));
  }
  function backLibrary(){
    if(currentReader)disposeReader();
    selectedId=null;show($("fsDetail"),false);show($("fsReader"),false);show($("fsLibrary"));renderLibrary();
  }
  function keyFor(id,versionId){return "featherSystemPage:"+JSON.stringify([user()?.uid||"guest",id,versionId]);}
  function getBookmark(id,versionId){
    try{return Math.max(1,parseInt(localStorage.getItem(keyFor(id,versionId)),10)||1);}catch{return 1;}
  }
  function saveBookmark(){
    if(!currentReader)return;
    try{localStorage.setItem(currentReader.bookmarkKey,String(pageNo));}catch{}
  }
  function getPdfLibrary(){
    if(!libraryPromise)libraryPromise=import("./pdfjs/pdf.min.mjs").then(lib=>{
      lib.GlobalWorkerOptions.workerSrc=new URL("./pdfjs/pdf.worker.min.mjs",import.meta.url).href;return lib;
    }).catch(e=>{libraryPromise=null;throw e;});
    return libraryPromise;
  }
  async function openReader(s,v){
    let url;try{url=secureUrl(v.pdfUrl,true);}catch(e){toast(e.message);return;}
    disposeReader();
    const turn=++generation;
    currentReader={systemId:s.id,versionId:v.id,url,bookmarkKey:keyFor(s.id,v.id),name:s.name,label:v.label};
    pageNo=getBookmark(s.id,v.id);zoom=1;
    selectedId=s.id;show($("fsLibrary"),false);show($("fsDetail"),false);show($("fsReader"));
    $("fsReaderTitle").textContent=s.name;$("fsReaderVersion").textContent="Versão "+v.label;
    $("fsOpenPdf").href=url; $("fsPdfSearch").value="";
    $("fsPdfStatus").textContent="A abrir documento…";show($("fsPdfStatus"));
    show($("fsPdfControls"),false);show($("fsPdfStage"),false);show($("fsPdfFallback"),false);show($("fsSearchResults"),false);
    window.scrollTo({top:0,behavior:"smooth"});
    try {
      const lib=await getPdfLibrary();
      if(turn!==generation)return;
      loadTask=lib.getDocument({url, isEvalSupported:false,useSystemFonts:true,
        standardFontDataUrl:new URL("./pdfjs/standard_fonts/",import.meta.url).href,
        wasmUrl:new URL("./pdfjs/wasm/",import.meta.url).href,
        iccUrl:new URL("./pdfjs/iccs/",import.meta.url).href});
      const loaded=await loadTask.promise;
      if(turn!==generation)return;
      pdf=loaded;pageNo=Math.min(pdf.numPages,Math.max(1,pageNo));
      show($("fsPdfControls"));show($("fsPdfStage"));await renderPage();
    }catch(error){
      if(turn!==generation)return;
      console.warn("[FEATHER SYSTEM] PDF",error);
      $("fsPdfStatus").textContent="Leitura integrada indisponível.";
      show($("fsPdfStatus"));show($("fsPdfFallback"));show($("fsPdfControls"),false);show($("fsPdfStage"),false);
    }
  }
  function disposeReader(){
    generation++;renderSequence++;findSequence++;
    clearTimeout(resizeTimer);
    rendering?.cancel();rendering=null;
    if(loadTask){try{Promise.resolve(loadTask.destroy()).catch(()=>{});}catch{}}
    loadTask=null;pdf=null;currentReader=null;
    const canvas=$("fsCanvas");canvas.width=1;canvas.height=1;
    $("fsReader").classList.remove("fs-reader-maximized");
    document.body.classList.remove("fs-pdf-maximized");
    if(document.fullscreenElement===$("fsReader")&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});
  }
  function closeReader(){
    disposeReader();show($("fsReader"),false);
    if(selectedId&&findSystem(selectedId)?.public)renderDetail();else backLibrary();
  }
  async function renderPage(){
    if(!pdf||!currentReader)return;
    const source=pdf, turn=generation, sequence=++renderSequence, target=pageNo;
    const cancel=rendering;
    rendering=null;
    if(cancel){cancel.cancel();try{await cancel.promise;}catch{}}
    if(sequence!==renderSequence||turn!==generation)return;
    $("fsPage").value=String(target);$("fsPage").max=String(source.numPages);$("fsPageTotal").textContent="/ "+source.numPages;
    $("fsPrev").disabled=target<=1;$("fsNext").disabled=target>=source.numPages;
    $("fsZoomFit").textContent=zoom===1?"AJUSTAR":Math.round(zoom*100)+"%";
    $("fsZoomOut").disabled=zoom<=0.65;$("fsZoomIn").disabled=zoom>=3;
    try{
      const page=await source.getPage(target);
      if(sequence!==renderSequence||turn!==generation)return;
      const stage=$("fsPdfStage"), canvas=$("fsCanvas"), base=page.getViewport({scale:1});
      const available=Math.max(100,stage.clientWidth-24);
      const viewport=page.getViewport({scale:Math.min(available/base.width,1.8)*zoom});
      const dpr=Math.min(window.devicePixelRatio||1,2,4096/Math.max(viewport.width,viewport.height),
        Math.sqrt(10000000/(viewport.width*viewport.height)));
      // Each task uses a fresh off-screen canvas, so fast page/zoom changes never
      // try to render concurrently into the visible one.
      const working=document.createElement("canvas");
      working.width=Math.max(1,Math.floor(viewport.width*dpr));working.height=Math.max(1,Math.floor(viewport.height*dpr));
      const task=page.render({canvasContext:working.getContext("2d"),viewport,transform:[dpr,0,0,dpr,0,0]});
      rendering=task;await task.promise;
      if(sequence!==renderSequence||turn!==generation)return;
      canvas.width=working.width;canvas.height=working.height;
      canvas.style.width=viewport.width+"px";canvas.style.height=viewport.height+"px";
      canvas.getContext("2d").drawImage(working,0,0);
      rendering=null;saveBookmark();
      show($("fsPdfStatus"),false);show($("fsPdfFallback"),false);
    }catch(error){
      if(sequence!==renderSequence||turn!==generation||error?.name==="RenderingCancelledException")return;
      $("fsPdfStatus").textContent="Não foi possível desenhar esta página. Tenta outra página ou abre o PDF original.";
      show($("fsPdfStatus"));
    }
  }
  function gotoPage(value){
    if(!pdf)return;
    const n=Number(value);
    pageNo=Number.isFinite(n)?Math.min(pdf.numPages,Math.max(1,Math.trunc(n))):pageNo;
    $("fsPdfStage").scrollTop=0;renderPage();
  }
  async function searchPdf(event){
    event.preventDefault();if(!pdf)return;
    const term=normalizedSearch($("fsPdfSearch").value.trim());if(!term)return;
    const root=$("fsSearchResults"), source=pdf, turn=generation, sequence=++findSequence;
    const current=()=>turn===generation&&sequence===findSequence;
    show(root);const progress=node("p","fs-status","A pesquisar…");
    root.replaceChildren(progress);let hits=0, textPages=0;
    try{
      for(let i=1;i<=source.numPages;i++){
        if(!current())return;
        const page=await source.getPage(i), content=await page.getTextContent();
        if(!current())return;
        const raw=content.items.map(item=>item.str||"").join(" "), text=normalizedSearch(raw);
        if(text.trim())textPages++;
        const index=text.indexOf(term);
        if(index!==-1){
          hits++;
          const match=button("Página "+i+" · "+raw.slice(Math.max(0,index-35),index+term.length+55),"fs-search-hit",()=>gotoPage(i));
          root.append(match);
        }
        progress.textContent="A pesquisar "+i+"/"+source.numPages+" páginas…";
        if(i%8===0)await new Promise(r=>setTimeout(r,0));
      }
      if(current())progress.textContent=hits?hits+" página(s) encontrada(s).":textPages?"Nenhum resultado encontrado.":"Este PDF não contém texto pesquisável (pode ser digitalizado).";
    }catch{if(current())progress.textContent="Não foi possível terminar a pesquisa.";}
  }
  async function downloadPdf(){
    const current=currentReader;if(!current||downloading)return;
    downloading=true;$("fsDownload").disabled=true;
    try {
      const response=await fetch(current.url,{credentials:"omit"});
      if(!response.ok)throw Error();
      const blob=await response.blob();
      // Only offer bytes that look like a PDF, not an HTML preview or login form.
      const header=await blob.slice(0,1024).text();
      if(!header.includes("%PDF-"))throw Error();
      const href=URL.createObjectURL(new Blob([blob],{type:"application/pdf"})), a=node("a");
      a.href=href;a.download=(current.name+"-"+current.label).replace(/[^\p{L}\p{N}_.-]+/gu,"-")+".pdf";
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
    }catch{toast("O servidor não permite descarregar pelo site. Usa ABRIR PDF e descarrega no leitor original.");}
    finally{downloading=false;$("fsDownload").disabled=false;}
  }
  async function fullscreen(){
    const el=$("fsReader");
    if(document.fullscreenElement===el){await document.exitFullscreen().catch(()=>{});return;}
    if(el.classList.contains("fs-reader-maximized")){el.classList.remove("fs-reader-maximized");document.body.classList.remove("fs-pdf-maximized");renderPage();return;}
    if(el.requestFullscreen){try{await el.requestFullscreen();return;}catch{}}
    el.classList.add("fs-reader-maximized");document.body.classList.add("fs-pdf-maximized");renderPage();
  }
  function renderAdmin(){
    if(!isAdmin())return;
    $("fsAdminStatus").textContent=status;
    const list=$("fsAdminList");list.replaceChildren();
    for(const sys of sortedSystems(entries)){
      const row=node("div","fs-admin-row"), info=node("div","fs-admin-row-info");
      info.append(node("strong","",sys.name),node("small","",[sys.origin==="feather"?"Feather Studios":"Externo",sys.public?"Publicado":"Oculto",sortedVersions(sys).length+" versão(ões)"].join(" · ")));
      const actions=node("div","fs-actions");
      actions.append(button("EDITAR","btn ghost",()=>editSystem(sys)),button(sys.public?"OCULTAR":"PUBLICAR","btn ghost",()=>togglePublic(sys)),button("ELIMINAR","btn ghost fs-danger",()=>deleteSystem(sys)));
      row.append(info,actions);list.append(row);
    }
    if(!entries.length)list.append(node("p","fs-empty",status||"Nenhum sistema. Cria o primeiro."));
  }
  function versionRow(v={},current=false){
    const row=node("fieldset","fs-version-edit");
    row.dataset.id=v.id||newVersionId();
    const legend=node("legend","","Versão do manual"), label=(caption,name,type,value,required,max)=>{
      const wrapper=node("label"), title=node("span","",caption), input=node(type==="textarea"?"textarea":"input");
      if(type!=="textarea")input.type=type;
      else input.rows=3;
      input.dataset.field=name;input.value=value||"";input.required=required;
      if(max)input.maxLength=max;
      wrapper.append(title,input);return wrapper;
    };
    const grid=node("div","fs-fields");
    const pdfField=label("LINK DIRETO DO PDF","pdfUrl","url",v.pdfUrl,true,1800);pdfField.classList.add("fs-span");
    const change=label("CHANGELOG / ALTERAÇÕES","changelog","textarea",v.changelog,false,4000);change.classList.add("fs-span");
    grid.append(label("VERSÃO","label","text",v.label,true,50),label("DATA","date","date",v.date||todayLocal(),true),pdfField,change);
    const foot=node("div","fs-actions"), currentLabel=node("label","check-field"), radio=node("input");
    radio.type="radio";radio.name="fsCurrentVersion";radio.value=row.dataset.id;radio.checked=current;
    currentLabel.append(radio,node("span","","VERSÃO ATUAL"));
    foot.append(currentLabel,button("REMOVER VERSÃO","btn ghost fs-danger",()=>{
      if(versionsEditor.children.length<=1){$("fsFormStatus").textContent="É necessária pelo menos uma versão.";return;}
      if(v.id&&!confirm("Remover esta versão do histórico ao guardar?"))return;
      const wasCurrent=radio.checked;row.remove();if(wasCurrent)versionsEditor.querySelector("input[type=radio]").checked=true;
    }));
    row.append(legend,grid,foot);return row;
  }
  function editSystem(sys=null){
    if(!isAdmin()||saving)return;
    adminEditId=sys?.id||null;form.reset();
    $("fsFormTitle").textContent=sys?"Editar "+sys.name:"Novo sistema";
    for(const name of ["name","origin","creator","coverUrl","description"]){
      field(name).value=sys?.[name]??(name==="origin"?"feather":name==="creator"?"Feather Studios":"");
    }
    field("public").checked=sys?sys.public===true:false;
    versionsEditor.replaceChildren();
    const versions=sortedVersions(sys);
    for(const v of versions)versionsEditor.append(versionRow(v,v.id===sys.currentVersionId));
    if(!versions.length)versionsEditor.append(versionRow({},true));
    $("fsFormStatus").textContent="";show(form);show($("fsAdminList"),false);show($("fsNew"),false);
    form.scrollIntoView({block:"start",behavior:"smooth"});
  }
  function cancelEdit(){
    adminEditId=null;show(form,false);show($("fsAdminList"));show($("fsNew"));versionsEditor.replaceChildren();
    $("fsFormStatus").textContent="";
  }
  function openAdmin(){syncRole();renderAdmin();}
  async function saveSystem(event){
    event.preventDefault();if(!isAdmin()||saving)return;
    const message=$("fsFormStatus");
    try{
      const values=Object.fromEntries(["name","origin","creator","coverUrl","description"].map(n=>[n,field(n).value]));
      values.public=field("public").checked;
      values.currentVersionId=versionsEditor.querySelector("input[type=radio]:checked")?.value;
      values.versions=[...versionsEditor.children].map(row=>({id:row.dataset.id,...Object.fromEntries([...row.querySelectorAll("[data-field]")].map(f=>[f.dataset.field,f.value]))}));
      const payload={...normalizeSystem(values),updatedAt:serverTimestamp()};
      saving=true;$("fsSave").disabled=true;$("fsCancel").disabled=true;$("fsCancelBottom").disabled=true;
      message.textContent="A guardar…";
      if(adminEditId)await updateDoc(doc(catalog,adminEditId),payload);else await addDoc(catalog,payload);
      cancelEdit();toast("FEATHER SYSTEM // Sistema guardado.");
    }catch(error){message.textContent=error.message||"Não foi possível guardar.";console.error(error);}
    finally{saving=false;$("fsSave").disabled=false;$("fsCancel").disabled=false;$("fsCancelBottom").disabled=false;}
  }
  async function togglePublic(sys){
    if(!isAdmin()||saving)return;
    try{await updateDoc(doc(catalog,sys.id),{public:!sys.public,updatedAt:serverTimestamp()});toast(sys.public?"Sistema ocultado.":"Sistema publicado.");}
    catch(e){$("fsAdminStatus").textContent="Não foi possível alterar a visibilidade.";}
  }
  async function deleteSystem(sys){
    if(!isAdmin()||saving||!confirm("Eliminar "+sys.name+" e todo o histórico de versões? Esta ação não elimina os PDFs originais."))return;
    try{const batch=writeBatch(db);batch.delete(doc(catalog,sys.id));await batch.commit();toast("Sistema eliminado.");}
    catch(e){$("fsAdminStatus").textContent="Não foi possível eliminar o sistema.";}
  }
  $("fsSearch").addEventListener("input",renderLibrary);
  $("fsBack").addEventListener("click",backLibrary);$("fsCloseReader").addEventListener("click",closeReader);
  $("fsPrev").addEventListener("click",()=>gotoPage(pageNo-1));$("fsNext").addEventListener("click",()=>gotoPage(pageNo+1));
  $("fsPage").addEventListener("change",()=>gotoPage($("fsPage").value));
  $("fsPage").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();gotoPage($("fsPage").value);}});
  $("fsZoomOut").addEventListener("click",()=>{zoom=Math.max(.65,zoom-.25);renderPage();});
  $("fsZoomIn").addEventListener("click",()=>{zoom=Math.min(3,zoom+.25);renderPage();});
  $("fsZoomFit").addEventListener("click",()=>{zoom=1;renderPage();});
  $("fsFullscreen").addEventListener("click",fullscreen);
  $("fsPdfSearchForm").addEventListener("submit",searchPdf);
  $("fsDownload").addEventListener("click",downloadPdf);
  $("fsNew").addEventListener("click",()=>editSystem());
  $("fsCancel").addEventListener("click",cancelEdit);$("fsCancelBottom").addEventListener("click",cancelEdit);
  $("fsAddVersion").addEventListener("click",()=>{
    if(versionsEditor.children.length>=30){$("fsFormStatus").textContent="Limite de 30 versões.";return;}
    const v=versionRow({},false);versionsEditor.append(v);v.querySelector("input[type=radio]").checked=true;
    v.scrollIntoView({block:"nearest",behavior:"smooth"});
  });
  field("origin").addEventListener("change",()=>{
    if(field("origin").value==="feather")field("creator").value="Feather Studios";
    else if(field("creator").value==="Feather Studios")field("creator").value="";
  });
  form.addEventListener("submit",saveSystem);
  const resize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(visible&&pdf)renderPage();},180);};
  window.addEventListener("resize",resize);document.addEventListener("fullscreenchange",resize);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("fsReader").classList.contains("fs-reader-maximized"))fullscreen();});
  return {syncRole,setVisible,openAdmin,count:()=>entries.length,versionCount:()=>entries.reduce((n,s)=>n+sortedVersions(s).length,0)};
}
