/* chat.js: mini chat dengan "AI" buatan sendiri (berbasis aturan, tanpa API).
   Setelah tombol "Analisis uang jajanku" ditekan, muncul pilihan pertanyaan
   dan kolom ketik. Jawabannya dihitung dari catatan di browser/aplikasi.
   File ini berdiri sendiri: cukup dipanggil di index.html, tidak mengubah file lain. */
(function(){
"use strict";

var KEY="uang-jajan-v1"; // sama dengan KEY di app.js
var HARI=86400000;

// ---------- Bantuan ----------
function ambil(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")||[]}catch(e){return []}}
function fmt(n){return "Rp"+Math.round(n).toLocaleString("id-ID")}
function tgl(x){return new Date(Math.floor(x.ts||x.id))}
function awalHari(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()}
function persen(n){return Math.round(n)+"%"}

// total pengeluaran dengan waktu dari <= t < sampai
function keluar(items,dari,sampai){
  var s=0;
  items.forEach(function(x){
    if(x.type!=="out")return;
    var t=tgl(x).getTime();
    if(t>=dari&&t<sampai)s+=x.amt;
  });
  return s;
}
function saldo(items){
  var s=0;items.forEach(function(x){s+=x.type==="in"?x.amt:-x.amt});return s;
}
// banyak hari catatan sebelum hari ini (maksimal 14), untuk menghitung rata-rata
function rentang(items,h0){
  if(!items.length)return 0;
  var awal=Infinity;
  items.forEach(function(x){awal=Math.min(awal,awalHari(tgl(x)))});
  return Math.max(0,Math.min(14,Math.round((h0-awal)/HARI)));
}
function kategoriTerbesar(items,dari,sampai){
  var c={},top=null;
  items.forEach(function(x){
    if(x.type!=="out")return;
    var t=tgl(x).getTime();
    if(t>=dari&&t<sampai)c[x.cat]=(c[x.cat]||0)+x.amt;
  });
  Object.keys(c).forEach(function(k){if(!top||c[k]>c[top])top=k});
  return top?{nama:top,jumlah:c[top],semua:c}:null;
}

// ---------- Jawaban ----------
var JAWAB={
  boros:function(items){
    var h0=awalHari(new Date()),hari=keluar(items,h0,h0+HARI),span=rentang(items,h0);
    if(hari===0)return "Hari ini belum ada pengeluaran tercatat. Kalau memang belum jajan, hebat! 👏";
    if(span<1)return "Hari ini kamu mengeluarkan "+fmt(hari)+". Aku belum bisa membandingkan karena belum ada catatan hari-hari sebelumnya.";
    var avg=keluar(items,h0-span*HARI,h0)/span;
    var top=kategoriTerbesar(items,h0,h0+HARI);
    var tambah=top?" Paling besar untuk "+top.nama+" ("+fmt(top.jumlah)+").":"";
    if(avg===0)return "Biasanya kamu hampir tidak jajan, tapi hari ini keluar "+fmt(hari)+"."+tambah;
    var r=hari/avg,selisih=Math.abs(r-1)*100;
    if(r>=1.2)return "Ya, hari ini lebih boros. 😬\nHari ini: "+fmt(hari)+"\nRata-rata "+span+" hari terakhir: "+fmt(avg)+" per hari ("+persen(selisih)+" lebih tinggi)."+tambah;
    if(r<=0.8)return "Tidak, hari ini lebih hemat. 👍\nHari ini: "+fmt(hari)+"\nRata-rata "+span+" hari terakhir: "+fmt(avg)+" per hari ("+persen(selisih)+" lebih rendah).";
    return "Hampir sama seperti biasanya.\nHari ini: "+fmt(hari)+"\nRata-rata "+span+" hari terakhir: "+fmt(avg)+" per hari.";
  },
  minggu:function(items){
    var h0=awalHari(new Date());
    var ini=keluar(items,h0-6*HARI,h0+HARI),lalu=keluar(items,h0-13*HARI,h0-6*HARI);
    if(ini===0&&lalu===0)return "Belum ada pengeluaran tercatat dalam dua minggu terakhir.";
    if(lalu===0)return "7 hari terakhir kamu keluar "+fmt(ini)+". Belum ada catatan minggu sebelumnya untuk dibandingkan.";
    var sel=(ini-lalu)/lalu*100;
    var kata=Math.abs(sel)<5?"hampir sama":(sel>0?"naik "+persen(sel):"turun "+persen(-sel));
    return "7 hari terakhir: "+fmt(ini)+"\n7 hari sebelumnya: "+fmt(lalu)+"\nPengeluaranmu "+kata+(sel>=5?". Coba kurangi sedikit minggu depan. 💪":sel<=-5?". Bagus, pertahankan! 🎉":".");
  },
  cukup:function(items){
    var h0=awalHari(new Date()),s=saldo(items),span=rentang(items,h0);
    if(s<=0)return "Saldomu sudah habis atau minus ("+fmt(s)+"). Tahan dulu pengeluaran baru ya.";
    var avg=span>=1?keluar(items,h0-span*HARI,h0)/span:keluar(items,h0,h0+HARI);
    if(avg<=0)return "Saldomu "+fmt(s)+". Aku belum bisa menghitung karena belum ada pengeluaran untuk dijadikan patokan.";
    var hr=Math.floor(s/avg),tg=new Date(h0+hr*HARI).toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long"});
    return "Saldomu "+fmt(s)+". Dengan jajan sekitar "+fmt(avg)+" per hari, uangmu cukup sekitar "+hr+" hari lagi, sampai kira-kira "+tg+".";
  },
  kategori:function(items){
    var n=new Date(),dari=new Date(n.getFullYear(),n.getMonth(),1).getTime(),sampai=new Date(n.getFullYear(),n.getMonth()+1,1).getTime();
    var k=kategoriTerbesar(items,dari,sampai);
    if(!k)return "Belum ada pengeluaran tercatat bulan ini.";
    var total=0,arr=[];
    Object.keys(k.semua).forEach(function(c){total+=k.semua[c];arr.push(c)});
    arr.sort(function(a,b){return k.semua[b]-k.semua[a]});
    return "Pengeluaran bulan ini paling besar:\n"+arr.slice(0,3).map(function(c,i){
      return (i+1)+". "+c+": "+fmt(k.semua[c])+" ("+persen(k.semua[c]/total*100)+")";
    }).join("\n");
  },
  tabung:function(items){
    var n=new Date(),dari=new Date(n.getFullYear(),n.getMonth(),1).getTime(),sampai=new Date(n.getFullYear(),n.getMonth()+1,1).getTime();
    var masuk=0;
    items.forEach(function(x){var t=tgl(x).getTime();if(x.type==="in"&&t>=dari&&t<sampai)masuk+=x.amt});
    var s=saldo(items);
    if(s<=0)return "Saldomu belum tersisa untuk ditabung. Fokus dulu menahan pengeluaran ya.";
    if(masuk>0)return "Pemasukan bulan ini "+fmt(masuk)+". Kalau menyisihkan 20%, kamu bisa menabung sekitar "+fmt(masuk*0.2)+".\nSaldomu sekarang "+fmt(s)+", jadi itu masih aman.";
    return "Saldomu sekarang "+fmt(s)+". Kalau menyisihkan 20% dari saldo, kamu bisa menabung sekitar "+fmt(s*0.2)+".";
  }
};

var PERTANYAAN=[
  {id:"boros",label:"Hari ini lebih boros?"},
  {id:"minggu",label:"Minggu ini vs minggu lalu"},
  {id:"cukup",label:"Uangku cukup sampai kapan?"},
  {id:"kategori",label:"Paling boros di mana?"},
  {id:"tabung",label:"Berapa yang bisa ditabung?"}
];

// Mengenali pertanyaan yang diketik dari kata kuncinya.
function cocokkan(t){
  t=t.toLowerCase();
  if(/minggu/.test(t))return "minggu";
  if(/cukup|habis|bertahan|sampai kapan/.test(t))return "cukup";
  if(/kategori|terbesar|paling banyak|buat apa|di mana|dimana/.test(t))return "kategori";
  if(/tabung|nabung|simpan/.test(t))return "tabung";
  if(/boros|hemat|hari ini|jajan/.test(t))return "boros";
  return null;
}

// ---------- Tampilan ----------
function $(i){return document.getElementById(i)}
var out=$("aiOut"),ask=$("ask");
if(!out||!ask)return;

var st=document.createElement("style");
st.textContent=
"#chat{display:none;margin-top:14px;border-top:1px solid var(--line);padding-top:12px}"+
"#chat .lbl{font-size:.85rem;color:var(--mute);margin-bottom:8px}"+
"#chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}"+
"#chips button{border:1px solid var(--acc);background:transparent;color:var(--acc);border-radius:99px;padding:7px 12px;font-size:.85rem}"+
"#msgs{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}"+
".bub{max-width:90%;padding:9px 12px;border-radius:14px;font-size:.92rem;line-height:1.45;white-space:pre-wrap}"+
".bub.me{align-self:flex-end;background:var(--acc);color:var(--accfg)}"+
".bub.ai{align-self:flex-start;background:var(--bg);border:1px solid var(--line)}"+
"#chat .inp{display:flex;gap:8px}"+
"#chat .inp input{margin:0;flex:1;min-width:0}"+
"#chat .inp .btn{width:auto;padding:0 16px}";
document.head.appendChild(st);

var panel=document.createElement("div");panel.id="chat";
var lbl=document.createElement("div");lbl.className="lbl";lbl.textContent="Tanya lebih lanjut:";
var chips=document.createElement("div");chips.id="chips";
var msgs=document.createElement("div");msgs.id="msgs";
var row=document.createElement("div");row.className="inp";
var q=document.createElement("input");q.type="text";q.id="q";q.placeholder="Ketik pertanyaanmu…";q.autocomplete="off";
var kirim=document.createElement("button");kirim.type="button";kirim.className="btn";kirim.id="send";kirim.textContent="Kirim";
row.appendChild(q);row.appendChild(kirim);
panel.appendChild(lbl);panel.appendChild(chips);panel.appendChild(msgs);panel.appendChild(row);
out.parentNode.appendChild(panel);

function gelembung(teks,jenis){
  var b=document.createElement("div");b.className="bub "+jenis;b.textContent=teks;
  msgs.appendChild(b);
  if(b.scrollIntoView)b.scrollIntoView({block:"nearest"});
  return b;
}
function tanya(teks,id){
  gelembung(teks,"me");
  var tunggu=gelembung("…","ai");
  setTimeout(function(){
    var items=ambil();
    tunggu.textContent=id&&JAWAB[id]?JAWAB[id](items):
      "Maaf, aku belum paham pertanyaan itu. Coba pilih salah satu tombol di atas, atau tanya soal boros, minggu ini, uang cukup sampai kapan, kategori, atau tabungan.";
  },350);
}
PERTANYAAN.forEach(function(p){
  var b=document.createElement("button");b.type="button";b.textContent=p.label;
  b.onclick=function(){tanya(p.label,p.id)};
  chips.appendChild(b);
});
function kirimTeks(){
  var t=q.value.trim();
  if(!t)return;
  q.value="";
  tanya(t,cocokkan(t));
}
kirim.onclick=kirimTeks;
q.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();kirimTeks()}});

// Tampilkan chat setelah "Analisis uang jajanku" ditekan (kalau sudah ada catatan).
ask.addEventListener("click",function(){
  if(ambil().length)panel.style.display="block";
});
})();
