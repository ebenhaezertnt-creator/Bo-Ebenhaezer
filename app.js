const SUPABASE_URL="https://kkisfurtvdmgvzkprznz.supabase.co";
const SUPABASE_KEY="sb_publishable_SnYsi_QvUWLEWEJx5vEmnQ_cTEK-tSM";
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const ADMIN_EMAIL="gmih@ebenhaezer.local";
const items=[
 ["dashboard","Dashboard"],["gereja","Profil Gereja"],["layout","Konfigurasi Layout"],
 ["banner","Banner & QRIS"],["slideshow","Slideshow Website"],["media","Media Website"],["music","Lagu Website"],["jadwal","Jadwal Ibadah"],["ministri","Ministri"],
 ["dokumentasi","Dokumentasi Foto"],["arsip","Arsip Foto Jemaat"],["kontak","Kontak & Header"],
 ["harian","Ayat & Renungan"],["pengaturan","Pengaturan"]
];
const seedSchedules=[
 ["Ibadah Minggu","Minggu","09:00","Ibadah umum"],["Ibadah Minggu","Minggu","19:00","Ibadah malam"],
 ["Sekolah Minggu & Remaja","Minggu","09:00","Anak & remaja"],["Rabu Gembira","Rabu","17:00","Persekutuan"],
 ["Pemuda","Senin","19:00","Persekutuan pemuda"],["Lingpel","Selasa","19:00","Lingkungan pelayanan"],
 ["Lansia","Minggu","Setelah ibadah","Pelayanan lansia"],["PKB & WKI","Minggu ke-2","","Persekutuan bulanan"],
 ["USBUH","Jumat","19:00","Ibadah USBUH"]
];
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const msg=t=>{const e=$("authMsg");if(e)e.textContent=t||""};
async function isAdmin(){const {data:{user}}=await sb.auth.getUser();if(!user)return false;const {data}=await sb.from("admin_users").select("user_id,role,display_name").eq("user_id",user.id).maybeSingle();return !!data}
async function login(){
 const u=$("adminUser").value.trim(),p=$("adminPassword").value;
 msg("");
 if(u!=="Gmih")return msg("Nama pengguna tidak benar. Gunakan: Gmih");
 if(!p)return msg("Masukkan password Back Office.");
 if(p.length<8)return msg("Password minimal 8 karakter.");
 $("adminLogin").disabled=true;$("adminLogin").textContent="Memeriksa…";
 try{
   const r=await sb.auth.signInWithPassword({email:ADMIN_EMAIL,password:p});
   if(r.error){
     const e=(r.error.message||"").toLowerCase();
     if(e.includes("invalid login credentials")||e.includes("invalid credentials")){
       msg("Login gagal. Password Gmih tidak cocok atau akun admin Gmih belum dibuat di Supabase. Tidak perlu pemeriksaan data admin untuk pesan ini.");
     }else if(e.includes("email not confirmed")){
       msg("Email akun admin belum dikonfirmasi. Konfirmasikan akun di Supabase, lalu coba masuk lagi.");
     }else if(e.includes("too many requests")){
       msg("Terlalu banyak percobaan login. Tunggu beberapa menit lalu coba lagi.");
     }else if(e.includes("network")||e.includes("fetch")){
       msg("Koneksi ke server login bermasalah. Periksa internet lalu coba lagi.");
     }else{
       msg("Login tidak dapat dilakukan: "+r.error.message);
     }
     return;
   }
   if(!r.data?.user){
     msg("Login belum menghasilkan sesi admin. Silakan coba lagi.");
     return;
   }
   const ok=await isAdmin();
   if(!ok){
     await sb.auth.signOut();
     msg("Akun berhasil masuk, tetapi belum terdaftar sebagai admin Back Office. Tambahkan akun ini ke daftar admin Supabase.");
     return;
   }
   $("authGate").style.display="none";$("appShell").style.display="flex";show("dashboard");
 }catch(e){
   msg("Terjadi masalah saat login. Periksa koneksi internet dan coba lagi.");
 }finally{
   $("adminLogin").disabled=false;
   $("adminLogin").textContent="Masuk Admin";
 }
}
async function init(){
 $("adminLogin").onclick=login;
 $("adminPassword").addEventListener("keydown",e=>{if(e.key==="Enter")login()});
 const {data:{session}}=await sb.auth.getSession();
 if(session&&await isAdmin()){$("authGate").style.display="none";$("appShell").style.display="flex";show("dashboard");}
 else {$("authNote").innerHTML="Login admin <b>Gmih</b>. Gunakan password akun admin yang sudah dibuat di Supabase."; $("adminLogin").textContent="Masuk Admin"}
}
async function rows(table,order="sort_order"){let q=sb.from(table).select("*");if(order)q=q.order(order,{ascending:true});const {data,error}=await q;if(error)throw error;return data||[]}
async function saveRow(table,id,obj){let r=id?await sb.from(table).update(obj).eq("id",id):await sb.from(table).insert(obj);if(r.error)throw r.error}
async function delRow(table,id){const r=await sb.from(table).delete().eq("id",id);if(r.error)throw r.error}
async function settings(){const {data,error}=await sb.from("church_settings").select("*").eq("id",1).single();if(error)throw error;return data}
function shell(title,body){$("pageTitle").textContent=title;$("content").innerHTML=body}
async function dashboard(){const [s,m,b,p,c,d]=await Promise.all([rows("worship_schedules"),rows("ministries"),rows("banners"),rows("photos"),rows("contacts"),rows("daily_content","content_date")]);shell("Dashboard",`<div class="cards"><div class="card"><h3>Profil Gereja</h3><p>GMIH Ebenhaezer Ternate</p></div><div class="card"><h3>Jadwal Aktif</h3><p>${s.filter(x=>x.active).length}</p></div><div class="card"><h3>Ministri</h3><p>${m.filter(x=>x.active).length}</p></div><div class="card"><h3>Foto</h3><p>${p.filter(x=>x.active).length}</p></div></div><div class="notice"><strong>Backend Supabase aktif.</strong><br><span class="muted">Website GitHub membaca data gereja dari database ini.</span></div>`)}
async function gereja(){const x=await settings();shell("Profil Gereja",`<div class="card form"><h3>Profil Gereja</h3><label>Nama Gereja<input id="gName" value="${esc(x.church_name)}"></label><label>Slogan<textarea id="gTag" rows="2">${esc(x.tagline||"")}</textarea></label><label>Alamat<textarea id="gAddr" rows="3">${esc(x.address||"")}</textarea></label><label>Telepon<input id="gPhone" value="${esc(x.phone||"")}"></label><label>Email<input id="gEmail" value="${esc(x.email||"")}"></label><label>Facebook<input id="gFb" value="${esc(x.facebook_url||"")}"></label><label>Instagram<input id="gIg" value="${esc(x.instagram_url||"")}"></label><label>YouTube<input id="gYt" value="${esc(x.youtube_url||"")}"></label><div class="actions"><button class="primary" onclick="saveGereja()">Simpan</button></div></div>`)}
async function saveGereja(){try{const r=await sb.from("church_settings").update({church_name:gName.value.trim(),tagline:gTag.value.trim(),address:gAddr.value.trim(),phone:gPhone.value.trim(),email:gEmail.value.trim(),facebook_url:gFb.value.trim(),instagram_url:gIg.value.trim(),youtube_url:gYt.value.trim(),updated_at:new Date().toISOString()}).eq("id",1);if(r.error)throw r.error;alert("Profil tersimpan.");gereja()}catch(e){alert(e.message)}}
const DEFAULT_LAYOUT={sections:[
 {key:"hero",label:"Hero / Gedung Gereja",visible:true,order:10},
 {key:"donasi",label:"Donasi / QRIS",visible:true,order:20},
 {key:"shortcuts",label:"Menu Pintasan",visible:true,order:30},
 {key:"tentang",label:"Tentang Jemaat",visible:true,order:40},
 {key:"pelayanan",label:"Ministri / Pelayanan",visible:true,order:50},
 {key:"renungan",label:"Renungan",visible:true,order:60},
 {key:"video",label:"Video",visible:true,order:70},
 {key:"galeri-foto-kanan",label:"Dokumentasi Foto",visible:true,order:80},
 {key:"quick",label:"Tautan Cepat",visible:true,order:90},
 {key:"jadwal-ibadah",label:"Jadwal Ibadah",visible:true,order:100},
 {key:"renungan-visual",label:"Galeri Rohani",visible:true,order:110},
 {key:"scenic",label:"Banner Pemandangan",visible:true,order:120}
],desktop:{containerWidth:1500,contentColumns:2,sidebarWidth:320,gap:24,sectionGap:20},mobile:{containerPadding:16,gap:14},style:{cardRadius:18,heroHeight:560,galleryColumns:4,imageRatio:"16/10"}};

