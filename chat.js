// دستیار هوشمند (بعد از data.js و app.js بارگذاری شود)
(()=>{
 const KEY="masirino-chat",$=id=>document.getElementById(id);
 const panel=$("mc-panel"),log=$("mc-log"),input=$("mc-input"),send=$("mc-send"),launch=$("mc-launch");
 const load=()=>{const v=read(KEY,[]);return Array.isArray(v)?v.filter(m=>m&&typeof m.content==="string"&&(m.role==="user"||m.role==="assistant")):[]};
 let history=load(),busy=false,error="",controller=null,storageFailed=false;
 function store(){
  history=history.slice(-100);
  try{localStorage.setItem(KEY,JSON.stringify(history));storageFailed=false}catch{storageFailed=true}
 }
 function add(cls,text){const el=document.createElement("div");el.className=cls;el.textContent=text;log.appendChild(el);return el}
 function button(parent,label,fn){const b=document.createElement("button");b.type="button";b.className="secondary";b.textContent=label;b.onclick=fn;parent.appendChild(b)}
 let shown=Infinity;
 function draw(){
  log.textContent="";
  const ready=hasProfile();
  input.disabled=!ready;send.disabled=!ready||busy;
  if(!ready){
   const n=add("mc-note","برای استفاده از دستیار، اول باید پروفایلت را کامل کنی.");
   button(n,"تکمیل پروفایل",()=>{close();openProfile()});
   return;
  }
  if(!history.length)add("mc-msg assistant",`سلام ${profile.name}! پروفایلت را می‌بینم. درباره مسیر یادگیری، مشکل درسی یا قدم بعدی‌ات بپرس.`);
  history.forEach((m,i)=>add("mc-msg "+m.role+(i>=shown?" mc-new":""),m.content));
  shown=history.length;
  const waiting=history.length&&history[history.length-1].role==="user";
  if(busy)add("mc-note","در حال فکر کردن…");
  else if(error||waiting){
   const n=add("mc-note error",error||"این پیام هنوز جواب نگرفته است.");
   if(waiting)button(n,"تلاش دوباره",ask);
  }
  if(storageFailed)add("mc-note error","حافظه مرورگر در دسترس نیست؛ این گفتگو بعد از رفرش نمی‌ماند.");
  log.scrollTop=log.scrollHeight;
 }
 function profileData(){
  return {name:profile.name,level:levels[profile.level]||"تازه‌کار",interests:profile.interests,skills:profile.skills,
   paths:saved.map(getDomain).filter(Boolean).map(d=>{const done=progress[d.id]||[];
    return {name:d.name,done:d.steps.filter((s,i)=>done.includes(i)).map(s=>s[0]),remaining:d.steps.filter((s,i)=>!done.includes(i)).map(s=>s[0])}})};
 }
 async function ask(){
  if(busy||!hasProfile())return;
  busy=true;error="";draw();
  const mine=controller=new AbortController();
  const timer=setTimeout(()=>mine.abort("timeout"),190000);
  try{
   const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},signal:mine.signal,
    body:JSON.stringify({profile:profileData(),messages:history.slice(-12)})});
   const data=await res.json().catch(()=>({}));
   if(mine!==controller)return;
   if(!res.ok||!data.reply)throw new Error(data.error||"سرور جواب درستی نداد. سایت را با node server.js اجرا کن (نه Live Server).");
   history.push({role:"assistant",content:data.reply});store();
  }catch(e){
   if(mine!==controller)return;
   error=mine.signal.aborted?"پاسخ خیلی طول کشید. دوباره تلاش کن.":e instanceof TypeError?"به سرور وصل نشدم. مطمئن شو سرور (node server.js) در حال اجراست.":e.message;
  }finally{
   clearTimeout(timer);
   if(mine===controller){busy=false;controller=null;draw()}
  }
 }
 function open(){panel.hidden=false;launch.setAttribute("aria-expanded","true");draw();if(!input.disabled)input.focus()}
 function close(){panel.hidden=true;launch.setAttribute("aria-expanded","false")}
 launch.onclick=()=>panel.hidden?open():close();
 $("mc-close").onclick=close;
 $("mc-clear").onclick=()=>{
  if(!history.length||!confirm("همه گفتگو پاک شود؟"))return;
  if(controller){controller.abort();controller=null}
  busy=false;error="";history=[];store();draw();
 };
 $("mc-form").addEventListener("submit",e=>{
  e.preventDefault();
  const text=input.value.trim();
  if(!text||busy||!hasProfile())return;
  history.push({role:"user",content:text});store();
  input.value="";ask();
 });
 input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();$("mc-form").requestSubmit()}});
 panel.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
 // بعد از ذخیره پروفایل، وضعیت چت به‌روز می‌شود
 document.addEventListener("submit",e=>{if(e.target.id==="profile-form")setTimeout(draw)});
 window.addEventListener("storage",e=>{if(e.key===KEY){history=load();draw()}});
})();
