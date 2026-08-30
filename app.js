const defaultLabs = [
  {id:"cbc", name:"CBC + Blood Group"},
  {id:"esr", name:"ESR"},
  {id:"crp", name:"CRP (+/-)"},
  {id:"alt", name:"ALT"},
  {id:"ast", name:"AST"},
  {id:"toxoplasma", name:"Toxo"},
  {id:"rf", name:"RF"},
  {id:"urinalysis", name:"Urinalysis"},
  {id:"glucose", name:"سكر"},
  {id:"urine", name:"بولة"},
  {id:"creatinine", name:"كرياتينين"},
  {id:"uricAcid", name:"حمض البول"},
  {id:"cholesterol", name:"كولسترول"},
  {id:"triglycerides", name:"شحوم ثلاثية"},
  {id:"ckmb", name:"CK_MB"},
  {id:"electrolytes", name:"شوارد", electrolytes:true},
  {id:"bilirubin", name:"بيلروبين (كلي + مباشر)"},
  {id:"calcium", name:"كالسيوم"},
  {id:"hba1c", name:"HBA1C"},
  {id:"ptt", name:"PTT"},
  {id:"albumin", name:"ألبومين"},
  {id:"widalWright", name:"فيدال ورايت"},
  {id:"hcv", name:"HCV"},
  {id:"hbsag", name:"HBsAg"},
  {id:"bhcg", name:"B_hCG (+/-)"}
];

const key = "daily-labs-state-v3";
let state = JSON.parse(localStorage.getItem(key) || "{}");
state.customLabs ||= [];
state.deletedLabs ||= [];
state.labNames ||= {};
state.ions ||= {Na:true,K:true,Ca:true};

const dateInput = document.getElementById("date");
const labsEl = document.getElementById("labs");
const preview = document.getElementById("preview");

function todayISO(){
  const d = new Date();
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
}

if (state.date !== todayISO()) state.date = todayISO();
dateInput.value = state.date;

function save(){
  state.date = dateInput.value;
  localStorage.setItem(key, JSON.stringify(state));
}
function allLabs(){ return [...defaultLabs, ...state.customLabs].filter(l => !state.deletedLabs.includes(l.id)).map(l => ({...l, name: state.labNames[l.id] || l.name})); }
function status(id){ return state[id] || "available"; }
function escapeHTML(s){
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
}
function isCustom(lab){ return state.customLabs.some(x=>x.id===lab.id); }
function isIonOn(i){ return state.ions?.[i] !== false; }

function render(){
  labsEl.innerHTML = "";
  allLabs().forEach(lab => {
    const custom = isCustom(lab);
    const ionNames = Object.keys(state.ions || {});
    const row = document.createElement("div");
    row.className = "lab";
    row.innerHTML = `
      <div style="flex:1;min-width:0">
        <div class="lab-name">${escapeHTML(lab.name)} <span class="custom-badge">${custom ? 'مضاف' : 'أساسي'}</span></div>
        ${lab.electrolytes ? `<div class="electrolytes">
          <div class="electrolytes-title">اختر الشوارد المتوفرة:</div>
          <div class="ions">${ionNames.map(i => `<span class="ion-wrap"><button class="ion ${isIonOn(i)?"active":""}" data-ion="${escapeHTML(i)}">${escapeHTML(i)}</button><button class="delete-ion" data-delete-ion="${escapeHTML(i)}" title="حذف الشاردة">×</button></span>`).join("")}
          <button class="add-ion" id="addIonBtn">＋ شاردة جديدة</button></div>
        </div>` : ""}
      </div>
      <div class="controls">
        <button class="state available ${status(lab.id)==="available"?"active":""}" data-id="${lab.id}" data-value="available">متوفر</button>
        <button class="state unavailable ${status(lab.id)==="unavailable"?"active":""}" data-id="${lab.id}" data-value="unavailable">غير متوفر</button>
        <button class="edit-lab" data-edit="${lab.id}">تعديل</button><button class="delete-lab" data-delete="${lab.id}">حذف</button>
      </div>`;
    labsEl.appendChild(row);
  });

  labsEl.querySelectorAll(".state").forEach(btn=>btn.onclick=()=>{ state[btn.dataset.id]=btn.dataset.value; save(); render(); updatePreview(); });
  labsEl.querySelectorAll(".ion").forEach(btn=>btn.onclick=()=>{ state.ions[btn.dataset.ion]=!state.ions[btn.dataset.ion]; save(); render(); updatePreview(); });
  labsEl.querySelectorAll(".edit-lab").forEach(btn=>btn.onclick=()=>editLab(btn.dataset.edit));
  labsEl.querySelectorAll(".delete-lab").forEach(btn=>btn.onclick=()=>deleteLab(btn.dataset.delete));
  labsEl.querySelectorAll(".delete-ion").forEach(btn=>btn.onclick=()=>deleteIon(btn.dataset.deleteIon));
  const addIonBtn = labsEl.querySelector("#addIonBtn");
  if(addIonBtn) addIonBtn.onclick=addIon;
}

