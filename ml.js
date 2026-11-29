/* ml.js: Machine Learning sederhana, dilatih langsung di browser.
   Metode: Naive Bayes. Idenya, hitung kata apa saja yang sering muncul
   di tiap kategori, lalu tebak kategori dari kata-kata di catatan baru.
   Makin banyak transaksi yang kamu catat, makin pintar tebakannya. */

// 1. Contoh awal supaya model sudah bisa menebak sejak hari pertama.
//    Tambahkan kata-katamu sendiri di sini kalau mau.
var SEED={
  out:{
    "Makanan":["bakso","mie ayam","nasi goreng","nasi padang","geprek","soto","batagor","seblak","roti","sate","kantin","makan siang"],
    "Minuman":["es teh","kopi","boba","jus","susu","air mineral","es jeruk","teh manis","minuman"],
    "Jajan":["ciki","gorengan","permen","coklat","cilok","snack","jajan","es krim","cemilan", "rokok","pod"],
    "Transport":["angkot","ojek","bensin","parkir","bus","kereta","grab","gojek","ongkos"],
    "Pulsa/Kuota":["pulsa","kuota","paket data","token","wifi","internet"],
    "Hiburan":["bioskop","game","topup","top up","nonton","langganan","karaoke","main","figure","Nonton","Topup","Top Up"],
    "Sekolah":["buku","pulpen","fotokopi","fotocopy","seragam","kas kelas","tugas","iuran","pensil"]
  },
  in:{
    "Uang jajan":["uang jajan","dikasih ibu","dikasih ayah","dari ibu","dari ayah","nenek","kakek","mingguan","bulanan"],
    "Hadiah":["hadiah","angpao","ulang tahun","juara","lomba","kado","thr"],
    "Gaji/Kerja":["gaji","kerja","jual","upah","honor","freelance","les"]
  }
};

// 2. Memecah kalimat jadi kata-kata kecil.
function tokens(t){
  return t.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>1});
}

// 3. Latihan: hitung berapa kali tiap kata muncul di tiap kategori.
function latihModel(docs){
  var m={cls:{},vocab:{},total:0};
  docs.forEach(function(d){
    var c=m.cls[d.label]||(m.cls[d.label]={n:0,words:{},count:0});
    c.n++;m.total++;
    tokens(d.text).forEach(function(w){c.words[w]=(c.words[w]||0)+1;c.count++;m.vocab[w]=1});
  });
  return m;
}

// 4. Menebak: skor tiap kategori = seberapa sering kategori itu muncul
//    dikali seberapa cocok kata-katanya. Kategori skor tertinggi menang.
//    ALPHA kecil (smoothing) mencegah kata baru membuat skor jadi nol,
//    tapi tetap membuat kata yang cocok berpengaruh besar.
var ALPHA=0.1;
function tebak(m,text){
  var ws=tokens(text);
  if(!ws.length||!m.total)return null;
  var V=Object.keys(m.vocab).length,labels=Object.keys(m.cls),scores={},known=false;
  labels.forEach(function(l){
    var c=m.cls[l],s=Math.log(c.n/m.total);
    ws.forEach(function(w){
      if(m.vocab[w])known=true;
      s+=Math.log(((c.words[w]||0)+ALPHA)/(c.count+ALPHA*V));
    });
    scores[l]=s;
  });
  if(!known)return null; // semua kata asing, jangan asal menebak
  var max=-Infinity,sum=0,best=null;
  labels.forEach(function(l){max=Math.max(max,scores[l])});
  labels.forEach(function(l){scores[l]=Math.exp(scores[l]-max);sum+=scores[l]});
  labels.forEach(function(l){
    var p=scores[l]/sum;
    if(!best||p>best.conf)best={label:l,conf:p};
  });
  return best; // {label:"Makanan", conf:0.87}
}

// 5. Fungsi yang dipanggil app.js: contoh awal + transaksimu sendiri.
//    Transaksimu dihitung 2x supaya kebiasaanmu lebih berpengaruh.
function kategoriOtomatis(items,type,note){
  var docs=[];
  Object.keys(SEED[type]).forEach(function(l){
    SEED[type][l].forEach(function(t){docs.push({label:l,text:t})});
  });
  items.forEach(function(x){
    if(x.type===type&&x.note){
      docs.push({label:x.cat,text:x.note});
      docs.push({label:x.cat,text:x.note});
    }
  });
  var r=tebak(latihModel(docs),note);
  return r&&r.conf>=0.5?r:null; // di bawah 50% yakin, tidak usah menebak
}
