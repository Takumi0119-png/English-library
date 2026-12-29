const $=s=>document.querySelector(s);
const KEY="english-library-v1";
let materials=load(),editingId=null,draftPhotos=[];
function load(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return []}}
function save(){localStorage.setItem(KEY,JSON.stringify(materials));render()}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
 const q=$("#search").value.toLowerCase();
 const list=materials.filter(m=>(m.title+" "+(m.category||"")+" "+(m.sentences||[]).map(s=>s.en).join(" ")).toLowerCase().includes(q));
 $("#countLabel").textContent=`${materials.length} ${materials.length===1?"text":"texts"}`;
 $("#library").innerHTML=list.length?list.map(m=>`<button class="material-card" data-open="${m.id}"><h3>${esc(m.title)}</h3><p>${esc(m.category||"未分類")}</p><div class="card-bottom"><span>${(m.sentences||[]).length} sentences</span><span>${(m.photos||[]).length} photos　›</span></div></button>`).join(""):`<div class="empty"><strong>${q?"見つかりませんでした":"まだ教材がありません"}</strong>${q?"検索語を変えてみてください":"「新しい教材」から英文を追加できます。"}</div>`;
 document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>showDetail(b.dataset.open));
}
function addSentence(en="",ja="",marks=[]){
 const wrap=document.createElement("div");wrap.className="sentence-card";
 wrap.innerHTML=`<div class="sentence-top"><span>英文・日本語訳</span><button type="button" class="secondary small remove-sentence">削除</button></div><textarea class="en-input" placeholder="英文を自分で入力">${esc(en)}</textarea><textarea class="translation ja-input" placeholder="日本語訳を自分で入力">${esc(ja)}</textarea><div class="sentence-top"><span>SVOC（英文を選択して設定）</span></div><div class="mark-buttons">${["S","V","O","C","A"].map(x=>`<button type="button" class="secondary small mark-btn" data-mark="${x}">${x}</button>`).join("")} <button type="button" class="secondary small clear-marks">解除</button></div><div class="sentence-top mark-summary">${marks.length?marks.map(x=>`${x.text}: ${x.type}`).join(" / "):"選択した英文の一部にSVOCを設定できます"}</div>`;
 wrap.querySelector(".remove-sentence").onclick=()=>wrap.remove();
 wrap.querySelectorAll(".mark-btn").forEach(b=>b.onclick=()=>{
   const ta=wrap.querySelector(".en-input"),start=ta.selectionStart,end=ta.selectionEnd;
   if(start===end){alert("先に英文の一部を選択してください。");return}
   const marked={start,end,text:ta.value.slice(start,end),type:b.dataset.mark};
   let arr=JSON.parse(wrap.dataset.marks||"[]").filter(x=>end<=x.start||start>=x.end);arr.push(marked);wrap.dataset.marks=JSON.stringify(arr);
   wrap.querySelector(".mark-summary").textContent=arr.map(x=>`${x.text}: ${x.type}`).join(" / ");
 });
 wrap.querySelector(".clear-marks").onclick=()=>{wrap.dataset.marks="[]";wrap.querySelector(".mark-summary").textContent="設定を解除しました"};
 wrap.dataset.marks=JSON.stringify(marks);$("#sentences").append(wrap);
}
function openEditor(id=null){
 editingId=id;draftPhotos=[];
 $("#editorForm").reset();$("#sentences").innerHTML="";$("#photoPreview").innerHTML="";
 const m=materials.find(x=>x.id===id);
 $("#dialogTitle").textContent=m?"教材を編集":"新しい教材";
 $("#titleInput").value=m?.title||"";$("#categoryInput").value=m?.category||"";
 (m?.sentences?.length?m.sentences:[{}]).forEach(s=>addSentence(s.en||"",s.ja||"",s.marks||[]));
 draftPhotos=(m?.photos||[]).slice();renderPhotos();
 $("#editorDialog").showModal();
}
function renderPhotos(){
 $("#photoPreview").innerHTML=draftPhotos.map((p,i)=>`<div class="photo-item"><img src="${p.data}" alt="教材写真"><button type="button" data-photo="${i}">✕</button></div>`).join("");
 document.querySelectorAll("[data-photo]").forEach(b=>b.onclick=()=>{draftPhotos.splice(+b.dataset.photo,1);renderPhotos()});
}
$("#photoInput").onchange=async e=>{
 for(const file of e.target.files){if(!file.type.startsWith("image/"))continue;const data=await resizeImage(file);draftPhotos.push({name:file.name,data})}
 renderPhotos();e.target.value="";
};
function resizeImage(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const max=1600,scale=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL("image/jpeg",.82))};img.onerror=reject;img.src=r.result};r.onerror=reject;r.readAsDataURL(file)})}
$("#editorForm").onsubmit=e=>{
 e.preventDefault();const title=$("#titleInput").value.trim();if(!title)return;
 const sentences=[...document.querySelectorAll(".sentence-card")].map(w=>({en:w.querySelector(".en-input").value.trim(),ja:w.querySelector(".ja-input").value.trim(),marks:JSON.parse(w.dataset.marks||"[]")})).filter(s=>s.en||s.ja);
 const old=materials.find(x=>x.id===editingId);
 const m={id:editingId||uid(),title,category:$("#categoryInput").value.trim(),sentences,photos:draftPhotos,created:old?.created||new Date().toISOString(),updated:new Date().toISOString()};
 if(editingId)materials=materials.map(x=>x.id===editingId?m:x);else materials.unshift(m);
 save();$("#editorDialog").close();
};
function showDetail(id){
 const m=materials.find(x=>x.id===id);if(!m)return;$("#detailTitle").textContent=m.title;$("#detailMeta").textContent=(m.category||"未分類")+" ・ "+new Date(m.updated).toLocaleDateString("ja-JP");
 $("#detailBody").innerHTML=`${m.sentences.map((s,i)=>`<div class="detail-sentence"><div class="detail-en">${esc(s.en)}</div>${s.marks?.length?`<div>${s.marks.map(x=>`<span class="tag ${x.type}">${esc(x.text)} · ${x.type}</span>`).join("")}</div>`:""}${s.ja?`<div class="detail-ja">${esc(s.ja)}</div>`:""}</div>`).join("")||'<p class="muted">英文はまだ登録されていません。</p>'}<div class="photo-grid" style="margin-top:16px">${m.photos.map(p=>`<div><img src="${p.data}" style="width:100%;border-radius:10px" alt="教材写真"></div>`).join("")}</div>`;
 $("#editMaterial").onclick=()=>{ $("#detailDialog").close();openEditor(id)};
 $("#deleteMaterial").onclick=()=>{if(confirm("この教材を削除しますか？")){materials=materials.filter(x=>x.id!==id);save();$("#detailDialog").close()}};
 $("#detailDialog").showModal();
}
$("#addBtn").onclick=()=>openEditor();$("#addSentence").onclick=()=>addSentence();
$("#closeEditor").onclick=$("#cancelBtn").onclick=()=>$("#editorDialog").close();
$("#closeDetail").onclick=()=>$("#detailDialog").close();
$("#search").oninput=render;
$("#settingsBtn").onclick=()=>$("#settingsDialog").showModal();$("#closeSettings").onclick=()=>$("#settingsDialog").close();
$("#exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify(materials,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="english-library-backup.json";a.click();URL.revokeObjectURL(a.href)};
$("#importInput").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!Array.isArray(data))throw Error();if(confirm("現在の教材を読み込んだデータで置き換えますか？")){materials=data;save();alert("読み込みました")}}catch{alert("読み込めないファイルです")}e.target.value=""};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