function normalizeLayoutConfig(raw){
 const base=JSON.parse(JSON.stringify(DEFAULT_LAYOUT));
 const cfg=raw&&typeof raw==="object"?raw:{};
 cfg.sections=Array.isArray(cfg.sections)&&cfg.sections.length?cfg.sections:base.sections;
 cfg.desktop={...base.desktop,...(cfg.desktop||{})};
 cfg.mobile={...base.mobile,...(cfg.mobile||{})};
 cfg.style={...base.style,...(cfg.style||{})};
 return cfg;
}
function layoutSectionRows(cfg){
 const all=[...cfg.sections].sort((a,b)=>(a.order||0)-(b.order||0));
 return all.map((x,i)=>`<div class="layout-row" data-key="${esc(x.key)}">
  <div class="layout-drag">☰</div>
  <div class="layout-name"><b>${esc(x.label)}</b><small>${esc(x.key)}</small></div>
  <button type="button" onclick="moveLayout('${esc(x.key)}',-1)">↑</button>
  <button type="button" onclick="moveLayout('${esc(x.key)}',1)">↓</button>
  <label class="layout-switch"><input type="checkbox" data-visible="${esc(x.key)}" ${x.visible!==false?"checked":""}> Tampil</label>
 </div>`).join("");
}
let currentLayoutConfig=null;
async function layout(){
 const {data,error}=await sb.from("layout_settings").select("*").eq("id",1).single();
 if(error)throw error;
 currentLayoutConfig=normalizeLayoutConfig(data?.layout_config);
 shell("Konfigurasi Layout",`<div class="layout-editor">
  <div class="card">
   <div class="section-head"><div><h3>Editor Tampilan Website</h3><p class="muted">Semua perubahan di sini langsung menjadi pengaturan tampilan situs publik.</p></div><button onclick="resetLayout()">Kembalikan Bawaan</button></div>
   <div class="layout-section-list">${layoutSectionRows(currentLayoutConfig)}</div>
  </div>
  <div class="card form">
   <h3>Ukuran Desktop</h3>
   <div class="form-grid-2">
    <label>Lebar maksimum (px)<input id="lWidth" type="number" min="1000" max="1800" value="${currentLayoutConfig.desktop.containerWidth}"></label>
    <label>Kolom isi utama<select id="lCols"><option value="1" ${currentLayoutConfig.desktop.contentColumns==1?"selected":""}>1 kolom</option><option value="2" ${currentLayoutConfig.desktop.contentColumns==2?"selected":""}>2 kolom + sidebar</option></select></label>
    <label>Lebar sidebar (px)<input id="lSidebar" type="number" min="240" max="500" value="${currentLayoutConfig.desktop.sidebarWidth}"></label>
    <label>Jarak kolom (px)<input id="lGap" type="number" min="8" max="60" value="${currentLayoutConfig.desktop.gap}"></label>
    <label>Jarak antar bagian (px)<input id="lSectionGap" type="number" min="8" max="60" value="${currentLayoutConfig.desktop.sectionGap}"></label>
   </div>
  </div>
  <div class="card form">
   <h3>Ukuran & Gaya</h3>
   <div class="form-grid-2">
    <label>Tinggi hero (px)<input id="lHero" type="number" min="380" max="800" value="${currentLayoutConfig.style.heroHeight}"></label>
    <label>Kolom galeri<select id="lGallery"><option value="2" ${currentLayoutConfig.style.galleryColumns==2?"selected":""}>2</option><option value="3" ${currentLayoutConfig.style.galleryColumns==3?"selected":""}>3</option><option value="4" ${currentLayoutConfig.style.galleryColumns==4?"selected":""}>4</option><option value="5" ${currentLayoutConfig.style.galleryColumns==5?"selected":""}>5</option><option value="6" ${currentLayoutConfig.style.galleryColumns==6?"selected":""}>6</option></select></label>
    <label>Bulat sudut kartu (px)<input id="lRadius" type="number" min="0" max="40" value="${currentLayoutConfig.style.cardRadius}"></label>
    <label>Rasio foto<select id="lRatio"><option value="16/10" ${currentLayoutConfig.style.imageRatio==="16/10"?"selected":""}>16:10</option><option value="16/9" ${currentLayoutConfig.style.imageRatio==="16/9"?"selected":""}>16:9</option><option value="4/3" ${currentLayoutConfig.style.imageRatio==="4/3"?"selected":""}>4:3</option><option value="1/1" ${currentLayoutConfig.style.imageRatio==="1/1"?"selected":""}>1:1</option></select></label>
   </div>
   <h3>Mobile</h3>
   <div class="form-grid-2">
    <label>Padding layar (px)<input id="lMobilePad" type="number" min="8" max="32" value="${currentLayoutConfig.mobile.containerPadding}"></label>
    <label>Jarak antar bagian (px)<input id="lMobileGap" type="number" min="8" max="32" value="${currentLayoutConfig.mobile.gap}"></label>
   </div>
   <div class="actions"><button class="primary" onclick="saveLayout()">Simpan Semua Layout</button></div>
  </div>
 </div>`);
}
function moveLayout(key,dir){
 if(!currentLayoutConfig)return;
 const a=[...currentLayoutConfig.sections].sort((x,y)=>(x.order||0)-(y.order||0));
 const i=a.findIndex(x=>x.key===key),j=i+dir;
 if(i<0||j<0||j>=a.length)return;
 [a[i],a[j]]=[a[j],a[i]];
 a.forEach((x,n)=>x.order=(n+1)*10);
 currentLayoutConfig.sections=a;
 document.querySelector(".layout-section-list").innerHTML=layoutSectionRows(currentLayoutConfig);
}
function collectLayout(){
 const cfg=JSON.parse(JSON.stringify(currentLayoutConfig||DEFAULT_LAYOUT));
 cfg.sections.forEach(x=>{const el=document.querySelector('[data-visible="'+x.key+'"]');if(el)x.visible=el.checked;});
 cfg.desktop.containerWidth=Math.max(1000,Math.min(1800,Number(lWidth.value)||1500));
 cfg.desktop.contentColumns=Number(lCols.value)||2;
 cfg.desktop.sidebarWidth=Math.max(240,Math.min(500,Number(lSidebar.value)||320));
 cfg.desktop.gap=Math.max(8,Math.min(60,Number(lGap.value)||24));
 cfg.desktop.sectionGap=Math.max(8,Math.min(60,Number(lSectionGap.value)||20));
 cfg.style.heroHeight=Math.max(380,Math.min(800,Number(lHero.value)||560));
 cfg.style.galleryColumns=Math.max(2,Math.min(6,Number(lGallery.value)||4));
 cfg.style.cardRadius=Math.max(0,Math.min(40,Number(lRadius.value)||18));
 cfg.style.imageRatio=lRatio.value||"16/10";
 cfg.mobile.containerPadding=Math.max(8,Math.min(32,Number(lMobilePad.value)||16));
 cfg.mobile.gap=Math.max(8,Math.min(32,Number(lMobileGap.value)||14));
 return cfg;
}
async function saveLayout(){
 try{
  const cfg=collectLayout();
  const r=await sb.from("layout_settings").update({desktop_first:true,show_qris:cfg.sections.find(x=>x.key==="donasi")?.visible!==false,show_memory_verse:cfg.sections.some(x=>x.key==="renungan"&&x.visible!==false),show_devotional:cfg.sections.some(x=>x.key==="renungan"&&x.visible!==false),layout_config:cfg,updated_at:new Date().toISOString()}).eq("id",1);
  if(r.error)throw r.error;
  currentLayoutConfig=cfg; alert("✓ Semua pengaturan layout tersimpan dan akan diterapkan di website.");
 }catch(e){alert("Gagal menyimpan layout: "+(e?.message||e))}
}
async function resetLayout(){
 currentLayoutConfig=JSON.parse(JSON.stringify(DEFAULT_LAYOUT));
 document.querySelector(".layout-section-list").innerHTML=layoutSectionRows(currentLayoutConfig);
 lWidth.value=1500;lCols.value=2;lSidebar.value=320;lGap.value=24;lSectionGap.value=20;lHero.value=560;lGallery.value=4;lRadius.value=18;lRatio.value="16/10";lMobilePad.value=16;lMobileGap.value=14;
 alert("Layout bawaan dimuat. Tekan “Simpan Semua Layout” untuk menerapkannya.");
}

