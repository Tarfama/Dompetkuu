/* ai.js: "AI" buatan sendiri berbasis aturan (tanpa API, tanpa server).
   Ubah angka batas atau teks tips di bawah sesuai selera. */

function rp(n) { return "Rp" + Math.round(n).toLocaleString("id-ID") }

// Tips hemat per kategori
var TIPS = { "Makanan": "Coba bawa bekal 2–3 kali seminggu, itu bisa memotong biaya makan cukup banyak.", "Minuman": "Bawa botol minum dari rumah, minuman beli bisa menumpuk tanpa terasa.", "Jajan": "Tetapkan batas jajan harian, lalu berhenti jajan kalau batasnya sudah tercapai.", "Transport": "Untuk jarak dekat, coba jalan kaki atau berangkat bareng teman.", "Pulsa/Kuota": "Manfaatkan wifi sekolah atau rumah, dan pilih paket kuota yang sesuai pemakaian.", "Hiburan": "Pilih hiburan gratis atau patungan dengan teman supaya lebih murah.", "Sekolah": "Bandingkan harga dulu sebelum membeli perlengkapan sekolah.", "Lainnya": "Kategori Lainnya cukup besar. Coba catat lebih rinci supaya kelihatan uangnya bocor ke mana." };

// Menerima daftar transaksi, mengembalikan teks analisis
function analisisKeuangan(items) {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth();
  var cur = items.filter(function (x) { var t = new Date(Math.floor(x.ts || x.id)); return t.getFullYear() === y && t.getMonth() === m });
  var use = cur.length ? cur : items, label = cur.length ? "bulan ini" : "semua catatanmu";
  var ti = 0, to = 0, cats = {};
  use.forEach(function (x) { if (x.type === "in") ti += x.amt; else { to += x.amt; cats[x.cat] = (cats[x.cat] || 0) + x.amt } });
  var saldo = ti - to, L = ["Ringkasan " + label + ":", "• Pemasukan " + rp(ti) + ", pengeluaran " + rp(to) + ", saldo " + rp(saldo) + "."];
  if (to === 0) { L.push("• Belum ada pengeluaran tercatat. Hebat, atau lupa mencatat? 😄"); return L.join("\n") }
  var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a] })[0];
  L.push("• Pengeluaran terbesar: " + top + " (" + rp(cats[top]) + ", " + Math.round(cats[top] / to * 100) + "% dari total).");
  if (cur.length) {
    var dim = new Date(y, m + 1, 0).getDate(), day = now.getDate(), avg = to / day;
    L.push("• Rata-rata jajan " + rp(avg) + " per hari.");
    if (saldo <= 0) L.push("⚠️ Saldo sudah habis atau minus. Tahan dulu pengeluaran baru.");
    else if (day + Math.floor(saldo / avg) < dim) {
      L.push("⚠️ Dengan kecepatan ini, uangmu diperkirakan habis sekitar tanggal " + (day + Math.floor(saldo / avg)) + ".");
      if (dim - day > 0) L.push("• Supaya cukup sampai akhir bulan, batasi sekitar " + rp(saldo / (dim - day)) + " per hari.");
    } else L.push("✅ Dengan kecepatan ini, uangmu cukup sampai akhir bulan.");
  }
  if (ti > 0) {
    var r = to / ti;
    if (r >= 0.9) L.push("• Kamu sudah memakai " + Math.round(r * 100) + "% pemasukan. Coba sisihkan sedikit untuk tabungan.");
    else if (r <= 0.7) L.push("• Baru " + Math.round(r * 100) + "% pemasukan terpakai, bagus! Sisanya bisa ditabung.");
  }
  L.push("💡 Tips: " + (TIPS[top] || TIPS["Lainnya"]));
  return L.join("\n");
}
