const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "smartEnergyHomeData_v1";
const defaultState = {
  tariff: 415,
  appliances: [
    {id: 1, name: "Lampu LED", power: 15, qty: 7, hours: 10},
    {id: 2, name: "Kipas angin", power: 50, qty: 1, hours: 8},
    {id: 3, name: "Televisi", power: 80, qty: 1, hours: 5},
    {id: 4, name: "Laptop", power: 65, qty: 1, hours: 6},
    {id: 5, name: "Kulkas", power: 100, qty: 1, hours: 12}
  ]
};
let state = loadState();
let toastTimer;
const palette = ["#279766","#77b995","#e5b45e","#6d9bcf","#a58acb","#df8d7c","#8aa6a0"];

function loadState(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(saved && Array.isArray(saved.appliances)) return {...defaultState, ...saved};
  } catch(e) {}
  return structuredClone(defaultState);
}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function energyDay(a){ return a.power * a.qty * a.hours / 1000; }
function totalDaily(){ return state.appliances.reduce((sum,a)=>sum+energyDay(a),0); }
function money(value){ return new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(value); }
function decimal(value,digits=2){ return new Intl.NumberFormat("id-ID",{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value); }
function esc(value){ return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function showToast(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2400); }
function topItem(){ return [...state.appliances].sort((a,b)=>energyDay(b)-energyDay(a))[0] || null; }
function go(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  const names={dashboard:"Dashboard",appliances:"Peralatan Saya",analysis:"Analisis Energi",cost:"Estimasi Biaya",recommendations:"Rekomendasi",assistant:"AI Assistant"};
  $("crumb").textContent=names[page]||"Dashboard";
  $("sidebar").classList.remove("open");
  if(page==="analysis") drawDonut();
  if(page==="dashboard") drawBar();
}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
$("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));

function render(){
  const daily=totalDaily(), monthly=daily*30, cost=monthly*state.tariff, top=topItem();
  $("dailyEnergy").innerHTML=`${decimal(daily)} <small>kWh</small>`;
  $("monthlyEnergy").innerHTML=`${decimal(monthly)} <small>kWh</small>`;
  $("monthlyCost").textContent=money(cost);
  $("applianceCount").innerHTML=`${state.appliances.reduce((s,a)=>s+a.qty,0)} <small>unit</small>`;
  $("analysisDaily").innerHTML=`${decimal(daily)} <small>kWh</small>`;
  $("analysisTop").textContent=top?top.name:"-";
  $("analysisTopShare").textContent=top&&daily>0?`${decimal(energyDay(top)/daily*100,1)}% dari konsumsi harian`:"Belum ada data";
  $("costHero").textContent=money(cost);
  $("costEnergy").innerHTML=`${decimal(monthly)} <small>kWh</small>`;
  $("costTariff").textContent=money(state.tariff);
  $("tariffInput").value=state.tariff;
  $("chatDaily").textContent=`${decimal(daily)} kWh`;
  $("chatMonthlyCost").textContent=money(cost);
  $("chatCount").textContent=state.appliances.reduce((s,a)=>s+a.qty,0);
  $("chatTop").textContent=top?top.name:"-";
  renderTables(); renderInsight(); renderRanking(); renderRecommendations(); drawBar(); drawDonut();
}
function renderTables(){
  const sorted=[...state.appliances].sort((a,b)=>energyDay(b)-energyDay(a));
  const row=a=>`<tr><td><div class="device-cell"><span class="device-icon">ϟ</span>${esc(a.name)}</div></td><td>${decimal(a.power,1)}</td><td>${a.qty}</td><td>${decimal(a.hours,1)} jam</td><td><strong>${decimal(energyDay(a))} kWh</strong></td></tr>`;
  $("dashboardTable").innerHTML=sorted.slice(0,5).map(row).join("")||`<tr><td colspan="5">Belum ada data peralatan.</td></tr>`;
  $("applianceTable").innerHTML=sorted.map(a=>`<tr><td><div class="device-cell"><span class="device-icon">ϟ</span>${esc(a.name)}</div></td><td>${decimal(a.power,1)}</td><td>${a.qty}</td><td>${decimal(a.hours,1)}</td><td><strong>${decimal(energyDay(a))} kWh</strong></td><td><button class="action-btn" data-edit="${a.id}">Edit</button><button class="action-btn delete" data-delete="${a.id}">Hapus</button></td></tr>`).join("");
  $("emptyAppliances").classList.toggle("hidden",state.appliances.length>0);
  $("applianceTable").parentElement.parentElement.classList.toggle("hidden",state.appliances.length===0);
  $("listCount").textContent=`${state.appliances.length} peralatan`;
  $("costTable").innerHTML=sorted.map(a=>{const e=energyDay(a)*30;const share=totalDaily()?energyDay(a)/totalDaily()*100:0;return `<tr><td>${esc(a.name)}</td><td>${decimal(e)} kWh</td><td>${money(e*state.tariff)}</td><td>${decimal(share,1)}%</td></tr>`}).join("")||`<tr><td colspan="4">Belum ada data.</td></tr>`;
  document.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>openModal(Number(b.dataset.edit))));
  document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteAppliance(Number(b.dataset.delete))));
}
function renderInsight(){
  const top=topItem(), daily=totalDaily();
  if(!top){$("topAppliance").innerHTML="<small>Belum ada data</small><strong>Tambahkan peralatan</strong><span>Insight akan muncul setelah data tersedia.</span>";$("dashboardInsight").textContent="Tambahkan data peralatan untuk mendapatkan insight konsumsi energi.";return;}
  $("topAppliance").innerHTML=`<small>Konsumsi terbesar saat ini</small><strong>${esc(top.name)}</strong><span>${decimal(energyDay(top))} kWh per hari · ${daily?decimal(energyDay(top)/daily*100,1):0}% dari total</span>`;
  $("dashboardInsight").textContent=`Periksa durasi penggunaan ${top.name.toLowerCase()}. Peralatan ini memiliki kontribusi energi terbesar berdasarkan data yang dimasukkan.`;
}
function renderRanking(){
  const sorted=[...state.appliances].sort((a,b)=>energyDay(b)-energyDay(a)), max=sorted.length?energyDay(sorted[0]):0;
  $("rankingList").innerHTML=sorted.map((a,i)=>`<div><div class="rank-head"><strong>${i+1}. ${esc(a.name)}</strong><span>${decimal(energyDay(a))} kWh</span></div><div class="progress"><span style="width:${max?energyDay(a)/max*100:0}%"></span></div></div>`).join("")||`<p class="muted">Belum ada data peralatan.</p>`;
}
function renderRecommendations(){
  const list=$("recommendationList"), sorted=[...state.appliances].sort((a,b)=>energyDay(b)-energyDay(a)), daily=totalDaily();
  let recs=[];
  if(!sorted.length){recs=[["＋","Mulai dengan mencatat peralatan","Masukkan nama, daya, jumlah, dan durasi pemakaian peralatan agar sistem dapat menganalisis konsumsi energi."]];}
  else{
    const top=sorted[0], share=daily?energyDay(top)/daily*100:0;
    recs.push(["↗",`Tinjau penggunaan ${top.name}`,`${top.name} menjadi kontributor terbesar dengan konsumsi sekitar ${decimal(energyDay(top))} kWh per hari (${decimal(share,1)}% dari total). Periksa apakah durasi pemakaiannya dapat disesuaikan tanpa mengganggu kebutuhan.`]);
    const long=state.appliances.filter(a=>a.hours>=8).sort((a,b)=>b.hours-a.hours);
    if(long.length) recs.push(["◷","Periksa peralatan dengan durasi panjang",`${long.slice(0,3).map(a=>a.name).join(", ")} digunakan selama 8 jam atau lebih per hari. Pastikan peralatan dimatikan saat tidak diperlukan, jika aman dan sesuai fungsinya.`]);
    const lights=state.appliances.filter(a=>/lampu/i.test(a.name));
    if(lights.length) recs.push(["☼","Optimalkan penggunaan lampu","Manfaatkan cahaya alami pada siang hari dan matikan lampu di ruangan yang tidak digunakan."]);
    recs.push(["✓","Evaluasi data secara berkala","Catat perubahan durasi pemakaian dari waktu ke waktu agar perbandingan konsumsi lebih relevan."]);
  }
  list.innerHTML=recs.map(r=>`<article class="recommend-card"><div class="rec-icon">${r[0]}</div><div><h4>${esc(r[1])}</h4><p>${esc(r[2])}</p></div></article>`).join("");
}
function setupCanvas(canvas){
  const rect=canvas.getBoundingClientRect(), ratio=window.devicePixelRatio||1;
  canvas.width=Math.max(1,rect.width*ratio);canvas.height=Math.max(1,rect.height*ratio);
  const ctx=canvas.getContext("2d");ctx.setTransform(ratio,0,0,ratio,0,0);return {ctx,w:rect.width,h:rect.height};
}
function drawBar(){
  const canvas=$("usageChart");if(!canvas)return;
  const data=[...state.appliances].sort((a,b)=>energyDay(b)-energyDay(a)).slice(0,6);
  $("chartEmpty").classList.toggle("hidden",data.length>0);
  const {ctx,w,h}=setupCanvas(canvas);ctx.clearRect(0,0,w,h);if(!data.length)return;
  const pad={l:38,r:12,t:10,b:42}, cw=w-pad.l-pad.r,ch=h-pad.t-pad.b,max=Math.max(...data.map(a=>energyDay(a)),.1)*1.2;
  ctx.font="10px DM Sans";ctx.textAlign="right";ctx.textBaseline="middle";
  for(let i=0;i<=4;i++){const y=pad.t+ch*i/4;ctx.strokeStyle="#edf1ed";ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillStyle="#98a49b";ctx.fillText((max*(1-i/4)).toFixed(2),pad.l-8,y);}
  const slot=cw/data.length,bw=Math.min(34,slot*.52);
  data.forEach((a,i)=>{const val=energyDay(a),bh=val/max*ch,x=pad.l+i*slot+(slot-bw)/2,y=pad.t+ch-bh;ctx.fillStyle=palette[i%palette.length];roundRect(ctx,x,y,bw,bh,5);ctx.fill();ctx.fillStyle="#77847b";ctx.textAlign="center";ctx.textBaseline="top";ctx.fillText(a.name.length>9?a.name.slice(0,8)+"…":a.name,x+bw/2,pad.t+ch+9);});
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawDonut(){
  const canvas=$("shareChart");if(!canvas)return;
  const data=[...state.appliances].sort((a,b)=>energyDay(b)-energyDay(a)).filter(a=>energyDay(a)>0).slice(0,7),total=data.reduce((s,a)=>s+energyDay(a),0);
  $("shareEmpty").classList.toggle("hidden",data.length>0);
  const {ctx,w,h}=setupCanvas(canvas);ctx.clearRect(0,0,w,h);
  const cx=w/2,cy=h/2,r=Math.min(w,h)*.36,inner=r*.62;
  if(!data.length){$("legend").innerHTML="";return;}
  let angle=-Math.PI/2;
  data.forEach((a,i)=>{const next=angle+energyDay(a)/total*Math.PI*2;ctx.beginPath();ctx.arc(cx,cy,r,angle,next);ctx.arc(cx,cy,inner,next,angle,true);ctx.closePath();ctx.fillStyle=palette[i%palette.length];ctx.fill();angle=next;});
  ctx.fillStyle="#24382c";ctx.font="700 18px Manrope";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(decimal(total),cx,cy-4);ctx.fillStyle="#87938a";ctx.font="10px DM Sans";ctx.fillText("kWh / hari",cx,cy+14);
  $("legend").innerHTML=data.map((a,i)=>`<span><i style="background:${palette[i%palette.length]}"></i>${esc(a.name)}</span>`).join("");
}
function openModal(id=null){
  $("applianceForm").reset();$("editId").value="";
  if(id){const a=state.appliances.find(x=>x.id===id);if(!a)return;$("modalTitle").textContent="Edit Peralatan";$("editId").value=a.id;$("deviceName").value=a.name;$("devicePower").value=a.power;$("deviceQty").value=a.qty;$("deviceHours").value=a.hours;}
  else{$("modalTitle").textContent="Tambah Peralatan";$("deviceQty").value=1;}
  $("applianceModal").classList.remove("hidden");$("deviceName").focus();
}
function closeModal(){$("applianceModal").classList.add("hidden");}
$("openAdd").addEventListener("click",()=>openModal());
$("emptyAdd").addEventListener("click",()=>openModal());
$("closeModal").addEventListener("click",closeModal);$("cancelModal").addEventListener("click",closeModal);
$("applianceModal").addEventListener("click",e=>{if(e.target===$("applianceModal"))closeModal();});
$("applianceForm").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("deviceName").value.trim(),power=Number($("devicePower").value),qty=Number($("deviceQty").value),hours=Number($("deviceHours").value),id=Number($("editId").value);
  if(!name||!Number.isFinite(power)||power<=0||!Number.isInteger(qty)||qty<1||!Number.isFinite(hours)||hours<0||hours>24){showToast("Periksa kembali data yang dimasukkan.");return;}
  if(id){const a=state.appliances.find(x=>x.id===id);Object.assign(a,{name,power,qty,hours});showToast("Data peralatan diperbarui.");}
  else{state.appliances.push({id:Date.now(),name,power,qty,hours});showToast("Peralatan berhasil ditambahkan.");}
  saveState();render();closeModal();
});
function deleteAppliance(id){const a=state.appliances.find(x=>x.id===id);if(!a)return;if(!confirm(`Hapus ${a.name} dari daftar peralatan?`))return;state.appliances=state.appliances.filter(x=>x.id!==id);saveState();render();showToast("Peralatan dihapus.");}
$("saveTariff").addEventListener("click",()=>{const value=Number($("tariffInput").value);if(!Number.isFinite(value)||value<0){showToast("Tarif harus bernilai nol atau lebih.");return;}state.tariff=value;saveState();render();showToast("Tarif listrik berhasil disimpan.");});