async function jadwal(){const a=await rows("worship_schedules");shell("Jadwal Ibadah",`<div class="card"><div class="section-head"><div><h3>Jadwal Ibadah</h3><p class="muted">Jam dapat diedit langsung.</p></div><button class="primary" onclick="scheduleForm()">+ Tambah</button></div><div class="list">${a.map(x=>`<div class="row"><div><strong>${esc(x.title)}</strong><br><span>${esc(x.day_label)} • ${esc(x.time_label||"Jam belum diatur")} • ${esc(x.description||"")}</span></div><button onclick='scheduleForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit</button><button class="danger" onclick="remove('worship_schedules',${x.id},jadwal)">Hapus</button></div>`).join("")}</div></div>`)}
function scheduleForm(x=null){x=x||{};shell(x.id?"Edit Jadwal":"Tambah Jadwal",`<div class="card form"><label>Nama<input id="sTitle" value="${esc(x.title)}"></label><label>Hari<input id="sDay" value="${esc(x.day_label)}"></label><label>Jam<input id="sTime" value="${esc(x.time_label||"")}"></label><label>Keterangan<input id="sDesc" value="${esc(x.description||"")}"></label><label class="check"><input id="sActive" type="checkbox" ${x.active!==false?"checked":""}> Aktif</label><div class="actions"><button class="primary" onclick='saveSchedule(${x.id||"null"})'>Simpan</button><button onclick="jadwal()">Batal</button></div></div>`)}
async function saveSchedule(id){const o={title:sTitle.value.trim(),day_label:sDay.value.trim(),time_label:sTime.value.trim(),description:sDesc.value.trim(),active:sActive.checked,updated_at:new Date().toISOString()};if(!o.title||!o.day_label)return alert("Nama dan hari wajib diisi.");try{await saveRow("worship_schedules",id,o);jadwal()}catch(e){alert(e.message)}}
async function ministri(){const a=await rows("ministries");shell("Ministri",`<div class="card"><div class="section-head"><div><h3>Pelayanan Ministri</h3></div><button class="primary" onclick="minForm()">+ Tambah</button></div><div class="list">${a.map(x=>`<div class="row"><div><strong>${esc(x.name)}</strong><br><span>${esc(x.title||"")}</span></div><button onclick='minForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit</button><button class="danger" onclick="remove('ministries',${x.id},ministri)">Hapus</button></div>`).join("")}</div></div>`)}
function minForm(x=null){x=x||{};shell("Ministri",`<div class="card form"><label>Nama<input id="mName" value="${esc(x.name)}"></label><label>Jabatan<input id="mTitle" value="${esc(x.title||"")}"></label><label>Foto<input id="mFile" type="file" accept="image/*"><div class="upload-line"><button type="button" onclick="uploadImage('mFile','mPhoto','ministri')">⬆ Upload Foto</button><span class="muted">Semua format gambar (JPG, PNG, WebP, GIF, SVG, HEIC/HEIF, AVIF, TIFF, BMP, dan lainnya)</span></div><input id="mPhoto" value="${esc(x.photo_url||"")}" placeholder="URL foto (terisi otomatis setelah upload)"></label><label>Bio<textarea id="mBio" rows="5">${esc(x.bio||"")}</textarea></label><label>Facebook<input id="mFb" value="${esc(x.facebook_url||"")}"></label><label>Instagram<input id="mIg" value="${esc(x.instagram_url||"")}"></label><label class="check"><input id="mActive" type="checkbox" ${x.active!==false?"checked":""}> Aktif</label><div class="actions"><button class="primary" onclick='saveMin(${x.id||"null"})'>Simpan</button><button onclick="ministri()">Batal</button></div></div>`)}
async function saveMin(id){try{await saveRow("ministries",id,{name:mName.value.trim(),title:mTitle.value.trim(),photo_url:mPhoto.value.trim(),bio:mBio.value.trim(),facebook_url:mFb.value.trim(),instagram_url:mIg.value.trim(),active:mActive.checked,updated_at:new Date().toISOString()});ministri()}catch(e){alert(e.message)}}
async function banner(){const a=await rows("banners");shell("Banner & QRIS",`<div class="card"><div class="section-head"><h3>Banner & QRIS</h3><button class="primary" onclick="banForm()">+ Tambah</button></div><div class="list">${a.map(x=>`<div class="row"><div><strong>${esc(x.title)}</strong><br><span>${esc(x.kind)} • ${esc(x.image_url)}</span></div><button onclick='banForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit</button><button class="danger" onclick="remove('banners',${x.id},banner)">Hapus</button></div>`).join("")}</div></div>`)}
async function slideshow(){
 const a=(await rows("banners")).filter(x=>x.kind==="slideshow");
 shell("Slideshow Website",`<div class="card">
  <div class="section-head"><div><h3>Kelola Slideshow Beranda</h3><p class="muted">Tambah, ubah judul, ganti foto, aktifkan/nonaktifkan, atau hapus foto yang berganti di halaman depan website.</p></div><button class="primary" type="button" onclick="slideForm()">+ Tambah Slide</button></div>
  <div class="media-grid">${a.map(x=>`<div class="media-card">
   <div class="media-preview">${x.image_url?`<img src="${esc(x.image_url)}" alt="${esc(x.title)}" onerror="this.closest('.media-preview').innerHTML='<div class=&quot;empty-media&quot;>Gambar tidak tersedia</div>'">`:'<div class="empty-media">Belum ada foto</div>'}</div>
   <div class="media-info"><strong>${esc(x.title||"Slide tanpa judul")}</strong><span>${x.active!==false?"Aktif":"Nonaktif"} • Slideshow Beranda</span></div>
   <div class="actions"><button class="primary" type="button" onclick='slideForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit / Ganti Foto</button><button class="danger" type="button" onclick="remove('banners',${x.id},slideshow)">Hapus</button></div>
  </div>`).join("")}</div>
  ${a.length?"":'<div class="empty-media">Belum ada slide. Tekan “Tambah Slide” untuk menambahkan foto ke slideshow beranda.</div>'}
 </div>`);
}
function slideForm(x=null){
 x=x||{};
 shell(x.id?"Edit Slide Slideshow":"Tambah Slide Slideshow",`<div class="card form">
  <h3>${x.id?"Edit Foto Slideshow":"Tambah Foto Slideshow"}</h3>
  <label>Judul / Keterangan<input id="slTitle" value="${esc(x.title||"")}" placeholder="Contoh: Ibadah Minggu"></label>
  <label>Foto Slide<input id="slFile" type="file" accept="image/*"><div class="upload-line"><button type="button" onclick="uploadImage('slFile','slUrl','slideshow')">⬆ Upload Foto</button><span class="muted">Semua format gambar (JPG, PNG, WebP, GIF, SVG, HEIC/HEIF, AVIF, TIFF, BMP, dan lainnya), maksimal 8 MB</span></div><input id="slUrl" value="${esc(x.image_url||"")}" placeholder="URL foto (terisi setelah upload)"></label>
  ${x.image_url?`<div class="media-preview" style="max-width:420px;margin:12px 0"><img src="${esc(x.image_url)}" alt="Pratinjau slide"></div>`:""}
  <label class="check"><input id="slActive" type="checkbox" ${x.active!==false?"checked":""}> Tampilkan di slideshow website</label>
  <div class="actions"><button class="primary" type="button" onclick='saveSlide(${x.id||"null"})'>Simpan Slide</button><button type="button" onclick="slideshow()">Batal</button></div>
 </div>`);
}
async function saveSlide(id){
 const button=document.querySelector('#content button[onclick^="saveSlide("]');
 try{
  if(button){button.disabled=true;button.textContent="Menyimpan…"}
  const file=$("slFile")?.files?.[0]; const urlInput=$("slUrl"); let imageUrl=urlInput.value.trim();
  const uploadedMarker=file?[file.name,file.size,file.lastModified].join(":"):"";
  const alreadyUploaded=!!file&&urlInput.dataset.uploadedFile===uploadedMarker&&!!imageUrl;
  if(file&&!alreadyUploaded){
   if(!getImageMime(file))throw new Error("File harus berupa gambar.");
   if(file.size>8*1024*1024)throw new Error("Ukuran maksimal 8 MB.");
   const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
   const path="slideshow/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
   const {data:{session}}=await sb.auth.getSession();if(!session)throw new Error("Sesi admin sudah berakhir. Silakan login kembali.");
   const up=await sb.storage.from("site-media").upload(path,file,{cacheControl:"31536000",upsert:false,contentType:getImageMime(file)});
   if(up.error)throw up.error;
   imageUrl=sb.storage.from("site-media").getPublicUrl(path).data.publicUrl;
   urlInput.value=imageUrl;urlInput.dataset.uploadedFile=uploadedMarker;
  }
  if(!imageUrl)throw new Error("Pilih foto lalu tekan Upload Foto, atau masukkan URL foto.");
  const payload={title:$("slTitle").value.trim()||"Slideshow Beranda",image_url:imageUrl,kind:"slideshow",active:$("slActive").checked,updated_at:new Date().toISOString()};
  const result=id?await sb.from("banners").update(payload).eq("id",id).select("id").maybeSingle():await sb.from("banners").insert(payload).select("id").single();
  if(result.error)throw result.error;
  if(!result.data)throw new Error("Data tidak tersimpan. Periksa akses admin dan coba login kembali.");
  alert("✓ Slide berhasil disimpan.");
  await slideshow();
 }catch(e){
  console.error("Gagal menyimpan slideshow:",e);
  alert("Gagal menyimpan slide: "+(e?.message||e?.details||e?.hint||String(e)));
 }finally{if(button){button.disabled=false;button.textContent="Simpan Slide"}}
}

function banForm(x=null){x=x||{};shell("Banner",`<div class="card form"><label>Judul<input id="bTitle" value="${esc(x.title)}"></label><label>Gambar<input id="bFile" type="file" accept="image/*"><div class="upload-line"><button type="button" onclick="uploadImage('bFile','bUrl','banner')">⬆ Upload Gambar</button><span class="muted">Banner atau QRIS</span></div><input id="bUrl" value="${esc(x.image_url||"")}" placeholder="URL gambar (terisi otomatis setelah upload)"></label><label>Jenis<select id="bKind"><option value="banner" ${x.kind!=="qris"&&x.kind!=="slideshow"?"selected":""}>Banner</option><option value="qris" ${x.kind==="qris"?"selected":""}>QRIS</option><option value="slideshow" ${x.kind==="slideshow"?"selected":""}>Slideshow Beranda</option></select></label><label class="check"><input id="bActive" type="checkbox" ${x.active!==false?"checked":""}> Aktif</label><div class="actions"><button class="primary" onclick='saveBan(${x.id||"null"})'>Simpan</button><button onclick="banner()">Batal</button></div></div>`)}
async function saveBan(id){try{await saveRow("banners",id,{title:bTitle.value.trim(),image_url:bUrl.value.trim(),kind:bKind.value,active:bActive.checked,updated_at:new Date().toISOString()});banner()}catch(e){alert(e.message)}}
async function photos(cat){const a=await rows("photos");const filtered=cat?a.filter(x=>x.category===cat):a;if(cat){shell("Arsip Foto Jemaat",`<div class="card"><div class="section-head"><h3>Arsip Foto Jemaat</h3><button class="primary" onclick="photoForm()">+ Tambah Foto</button></div><div class="media-grid">${filtered.map(x=>`<div class="media-card"><div class="media-preview"><img src="${esc(x.image_url||"")}" alt=""></div><div class="actions"><button onclick='photoForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit</button><button class="danger" onclick="remove('photos',${x.id},()=>photos("Jemaat"))">Hapus</button></div></div>`).join("")}</div></div>`);return;}shell("Dokumentasi Foto",`<div class="card"><div class="section-head"><h3>Dokumentasi Foto</h3><button class="primary" onclick="photoForm()">+ Tambah Foto</button></div><div class="list">${filtered.map(x=>`<div class="row"><div><strong>${esc(x.title)}</strong><br><span>${esc(x.category)} • ${esc(x.image_url)}</span></div><button onclick='photoForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit</button><button class="danger" onclick="remove('photos',${x.id},()=>photos(null))">Hapus</button></div>`).join("")}</div></div>`)}
function photoForm(x=null){x=x||{};shell("Foto",`<div class="card form"><label>Judul<input id="pTitle" value="${esc(x.title)}"></label><label>Kategori<input id="pCat" value="${esc(x.category||"Dokumentasi")}"></label><label>Foto<input id="pFile" type="file" accept="image/*"><div class="upload-line"><button type="button" onclick="uploadImage('pFile','pUrl','foto')">⬆ Upload Foto</button><span class="muted">Semua format gambar • Maksimal 8 MB</span></div><input id="pUrl" value="${esc(x.image_url||"")}" placeholder="URL foto (terisi otomatis setelah upload)"></label><label class="check"><input id="pActive" type="checkbox" ${x.active!==false?"checked":""}> Aktif</label><div class="actions"><button class="primary" onclick='savePhoto(${x.id||"null"})'>Simpan</button><button onclick="photos()">Batal</button></div></div>`)}
const IMAGE_MIME_BY_EXT={jpg:"image/jpeg",jpeg:"image/jpeg",jpe:"image/jpeg",jfif:"image/jpeg",png:"image/png",apng:"image/apng",gif:"image/gif",webp:"image/webp",avif:"image/avif",heic:"image/heic",heif:"image/heif",heics:"image/heic-sequence",heifs:"image/heif-sequence",tif:"image/tiff",tiff:"image/tiff",bmp:"image/bmp",dib:"image/bmp",svg:"image/svg+xml",svgz:"image/svg+xml",ico:"image/vnd.microsoft.icon",icns:"image/icns",jxl:"image/jxl",dng:"image/x-adobe-dng",cr2:"image/x-canon-cr2",cr3:"image/x-canon-cr3",nef:"image/x-nikon-nef",nrw:"image/x-nikon-nrw",arw:"image/x-sony-arw",rw2:"image/x-panasonic-rw2",raf:"image/x-fuji-raf",orf:"image/x-olympus-orf",pef:"image/x-pentax-pef",srw:"image/x-samsung-srw"};
function getImageMime(file){
 if(!file)return "";
 const type=(file.type||"").toLowerCase().split(";")[0].trim();
 if(type.startsWith("image/"))return type;
 const ext=(file.name||"").split(".").pop().toLowerCase();
 return IMAGE_MIME_BY_EXT[ext]||"";
}
async function uploadImage(fileId,urlId,folder){const input=$(fileId);const file=input?.files?.[0];if(!file)return alert("Pilih foto terlebih dahulu.");if(!getImageMime(file))return alert("File harus berupa gambar.");if(file.size>8*1024*1024)return alert("Ukuran maksimal 8 MB.");const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";const path=(folder||"media")+"/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;const btn=input.closest(".form")?.querySelector(".upload-line button");if(btn){btn.disabled=true;btn.textContent="Mengunggah ke Supabase…"}try{const {data:{session}}=await sb.auth.getSession();if(!session)throw new Error("Sesi admin sudah berakhir. Silakan login kembali.");const r=await sb.storage.from("site-media").upload(path,file,{cacheControl:"31536000",upsert:false,contentType:getImageMime(file)});if(r.error)throw r.error;const g=sb.storage.from("site-media").getPublicUrl(path);if(!g?.data?.publicUrl)throw new Error("URL foto tidak berhasil dibuat.");$(urlId).value=g.data.publicUrl;$(urlId).dataset.uploadedFile=[file.name,file.size,file.lastModified].join(":");$(urlId).dispatchEvent(new Event("input",{bubbles:true}));alert("✓ Foto berhasil di-upload. URL sudah terisi. Sekarang tekan SIMPAN.");}catch(e){alert("Upload gagal: "+(e?.message||e));}finally{if(btn){btn.disabled=false;btn.textContent="⬆ Upload Foto"}}}
async function savePhoto(id){
 try{
  const file=pFile?.files?.[0]; let imageUrl=pUrl.value.trim();
  if(file){
   if(!getImageMime(file))throw new Error("File harus berupa gambar.");
   if(file.size>8*1024*1024)throw new Error("Ukuran maksimal 8 MB.");
   const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
   const path="foto/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
   const {data:{session}}=await sb.auth.getSession();
   if(!session)throw new Error("Sesi admin sudah berakhir. Silakan login kembali.");
   const up=await sb.storage.from("site-media").upload(path,file,{cacheControl:"31536000",upsert:false,contentType:getImageMime(file)});
   if(up.error)throw up.error;
   imageUrl=sb.storage.from("site-media").getPublicUrl(path).data.publicUrl; pUrl.value=imageUrl;
  }
  if(!imageUrl)throw new Error("Pilih foto atau isi URL foto terlebih dahulu.");
  await saveRow("photos",id,{title:pTitle.value.trim(),category:pCat.value.trim()||"Dokumentasi",image_url:imageUrl,active:pActive.checked,updated_at:new Date().toISOString()});
  alert("✓ Foto tersimpan dan siap tampil di website."); photos();
 }catch(e){alert("Gagal menyimpan foto: "+(e?.message||e))}
}
async function kontak(){const a=await rows("contacts");shell("Kontak & Header",`<div class="card"><div class="section-head"><h3>Kontak</h3><button class="primary" onclick="contactForm()">+ Tambah</button></div><div class="list">${a.map(x=>`<div class="row"><div><strong>${esc(x.label)}</strong><br><span>${esc(x.value)}</span></div><button onclick='contactForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit</button><button class="danger" onclick="remove('contacts',${x.id},kontak)">Hapus</button></div>`).join("")}</div></div>`)}
function contactForm(x=null){x=x||{};shell("Kontak",`<div class="card form"><label>Label<input id="cLabel" value="${esc(x.label)}"></label><label>Nilai<input id="cValue" value="${esc(x.value)}"></label><label>Jenis<select id="cKind"><option>phone</option><option>email</option><option>address</option><option>social</option><option>other</option></select></label><label class="check"><input id="cActive" type="checkbox" ${x.active!==false?"checked":""}> Aktif</label><div class="actions"><button class="primary" onclick='saveContact(${x.id||"null"})'>Simpan</button><button onclick="kontak()">Batal</button></div></div>`)}
async function saveContact(id){try{await saveRow("contacts",id,{label:cLabel.value.trim(),value:cValue.value.trim(),kind:cKind.value,active:cActive.checked,updated_at:new Date().toISOString()});kontak()}catch(e){alert(e.message)}}
async function harian(){const a=await rows("daily_content","content_date");shell("Ayat & Renungan",`<div class="card"><div class="section-head"><h3>Ayat Hafalan & Renungan</h3><button class="primary" onclick="dailyForm()">+ Tambah</button></div><div class="list">${a.map(x=>`<div class="row"><div><strong>${esc(x.kind)} — ${esc(x.content_date)}</strong><br><span>${esc(x.title||"")} • ${esc(x.body).slice(0,100)}</span></div><button onclick='dailyForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Edit</button><button class="danger" onclick="remove('daily_content',${x.id},harian)">Hapus</button></div>`).join("")}</div></div>`)}
function dailyForm(x=null){x=x||{};shell("Ayat & Renungan",`<div class="card form"><label>Tanggal<input id="dDate" type="date" value="${esc(x.content_date||new Date().toISOString().slice(0,10))}"></label><label>Jenis<select id="dKind"><option value="ayat_hafalan" ${x.kind==="ayat_hafalan"?"selected":""}>Ayat Hafalan</option><option value="renungan" ${x.kind==="renungan"?"selected":""}>Renungan</option></select></label><label>Judul<input id="dTitle" value="${esc(x.title||"")}"></label><label>Isi<textarea id="dBody" rows="10">${esc(x.body||"")}</textarea></label><label>Sumber<input id="dSource" value="${esc(x.source||"")}"></label><label class="check"><input id="dActive" type="checkbox" ${x.active!==false?"checked":""}> Aktif</label><div class="actions"><button class="primary" onclick='saveDaily(${x.id||"null"})'>Simpan</button><button onclick="harian()">Batal</button></div></div>`)}
async function saveDaily(id){try{await saveRow("daily_content",id,{content_date:dDate.value,kind:dKind.value,title:dTitle.value.trim(),body:dBody.value.trim(),source:dSource.value.trim(),active:dActive.checked});harian()}catch(e){alert(e.message)}}


async function media(){
 try{
  const [a,b,m,p]=await Promise.all([
   rows("media_assets","sort_order"),
   rows("banners"),
   rows("ministries"),
   rows("photos")
  ]);
  const christmasAsset=a.find(x=>x.slot_key==="christmas_banner");
  const visibleAssets=a.filter(x=>x.slot_key!=="christmas_banner"&&(x.image_url||x.fallback_data));
  const christmasHtml=christmasAsset?`<div class="card">
   <div class="section-head"><div><h3>Banner Natal Paling Atas</h3><p class="muted">Gambar ini tampil paling atas di halaman Beranda, tepat sebelum slideshow. Ganti kapan saja dari sini.</p></div></div>
   <div class="media-card" style="max-width:760px">
    <div class="media-preview"><img src="${esc(christmasAsset.image_url||"https://ebenhaezertnt-creator.github.io/GMIHTERNATE/assets/natal.jpg")}" alt="Banner Natal paling atas" onerror="this.closest('.media-preview').innerHTML='<div class=&quot;empty-media&quot;>Pratinjau banner tidak tersedia</div>'"></div>
    <div class="media-info"><strong>${esc(christmasAsset.title||"Banner Natal Paling Atas")}</strong><span>Posisi: paling atas, sebelum slideshow</span></div>
    <input id="mediaFile_${christmasAsset.id}" type="file" accept="image/*" hidden onchange="replaceMedia(${christmasAsset.id})">
    <div class="actions"><button class="primary" type="button" onclick="document.getElementById('mediaFile_${christmasAsset.id}').click()">Ganti Banner Natal</button></div>
   </div>
  </div>`:'<div class="card"><h3>Banner Natal</h3><p class="muted">Slot banner Natal belum tersedia di database.</p></div>';
  const staticHtml=visibleAssets.map(x=>`<div class="media-card">
   <div class="media-preview"><img src="${esc(x.image_url||x.fallback_data||"")}" alt="${esc(x.title)}" onerror="this.closest('.media-preview').innerHTML='<div class=&quot;empty-media&quot;>Gambar tidak tersedia</div>'"></div>
   <div class="media-info"><strong>${esc(x.title)}</strong><textarea id="mediaDesc_${x.id}" rows="3" placeholder="Deskripsi gambar...">${esc(x.description||"")}</textarea><button type="button" onclick="saveMediaDescription(${x.id})">Simpan deskripsi</button></div>
   <input id="mediaFile_${x.id}" type="file" accept="image/*" hidden onchange="replaceMedia(${x.id})">
   <div class="actions">
    <button class="primary" type="button" onclick="document.getElementById('mediaFile_${x.id}').click()">Ganti</button>
    ${x.image_url?'<button type="button" onclick="resetMedia('+x.id+')">Kembali bawaan</button>':""}
    <button class="danger" type="button" onclick="deleteMediaImage(${x.id})">Hapus gambar</button>
   </div>
  </div>`).join("");
  const staticEmpty=visibleAssets.length?"":'<div class="empty-media">Belum ada gambar tetap yang terdaftar. Gunakan “Tambah Foto Website” untuk menambahkan gambar baru.</div>';
  const bannerHtml=b.filter(x=>x.image_url).map(x=>`<div class="media-card">
   <div class="media-preview"><img src="${esc(x.image_url)}" alt="${esc(x.title)}"></div>
   <div class="media-info"><strong>${esc(x.title)}</strong><span>Banner / ${esc(x.kind)}</span></div>
   <div class="actions"><button class="primary" onclick='banForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Ganti</button><button class="danger" onclick="deleteMediaRecord('banners',${x.id})">Hapus gambar</button></div>
  </div>`).join("");
  const minHtml=m.filter(x=>x.photo_url).map(x=>`<div class="media-card">
   <div class="media-preview"><img src="${esc(x.photo_url)}" alt="${esc(x.name)}"></div>
   <div class="media-info"><strong>${esc(x.name)}</strong><span>Foto ministri</span></div>
   <div class="actions"><button class="primary" onclick='minForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Ganti</button><button class="danger" onclick="deleteMediaRecord('ministries',${x.id})">Hapus gambar</button></div>
  </div>`).join("");
  const photoHtml=p.filter(x=>x.image_url).map(x=>`<div class="media-card">
   <div class="media-preview"><img src="${esc(x.image_url)}" alt="${esc(x.title)}"></div>
   <div class="media-info"><strong>${esc(x.title||"Dokumentasi")}</strong><span>${esc(x.category||"Dokumentasi")}</span></div>
   <div class="actions"><button class="primary" onclick='photoForm(${JSON.stringify(x).replace(/'/g,"&#39;")})'>Ganti</button><button class="danger" onclick="deleteMediaRecord('photos',${x.id})">Hapus gambar</button></div>
  </div>`).join("");
  shell("Media Website",`<div class="media-page">
   ${christmasHtml}
   <div class="card"><div class="section-head"><div><h3>Semua Gambar Website</h3><p class="muted">Gambar yang tidak tersedia disembunyikan. Gambar baru bisa ditambahkan dan dikelola dari sini.</p></div><button class="primary" type="button" onclick="photoForm()">+ Tambah Foto Website</button></div>
   <div class="media-grid">${staticHtml}</div>${staticEmpty}</div>
   ${bannerHtml?'<div class="card"><h3>Banner & QRIS Aktif</h3><div class="media-grid">'+bannerHtml+"</div></div>":""}
   ${minHtml?'<div class="card"><h3>Foto Ministri</h3><div class="media-grid">'+minHtml+"</div></div>":""}
   ${photoHtml?'<div class="card"><h3>Dokumentasi Foto</h3><div class="media-grid">'+photoHtml+"</div></div>":""}
  </div>`);
 }catch(e){shell("Media Website",`<div class="card"><h3>Gagal memuat media</h3><p>${esc(e.message)}</p></div>`)}
}
async function deleteMediaImage(id){
 if(!confirm("Hapus gambar ini dari website? Gambar akan dikembalikan ke bawaan website."))return;
 try{
  const r=await sb.from("media_assets").update({image_url:null,fallback_data:null,updated_at:new Date().toISOString()}).eq("id",id);
  if(r.error)throw r.error;
  alert("✓ Gambar dihapus dari daftar Back Office. Jika gambar berasal dari cache browser, muat ulang website.");
  media();
 }catch(e){alert("Gagal menghapus gambar: "+(e?.message||e))}
}
async function deleteMediaRecord(table,id){
 if(!confirm("Hapus gambar ini? Data gambar juga akan dihapus dari daftar media."))return;
 try{
  await delRow(table,id);
  alert("✓ Gambar berhasil dihapus.");
  media();
 }catch(e){alert("Gagal menghapus gambar: "+(e?.message||e))}
}

async function saveMediaDescription(id){
 try{
  const el=$("mediaDesc_"+id);
  const description=el?.value?.trim()||"";
  const r=await sb.from("media_assets").update({description,updated_at:new Date().toISOString()}).eq("id",id);
  if(r.error)throw r.error;
  alert("✓ Deskripsi berhasil disimpan.");
  media();
 }catch(e){alert("Gagal menyimpan deskripsi: "+(e?.message||e))}
}

async function replaceMedia(id){
 const input=$("mediaFile_"+id),file=input?.files?.[0]; if(!file)return;
 if(!getImageMime(file))return alert("File harus berupa gambar.");
 if(file.size>8*1024*1024)return alert("Ukuran maksimal 8 MB.");
 try{
  const {data:{session}}=await sb.auth.getSession(); if(!session)throw new Error("Sesi admin sudah berakhir.");
  const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
  const path="media/"+id+"-"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
  const up=await sb.storage.from("site-media").upload(path,file,{cacheControl:"31536000",upsert:false,contentType:getImageMime(file)});
  if(up.error)throw up.error;
  const url=sb.storage.from("site-media").getPublicUrl(path).data.publicUrl;
  const r=await sb.from("media_assets").update({image_url:url,updated_at:new Date().toISOString()}).eq("id",id);
  if(r.error)throw r.error;
  alert("✓ Gambar berhasil diganti.");
  media();
 }catch(e){alert("Gagal mengganti gambar: "+(e?.message||e))}
}
async function resetMedia(id){
 if(!confirm("Kembalikan gambar bawaan website?"))return;
 try{const r=await sb.from("media_assets").update({image_url:null,updated_at:new Date().toISOString()}).eq("id",id);if(r.error)throw r.error;media()}catch(e){alert(e.message)}
}



async function music(){
 const a=(await rows("media_assets","sort_order")).find(x=>x.slot_key==="background_music");
 if(!a)throw new Error("Slot lagu belum tersedia di database.");
 const current=esc(a.image_url||"Peaceful Rest.mp3");
 const fileName=(a.image_url||"Peaceful Rest.mp3").split("/").pop().split("?")[0];
 shell("Lagu Website","<div class='card form'><div class='section-head'><div><h3>Musik Latar Website</h3><p class='muted'>Unggah lagu MP3 baru untuk mengganti musik latar website.</p></div></div><div class='notice'><strong>Lagu aktif</strong><p id='activeMusicName' style='overflow-wrap:anywhere'>"+esc(decodeURIComponent(fileName))+"</p><audio id='activeMusicPreview' controls preload='metadata' src='"+current+"' style='display:block;width:100%;margin-top:10px'></audio></div><label>Pilih file lagu baru (MP3)<input id='musicFile' type='file' accept='.mp3,audio/mpeg,audio/mp3' onchange='previewMusicFile()'><span class='muted'>Pilih file MP3 dari HP atau komputer. Maksimal 20 MB.</span></label><div id='newMusicPreviewWrap' style='display:none'><strong>Pratinjau lagu baru</strong><p id='newMusicName' class='muted'></p><audio id='newMusicPreview' controls preload='metadata' style='display:block;width:100%'></audio></div><div class='actions'><button class='primary' id='musicUploadBtn' type='button' onclick='uploadMusic()'>⬆ Upload & Terapkan Lagu</button><button type='button' onclick='music()'>Batal / Muat Ulang</button></div><p id='musicStatus' class='muted' role='status' aria-live='polite'>Setelah upload berhasil, lagu baru langsung menjadi musik latar website.</p></div>");
}
function previewMusicFile(){
 const input=$("musicFile"),file=input?.files?.[0],wrap=$("newMusicPreviewWrap"),audio=$("newMusicPreview"),name=$("newMusicName");
 if(!file){if(wrap)wrap.style.display="none";return;}
 if(!/\.mp3$/i.test(file.name)){alert("Pilih file dengan ekstensi .mp3.");input.value="";wrap.style.display="none";return;}
 if(file.size>20*1024*1024){alert("Ukuran MP3 maksimal 20 MB.");input.value="";wrap.style.display="none";return;}
 if(window.musicPreviewObjectUrl)URL.revokeObjectURL(window.musicPreviewObjectUrl);
 window.musicPreviewObjectUrl=URL.createObjectURL(file);
 name.textContent=file.name+" • "+(file.size/1024/1024).toFixed(2)+" MB";
 audio.src=window.musicPreviewObjectUrl;wrap.style.display="block";
}
async function uploadMusic(){
 const input=$("musicFile"),file=input?.files?.[0],btn=$("musicUploadBtn"),status=$("musicStatus");
 if(!file)return alert("Pilih file lagu MP3 terlebih dahulu.");
 if(!/\.mp3$/i.test(file.name))return alert("File harus berformat MP3 (.mp3).");
 if(file.size===0)return alert("File MP3 kosong atau tidak terbaca.");
 if(file.size>20*1024*1024)return alert("Ukuran lagu maksimal 20 MB.");
 if(btn){btn.disabled=true;btn.textContent="Mengunggah…";}
 if(status)status.textContent="Sedang mengunggah file MP3. Jangan tutup halaman ini.";
 let uploadedPath=null;
 try{
  const {data:{session}}=await sb.auth.getSession();
  if(!session)throw new Error("Sesi admin berakhir. Silakan login kembali.");
  const {data:old,error:oldError}=await sb.from("media_assets").select("image_url").eq("slot_key","background_music").single();
  if(oldError)throw oldError;
  uploadedPath="music/"+Date.now()+"-"+crypto.randomUUID()+".mp3";
  const up=await sb.storage.from("site-media").upload(uploadedPath,file,{cacheControl:"0",upsert:false,contentType:"audio/mpeg"});
  if(up.error)throw up.error;
  const url=sb.storage.from("site-media").getPublicUrl(uploadedPath).data.publicUrl;
  const saved=await sb.from("media_assets").update({image_url:url,active:true,updated_at:new Date().toISOString()}).eq("slot_key","background_music").select("id").single();
  if(saved.error)throw saved.error;
  if(!saved.data)throw new Error("Pengaturan lagu tidak ditemukan setelah upload.");
  if(old?.image_url){
   const marker="/storage/v1/object/public/site-media/";
   const pos=old.image_url.indexOf(marker);
   if(pos>=0){const oldPath=decodeURIComponent(old.image_url.slice(pos+marker.length).split("?")[0]);if(oldPath&&oldPath!==uploadedPath)await sb.storage.from("site-media").remove([oldPath]);}
  }
  if(status)status.textContent="Berhasil! Lagu baru sudah diterapkan. Muat ulang website untuk mendengar lagu terbaru.";
  alert("✓ Lagu MP3 berhasil diunggah dan diterapkan ke website.");
  if(window.musicPreviewObjectUrl){URL.revokeObjectURL(window.musicPreviewObjectUrl);window.musicPreviewObjectUrl=null;}
  await music();
 }catch(e){
  if(uploadedPath)await sb.storage.from("site-media").remove([uploadedPath]);
  const detail=[e?.message,e?.statusCode,e?.error].filter(Boolean).join(" • ");
  if(status)status.textContent="Upload gagal: "+(detail||"Kesalahan tidak diketahui");
  alert("Gagal mengganti lagu MP3: "+(detail||e));
  if(btn){btn.disabled=false;btn.textContent="⬆ Upload & Terapkan Lagu";}
 }
}

async function remove(table,id,back){if(!confirm("Hapus data ini?"))return;try{await delRow(table,id);back()}catch(e){alert(e.message)}}
async function pengaturan(){shell("Pengaturan",`<div class="card"><h3>Pengaturan Back Office</h3><p>Backend: Supabase</p><p>Frontend: GitHub Pages</p><button class="danger" onclick="logout()">Keluar</button></div>`)}
async function logout(){await sb.auth.signOut();location.reload()}
async function show(id){const it=items.find(x=>x[0]===id);$("pageTitle").textContent=it?.[1]||"Back Office";document.querySelectorAll(".navitem").forEach(b=>b.classList.toggle("active",b.dataset.id===id));try{if(id==="dashboard")await dashboard();else if(id==="gereja")await gereja();else if(id==="layout")await layout();else if(id==="banner")await banner();else if(id==="slideshow")await slideshow();else if(id==="media")await media();else if(id==="music")await music();else if(id==="jadwal")await jadwal();else if(id==="ministri")await ministri();else if(id==="dokumentasi")await photos();else if(id==="arsip")await photos("Jemaat");else if(id==="kontak")await kontak();else if(id==="harian")await harian();else await pengaturan()}catch(e){shell("Error",`<div class="card"><h3>Gagal memuat data</h3><p>${esc(e.message)}</p></div>`)}}
const navIcons={"dashboard":"⌂","gereja":"◈","layout":"▦","banner":"◉","slideshow":"▣","media":"▧","music":"♫","jadwal":"◷","ministri":"♙","dokumentasi":"▣","arsip":"▤","kontak":"☎","harian":"✦","pengaturan":"⚙"};const nav=$("nav");nav.innerHTML=items.map((x,i)=>`<button class="navitem ${i===0?"active":""}" data-id="${x[0]}"><span class="navicon">${navIcons[x[0]]||"•"}</span><span>${x[1]}</span></button>`).join("");nav.querySelectorAll("button").forEach(b=>b.onclick=()=>show(b.dataset.id));
init();