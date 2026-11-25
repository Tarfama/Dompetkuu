"use strict";
(function () {
  var KEY = "uang-jajan-v1", type = "out", items = [];
  var CATS = {
    out: ["Makanan", "Minuman", "Jajan", "Transport", "Pulsa/Kuota", "Hiburan", "Sekolah", "Lainnya"],
    in: ["Uang jajan", "Hadiah", "Gaji/Kerja", "Lainnya"]
  };
  var $ = function (i) { return document.getElementById(i) };
  var rp = function (n) { return "Rp" + Math.round(n).toLocaleString("id-ID") };

  function load() { try { items = JSON.parse(localStorage.getItem(KEY) || "[]") || [] } catch (e) { items = [] } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(items)) } catch (e) { } }

  function fillCats() {
    var s = $("cat"); s.textContent = "";
    CATS[type].forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = c; s.appendChild(o) });
  }
  function setType(t) {
    type = t; $("bOut").className = t === "out" ? "on" : ""; $("bIn").className = t === "in" ? "on" : ""; fillCats();
  }

  function short(n) { return n >= 1e6 ? (Math.round(n / 1e5) / 10).toString().replace(".", ",") + "jt" : n >= 1e3 ? Math.round(n / 1e3) + "rb" : String(Math.round(n)) }
  function el(n, a, t) { var e = document.createElementNS("http://www.w3.org/2000/svg", n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e }
  function chart() {
    var now = new Date(), ms = [], i, d;
    for (i = 5; i >= 0; i--) { d = new Date(now.getFullYear(), now.getMonth() - i, 1); ms.push({ y: d.getFullYear(), m: d.getMonth(), i: 0, o: 0, l: d.toLocaleDateString("id-ID", { month: "short" }) }) }
    items.forEach(function (x) { var t = new Date(Math.floor(x.ts || x.id)); ms.forEach(function (b) { if (b.y === t.getFullYear() && b.m === t.getMonth()) { if (x.type === "in") b.i += x.amt; else b.o += x.amt } }) });
    var max = 1; ms.forEach(function (b) { max = Math.max(max, b.i, b.o) });
    var svg = el("svg", { viewBox: "0 0 320 155", role: "img", "aria-label": "Grafik pemasukan dan pengeluaran per bulan" });
    svg.appendChild(el("line", { x1: 0, y1: 130, x2: 320, y2: 130 }));
    ms.forEach(function (b, g) {
      var gx = g * 53.3;
      [[b.i, "bi", gx + 6], [b.o, "bo", gx + 26]].forEach(function (p) {
        if (p[0] <= 0) return;
        var h = Math.max(2, p[0] / max * 100);
        svg.appendChild(el("rect", { x: p[2], y: 130 - h, width: 18, height: h, rx: 3, "class": p[1] }));
        svg.appendChild(el("text", { x: p[2] + 9, y: 130 - h - 3, "text-anchor": "middle" }, short(p[0])));
      });
      svg.appendChild(el("text", { x: gx + 26, y: 146, "text-anchor": "middle" }, b.l));
    });
    var c = $("chart"); c.textContent = ""; c.appendChild(svg);
  }
  var LIMIT = 5, showAll = false; // tampilkan 5 terbaru dulu
  function render() {
    var ti = 0, to = 0;
    items.forEach(function (x) { if (x.type === "in") ti += x.amt; else to += x.amt });
    $("tin").textContent = rp(ti); $("tout").textContent = rp(to);
    $("saldo").textContent = rp(ti - to); chart(); renderGoal(ti - to);
    var l = $("list"); l.textContent = "";
    if (!items.length) { var e = document.createElement("div"); e.className = "empty"; e.textContent = "Belum ada catatan."; l.appendChild(e); return }
    var all = items.slice().reverse(), shown = showAll ? all : all.slice(0, LIMIT);
    shown.forEach(function (x) {
      var r = document.createElement("div"); r.className = "row";
      var t = document.createElement("div"); t.className = "t";
      var a = document.createElement("div"); a.textContent = x.cat + (x.note ? " · " + x.note : "");
      var s = document.createElement("small"); s.textContent = x.date;
      t.appendChild(a); t.appendChild(s);
      var m = document.createElement("b"); m.className = x.type === "in" ? "in" : "out";
      m.textContent = (x.type === "in" ? "+" : "−") + rp(x.amt);
      var d = document.createElement("button"); d.className = "x"; d.type = "button"; d.textContent = "✕"; d.setAttribute("aria-label", "Hapus");
      d.onclick = function () { items = items.filter(function (i) { return i.id !== x.id }); save(); render() };
      r.appendChild(t); r.appendChild(m); r.appendChild(d); l.appendChild(r);
    });
    if (all.length > LIMIT) {
      var more = document.createElement("button");
      more.type = "button"; more.className = "more";
      more.textContent = showAll ? "Tampilkan lebih sedikit" : "Lihat semua (" + all.length + ")";
      more.onclick = function () { showAll = !showAll; render() };
      l.appendChild(more);
    }
  }

  $("bOut").onclick = function () { setType("out") };
  $("bIn").onclick = function () { setType("in") };
  $("add").onclick = function () {
    var a = parseFloat($("amt").value);
    if (!a || a <= 0) { $("amt").focus(); return }
    items.push({
      id: Date.now() + Math.random(), ts: Date.now(), type: type, amt: a, cat: $("cat").value, note: $("note").value.trim(),
      date: new Date().toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })
    });
    $("amt").value = ""; $("note").value = ""; catManual = false; $("hint").textContent = ""; save(); render();
  };

  // Target menabung
  var GKEY = "uang-jajan-target", goal = { name: "", amt: 0 };
  function loadGoal() { try { goal = JSON.parse(localStorage.getItem(GKEY)) || goal } catch (e) { } }
  function saveGoal() { try { localStorage.setItem(GKEY, JSON.stringify(goal)) } catch (e) { } }
  function renderGoal(saldo) {
    var info = $("goalInfo"), bar = $("goalBar");
    if (!goal.amt) { info.textContent = "Belum ada target. Isi di bawah ya."; bar.style.width = "0%"; return }
    var pct = Math.max(0, Math.min(100, saldo / goal.amt * 100));
    bar.style.width = pct + "%";
    info.textContent = goal.name + ": " + rp(Math.max(0, saldo)) + " dari " + rp(goal.amt) + " (" + Math.round(pct) + "%)" + (saldo >= goal.amt ? " 🎉 Tercapai!" : " · kurang " + rp(goal.amt - saldo));
  }
  $("goalSave").onclick = function () {
    var n = parseFloat($("goalAmt").value);
    if (!n || n <= 0) { $("goalAmt").focus(); return }
    goal = { name: $("goalName").value.trim() || "Target", amt: n };
    saveGoal(); $("goalAmt").value = ""; $("goalName").value = ""; render();
  };

  // Kategori otomatis (machine learning, lihat ml.js)
  var catManual = false;
  function suggest() {
    var h = $("hint"), note = $("note").value.trim();
    h.textContent = "";
    if (catManual || !note) return;
    var r = kategoriOtomatis(items, type, note);
    if (r && CATS[type].indexOf(r.label) > -1) {
      $("cat").value = r.label;
      h.textContent = "🤖 Kategori ditebak: " + r.label + " (" + Math.round(r.conf * 100) + "% yakin)";
    }
  }
  $("note").addEventListener("input", suggest);
  $("cat").addEventListener("change", function () { catManual = true; $("hint").textContent = "" });
  $("bOut").addEventListener("click", function () { catManual = false; suggest() });
  $("bIn").addEventListener("click", function () { catManual = false; suggest() });

  $("ask").onclick = function () {
    var out = $("aiOut");
    if (!items.length) { out.textContent = "Catat dulu beberapa transaksi ya, baru aku bisa analisis."; return }
    out.textContent = analisisKeuangan(items);
  };

  load(); loadGoal(); fillCats(); render();
})();

// Daftarkan service worker (hanya jalan di alamat https atau localhost)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () { }) });
}