function addMessage(text,isUser=false){
  const div=document.createElement("div");div.className=`message ${isUser?"user":"bot"}`;
  const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent=isUser?"K":"✧";
  const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;
  div.append(avatar,bubble);$("chatMessages").append(div);$("chatMessages").scrollTop=$("chatMessages").scrollHeight;
}


function assistantReply(question) {
  const q = question.toLowerCase().trim();

  const daily = totalDaily();
  const monthly = daily * 30;
  const cost = monthly * state.tariff;

  if (!state.appliances.length) {
    return "Belum ada data peralatan. Tambahkan nama, daya, jumlah, dan durasi pemakaian melalui menu Peralatan Saya terlebih dahulu.";
  }

  // Kamus nama dan alias peralatan
  const aliases = {
    "kulkas": ["kulkas", "lemari es", "refrigerator", "fridge"],
    "ac": ["ac", "air conditioner", "pendingin ruangan"],
    "kipas": ["kipas", "kipas angin", "fan"],
    "lampu": ["lampu", "lampu led", "light"],
    "televisi": ["televisi", "tv"],
    "laptop": ["laptop", "notebook"],
    "komputer": ["komputer", "pc", "computer"],
    "rice cooker": ["rice cooker", "penanak nasi", "magic com", "magic com"],
    "mesin cuci": ["mesin cuci", "washing machine"],
    "pompa air": ["pompa air", "pompa"],
    "dispenser": ["dispenser"],
    "setrika": ["setrika", "iron"],
    "water heater": ["water heater", "pemanas air"]
  };

  // Mencari peralatan berdasarkan nama yang disebutkan
  function findAppliance(text) {
    const matches = [];

    for (const appliance of state.appliances) {
      const name = appliance.name.toLowerCase().trim();

      if (
        text.includes(name) ||
        name.split(/\s+/).some(word =>
          word.length > 2 && text.includes(word)
        )
      ) {
        matches.push(appliance);
        continue;
      }

      for (const [category, words] of Object.entries(aliases)) {
        const found = words.some(word => text.includes(word));

        if (
          found &&
          (name.includes(category) ||
           words.some(word => name.includes(word)))
        ) {
          matches.push(appliance);
          break;
        }
      }
    }

    return matches;
  }

  // Rekomendasi berdasarkan jenis perangkat
  function deviceAdvice(name) {
    const n = name.toLowerCase();

    if (/kulkas|lemari es|refrigerator|fridge/.test(n)) {
      return "Pastikan pintu kulkas tertutup rapat, hindari terlalu sering membuka pintu, jangan memasukkan makanan panas, dan atur suhu sesuai kebutuhan. Jangan mematikan kulkas secara rutin karena makanan harus tetap tersimpan pada suhu aman.";
    }

    if (/ac|air conditioner/.test(n)) {
      return "Atur suhu AC pada tingkat nyaman dan efisien, bersihkan filter secara berkala, tutup pintu dan jendela saat AC digunakan, serta gunakan timer jika sesuai kebutuhan.";
    }

    if (/kipas|fan/.test(n)) {
      return "Gunakan kipas sesuai kebutuhan, matikan ketika ruangan tidak digunakan, dan bersihkan baling-baling serta ventilasi secara berkala.";
    }

    if (/lampu|light/.test(n)) {
      return "Manfaatkan cahaya matahari pada siang hari, matikan lampu di ruangan kosong, dan pertimbangkan lampu LED yang sesuai kebutuhan pencahayaan.";
    }

    if (/televisi|tv/.test(n)) {
      return "Matikan televisi ketika tidak ditonton, kurangi waktu penggunaan yang tidak diperlukan, dan gunakan fitur sleep timer jika tersedia.";
    }

    if (/laptop|notebook|komputer|pc/.test(n)) {
      return "Aktifkan mode hemat daya, atur layar agar mati otomatis ketika tidak digunakan, dan hindari membiarkan perangkat tetap menyala tanpa kebutuhan.";
    }

    if (/rice cooker|magic com|penanak nasi/.test(n)) {
      return "Sesuaikan jumlah nasi dengan kebutuhan, gunakan fungsi penghangat seperlunya, dan hindari membiarkan mode penghangat aktif terlalu lama.";
    }

    if (/mesin cuci|washing machine/.test(n)) {
      return "Gunakan mesin cuci dengan muatan sesuai kapasitas, pilih program pencucian sesuai kebutuhan, dan hindari menjalankan mesin untuk muatan yang terlalu sedikit.";
    }

    if (/pompa air|pompa/.test(n)) {
      return "Periksa kemungkinan kebocoran saluran air, gunakan pompa sesuai kebutuhan, dan periksa kondisi pelampung atau sistem kontrol otomatis.";
    }

    if (/dispenser/.test(n)) {
      return "Gunakan fungsi pemanas atau pendingin sesuai kebutuhan dan matikan fungsi yang tidak diperlukan apabila perangkat mendukung pengaturan tersebut.";
    }

    if (/setrika|iron/.test(n)) {
      return "Kelompokkan pakaian agar proses menyetrika lebih efisien dan sesuaikan suhu dengan jenis kain.";
    }

    if (/water heater|pemanas air/.test(n)) {
      return "Atur suhu sesuai kebutuhan, gunakan pemanas hanya saat diperlukan, dan perhatikan isolasi serta kondisi perangkat.";
    }

    return "Evaluasi durasi penggunaan, pastikan perangkat dalam kondisi terawat, dan matikan perangkat ketika tidak digunakan jika aman dan sesuai fungsinya.";
  }

  // 1. Deteksi pertanyaan tentang perangkat tertentu
  const devices = findAppliance(q);

  if (devices.length > 0) {
    const device = devices.sort(
      (a, b) => energyDay(b) - energyDay(a)
    )[0];

    const energy = energyDay(device);
    const monthlyDeviceEnergy = energy * 30;
    const deviceCost = monthlyDeviceEnergy * state.tariff;
    const share = daily > 0 ? energy / daily * 100 : 0;

    // Simulasi pengurangan jam penggunaan
    const hourMatch = q.match(
      /(?:kurangi|mengurangi|dikurangi|hemat|pengurangan)\D{0,30}(\d+(?:[.,]\d+)?)\s*jam/
    );

    if (hourMatch) {
      const reducedHours = Number(
        hourMatch[1].replace(",", ".")
      );

      const actualHours = Math.min(
        reducedHours,
        device.hours
      );

      const saving = (
        device.power *
        device.qty *
        actualHours
      ) / 1000;

      const savingCost = saving * 30 * state.tariff;

      return `SIMULASI PENGHEMATAN ${device.name}

Data perangkat:
- Daya: ${device.power} Watt
- Jumlah: ${device.qty} unit
- Pemakaian: ${device.hours} jam per hari

Jika durasi penggunaan dikurangi ${decimal(actualHours)} jam per hari:

- Energi yang dihemat: ${decimal(saving)} kWh per hari.
- Penghematan bulanan: ${decimal(saving * 30)} kWh.
- Estimasi penghematan biaya: ${money(savingCost)} per bulan.

Catatan: Simulasi ini mengasumsikan daya tetap konstan selama pengurangan waktu. Hasil aktual dapat berbeda, terutama pada perangkat dengan siklus kerja otomatis seperti kulkas dan AC.`;
    }

    return `ANALISIS PERALATAN: ${device.name}

Data berdasarkan input pengguna:
- Daya: ${device.power} Watt.
- Jumlah: ${device.qty} unit.
- Waktu penggunaan: ${device.hours} jam per hari.
- Konsumsi harian: ${decimal(energy)} kWh.
- Konsumsi bulanan: ${decimal(monthlyDeviceEnergy)} kWh.
- Estimasi biaya bulanan: ${money(deviceCost)}.
- Kontribusi terhadap konsumsi rumah: ${decimal(share, 1)}%.

REKOMENDASI PENGHEMATAN:

${deviceAdvice(device.name)}

Total konsumsi rumah saat ini adalah ${decimal(daily)} kWh per hari.

Rekomendasi ini mempertimbangkan jenis perangkat dan data pemakaian yang kamu masukkan.`;
  }

  // 2. Pertanyaan tentang peningkatan konsumsi
  if (/meningkat|kenaikan|melonjak|bertambah/.test(q)) {
    const top = topItem();

    return `Jika konsumsi listrik meningkat, periksa perubahan durasi penggunaan perangkat.

Peralatan dengan konsumsi terbesar saat ini adalah ${top.name}, yaitu ${decimal(energyDay(top))} kWh per hari.

Langkah yang dapat dilakukan:
1. Periksa perangkat dengan konsumsi terbesar.
2. Bandingkan durasi penggunaan dengan kebiasaan sebelumnya.
3. Periksa kondisi perangkat.
4. Kurangi penggunaan yang tidak diperlukan.
5. Pantau kembali konsumsi setelah melakukan penghematan.

Konsumsi rumah saat ini: ${decimal(daily)} kWh per hari.`;
  }

  // 3. Pertanyaan tentang perangkat paling boros
  if (/paling|boros|terbesar|tertinggi/.test(q)) {
    const sorted = [...state.appliances].sort(
      (a, b) => energyDay(b) - energyDay(a)
    );

    return `Urutan peralatan berdasarkan konsumsi energi:

${sorted.slice(0, 5).map((a, i) =>
  `${i + 1}. ${a.name}: ${decimal(energyDay(a))} kWh per hari`
).join("\n")}

Prioritaskan evaluasi pada perangkat dengan kontribusi terbesar.`;
  }

  // 4. Pertanyaan tentang biaya listrik
  if (/biaya|tagihan|rupiah|bayar/.test(q)) {
    return `Estimasi biaya listrik rumah selama 30 hari adalah ${money(cost)}.

Konsumsi bulanan: ${decimal(monthly)} kWh.
Tarif listrik: ${money(state.tariff)} per kWh.

Hasil ini merupakan estimasi berdasarkan data yang dimasukkan.`;
  }

  // 5. Pertanyaan umum tentang penghematan
  if (/hemat|menghemat|penghematan|mengurangi|saran|cara/.test(q)) {
    const top = topItem();

    return `Rekomendasi penghematan energi rumah:

1. Prioritaskan evaluasi ${top.name}, yang menggunakan ${decimal(energyDay(top))} kWh per hari.
2. Kurangi waktu penggunaan perangkat yang tidak diperlukan.
3. Matikan perangkat saat tidak digunakan jika aman.
4. Gunakan peralatan sesuai kebutuhan.
5. Evaluasi konsumsi energi secara berkala.

Total konsumsi saat ini: ${decimal(daily)} kWh per hari.`;
  }

  // 6. Pertanyaan tentang total konsumsi
  if (/total|konsumsi|energi|kwh/.test(q)) {
    return `Total konsumsi listrik adalah ${decimal(daily)} kWh per hari atau ${decimal(monthly)} kWh per bulan.

Jumlah perangkat: ${state.appliances.reduce(
  (sum, a) => sum + a.qty, 0
)} unit.

Estimasi biaya bulanan: ${money(cost)}.`;
  }

  return `Aku belum memahami pertanyaan tersebut.

Aku dapat membantu:
- Menganalisis kulkas, AC, lampu, kipas, dan perangkat lainnya.
- Menghitung konsumsi listrik per perangkat.
- Memberikan rekomendasi penghematan spesifik.
- Menghitung simulasi penghematan dalam kWh dan rupiah.

Contoh: "Bagaimana cara menghemat listrik dari kulkas?"`;
}


$("chatForm").addEventListener("submit",e=>{e.preventDefault();const q=$("chatInput").value.trim();if(!q)return;addMessage(q,true);$("chatInput").value="";setTimeout(()=>addMessage(assistantReply(q)),250);});
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>{$("chatInput").value=b.textContent;$("chatForm").requestSubmit();}));
$("clearChat").addEventListener("click",()=>{$("chatMessages").innerHTML="";addMessage("Percakapan dibersihkan. Ada yang ingin kamu tanyakan tentang penggunaan energi listrik?");});
window.addEventListener("resize",()=>{if($("page-dashboard").classList.contains("active"))drawBar();if($("page-analysis").classList.contains("active"))drawDonut();});
render();
