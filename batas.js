/* batas.js: batas pengeluaran harian + peringatan.
   Bawaan Rp30.000 per hari. Ubah lewat kartu "Batas Pengeluaran Harian".
   File ini berdiri sendiri: cukup dipanggil di index.html setelah app.js. */
(function(){
"use strict";

var KEY_DATA="uang-jajan-v1";       // sama dengan KEY di app.js
var KEY_BATAS="uang-jajan-batas";   // tempat menyimpan batas
var BAWAAN=30000;                   // batas awal sebelum kamu mengubahnya
var HARI=86400000;

function $(i){return document.getElementById(i)}
function fmt(n){return "Rp"+Math.round(n).toLocaleString("id-ID")}
function ambil(){try{return JSON.parse(localStorage.getItem(KEY_DATA)||"[]")||[]}catch(e){return []}}

// Batas tersimpan: angka = aktif, 0 = dimatikan, kosong = pakai bawaan.
function bacaBatas(){
  try{
    var v=localStorage.getItem(KEY_BATAS);
    if(v===null)return BAWAAN;
    var n=parseFloat(v);
    return n>0?n:0;
  }catch(e){return BAWAAN}
}
function simpanBatas(n){try{localStorage.setItem(KEY_BATAS,String(n))}catch(e){}}

// Total pengeluaran hari ini.
function pakaiHariIni(items){
  var n=new Date(),dari=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(),s=0;
  items.forEach(function(x){
    if(x.type!=="out")return;
    var t=Math.floor(x.ts||x.id);
    if(t>=dari&&t<dari+HARI)s+=x.amt;
  });
  return s;
}

// Tingkat: 0 aman, 1 hampir (80% ke atas), 2 melewati batas.
function tingkat(pakai,batas){
  if(!batas)return 0;
  if(pakai>batas)return 2;
  if(pakai>=batas*0.8)return 1;
  return 0;
}

// ---------- Tampilan ----------
var ref=document.querySelector(".card.sum");
if(!ref)return;

var st=document.createElement("style");
st.textContent=
"#limitCard .rowa{display:flex;gap:8px}"+
"#limitCard .rowa input{margin:0;flex:1;min-width:0}"+
"#limitCard .rowa .btn{width:auto;padding:0 16px}"+
"#limitBar{height:12px;background:var(--line);border-radius:99px;overflow:hidden;margin:8px 0}"+
"#limitBar div{height:100%;width:0;border-radius:99px;transition:width .3s,background .3s;background:var(--in)}"+
"#limitBar div.warn{background:#f59e0b}"+
"#limitBar div.over{background:var(--out)}"+
"#limitNote{font-size:.9rem;margin-bottom:10px}"+
"#limitOff{background:none;border:0;color:var(--mute);font-size:.85rem;padding:8px 0 0;text-decoration:underline}"+
"#toast{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translate(-50%,20px);max-width:90%;padding:12px 16px;border-radius:12px;background:var(--card);color:var(--text);border:1px solid var(--line);box-shadow:0 6px 20px rgba(0,0,0,.25);font-size:.92rem;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;z-index:1000}"+
"#toast.show{opacity:1;transform:translate(-50%,0)}";
document.head.appendChild(st);

var card=document.createElement("div");card.className="card";card.id="limitCard";
card.innerHTML=
'<h2>🚦 Batas Pengeluaran Harian</h2>'+
'<div id="limitInfo"></div>'+
'<div id="limitBar"><div></div></div>'+
'<div id="limitNote"></div>'+
'<div class="rowa"><input id="limitIn" type="number" inputmode="numeric" min="0" placeholder="Batas per hari (Rp)">'+
'<button class="btn" id="limitSave" type="button">Simpan</button></div>'+
'<button id="limitOff" type="button">Matikan batas</button>';
ref.parentNode.insertBefore(card,ref.nextSibling);

var toast=document.createElement("div");toast.id="toast";document.body.appendChild(toast);
var toastTimer=null;
function tampilToast(teks){
  toast.textContent=teks;toast.className="show";
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){toast.className=""},3500);
  try{if(navigator.vibrate)navigator.vibrate(200)}catch(e){}
}

var tingkatLama=null; // null = belum pernah dihitung, supaya tidak muncul toast saat aplikasi dibuka

function gambar(){
  var batas=bacaBatas(),pakai=pakaiHariIni(ambil()),lv=tingkat(pakai,batas);
  var info=$("limitInfo"),bar=$("limitBar").firstChild,note=$("limitNote"),off=$("limitOff");
  if(!batas){
    info.textContent="Batas harian sedang dimatikan.";
    bar.style.width="0%";bar.className="";note.textContent="Isi jumlah di bawah lalu Simpan untuk mengaktifkan lagi.";
    off.style.display="none";tingkatLama=0;return;
  }
  off.style.display="";
  info.textContent="Hari ini: "+fmt(pakai)+" dari "+fmt(batas)+" ("+Math.round(pakai/batas*100)+"%)";
  bar.style.width=Math.min(100,pakai/batas*100)+"%";
  bar.className=lv===2?"over":lv===1?"warn":"";
  var sisa=batas-pakai,pesan;
  if(lv===2)pesan="🚨 Melewati batas "+fmt(pakai-batas)+". Tahan dulu jajannya ya!";
  else if(pakai===batas)pesan="⚠️ Pas di batas harian. Jangan jajan lagi hari ini.";
  else if(lv===1)pesan="⚠️ Hampir mencapai batas! Sisa "+fmt(sisa)+" untuk hari ini.";
  else pesan="✅ Aman. Sisa "+fmt(sisa)+" untuk hari ini.";
  note.textContent=pesan;
  // Toast hanya muncul kalau tingkatnya naik (misalnya baru saja menambah jajan)
  if(tingkatLama!==null&&lv>tingkatLama)tampilToast(pesan);
  tingkatLama=lv;
}

$("limitSave").onclick=function(){
  var n=parseFloat($("limitIn").value);
  if(!n||n<=0){$("limitIn").focus();return}
  simpanBatas(n);$("limitIn").value="";
  tingkatLama=null;gambar();
};
$("limitOff").onclick=function(){simpanBatas(0);tingkatLama=null;gambar()};

// app.js membangun ulang #list setiap kali ada perubahan data, jadi kita ikut menggambar ulang.
var list=$("list");
if(list&&window.MutationObserver){
  new MutationObserver(gambar).observe(list,{childList:true});
}
gambar();
})();