function editLab(id){
  const lab = allLabs().find(x=>x.id===id);
  if(!lab) return;
  const name = prompt("عدّل اسم التحليل:", lab.name);
  if(name===null || !name.trim()) return;
  const clean=name.trim();
  if(allLabs().some(x=>x.id!==id && x.name.toLowerCase()===clean.toLowerCase())) return alert("هذا الاسم موجود مسبقاً.");
  state.labNames[id]=clean;
  save(); render(); updatePreview();
}

function addLab(){
  const name=prompt("اكتب اسم التحليل الجديد:");
  if(!name || !name.trim()) return;
  const clean=name.trim();
  if(allLabs().some(l=>l.name.toLowerCase()===clean.toLowerCase())) return alert("هذا التحليل موجود مسبقاً.");
  const id="custom_"+Date.now();
  state.customLabs.push({id,name:clean});
  state[id]="available";
  save(); render(); updatePreview();
}

function deleteLab(id){
  const lab=allLabs().find(x=>x.id===id);
  if(!lab) return;
  if(confirm(`حذف تحليل "${lab.name}"؟`)){
    if(!state.deletedLabs.includes(id)) state.deletedLabs.push(id);
    state.customLabs=state.customLabs.filter(x=>x.id!==id);
    delete state[id];
    save(); render(); updatePreview();
  }
}

function addIon(){
  const name=prompt("اكتب اسم الشاردة الجديدة (مثال: Mg):");
  if(!name || !name.trim()) return;
  const clean=name.trim();
  if(Object.keys(state.ions).some(x=>x.toLowerCase()===clean.toLowerCase())) return alert("هذه الشاردة موجودة مسبقاً.");
  state.ions[clean]=true;
  save(); render(); updatePreview();
}

function deleteIon(name){
  if(!(name in state.ions)) return;
  if(confirm(`حذف الشاردة "${name}"؟`)){ delete state.ions[name]; save(); render(); updatePreview(); }
}

function dateArabic(){
  const d=new Date(dateInput.value+"T12:00:00");
  const days=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  return `${days[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
}
function mark(id,label){ return `${label} ${status(id)==="available"?"🟢✔️":"🔴❌"}`; }
function buildMessage(){
  const lines=[`التحاليل اليومية ليوم ${dateArabic()}:`,""];
  allLabs().forEach(lab=>{
    if(lab.electrolytes){
      const ions=Object.keys(state.ions).filter(isIonOn);
      lines.push(`شوارد (${ions.length?ions.join(" . "):"لا يوجد"}) ${status(lab.id)==="available"?"🟢✔️":"🔴❌"}`);
    } else lines.push(mark(lab.id,lab.name));
  });
  return lines.join("\n");
}
function updatePreview(){ preview.textContent=buildMessage(); }

dateInput.onchange=()=>{save();updatePreview()};
document.getElementById("addLabBtn").onclick=addLab;
document.getElementById("copyBtn").onclick=async()=>{ await navigator.clipboard.writeText(buildMessage()); const b=document.getElementById("copyBtn"),old=b.textContent;b.textContent="تم النسخ ✓";setTimeout(()=>b.textContent=old,1200); };
document.getElementById("whatsappBtn").onclick=()=>window.open("https://wa.me/?text="+encodeURIComponent(buildMessage()),"_blank");
document.getElementById("resetBtn").onclick=()=>{ if(confirm("إعادة ضبط حالات اليوم؟")){ const config={customLabs:state.customLabs,deletedLabs:state.deletedLabs,labNames:state.labNames,ions:state.ions}; state={date:dateInput.value,...config}; allLabs().forEach(l=>state[l.id]="available"); Object.keys(state.ions).forEach(i=>state.ions[i]=true); save();render();updatePreview(); }};

let lastToday=todayISO();
setInterval(()=>{ const t=todayISO(); if(t!==lastToday){ lastToday=t; dateInput.value=t; state.date=t; allLabs().forEach(l=>state[l.id]="available"); Object.keys(state.ions).forEach(i=>state.ions[i]=true); save();render();updatePreview(); } },30000);

let deferredPrompt;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;document.getElementById("installBtn").classList.remove("hidden");});
document.getElementById("installBtn").onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;document.getElementById("installBtn").classList.add("hidden");};
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js"));
render();updatePreview();
