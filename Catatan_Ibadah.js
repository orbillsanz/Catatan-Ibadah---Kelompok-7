$(function () {
  const $utama = $("#checklist > .checklist input[type='checkbox']");
  const $semua = $(".check-row input[type='checkbox']");
  const $waktu = $("select.waktu");
  function tgl(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  const hariIni = tgl(new Date());
  $("#tanggal-hari-ini").text(new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));

  // ---- Simpan & muat status centang ----
  function simpan() {
    const status = $semua.map(function () { return this.checked; }).get();
    localStorage.setItem("ibadah-" + hariIni, JSON.stringify(status));
    localStorage.setItem("waktu-" + hariIni, JSON.stringify($waktu.map(function () { return this.value; }).get()));
  }
  function muat() {
    const data = JSON.parse(localStorage.getItem("ibadah-" + hariIni) || "[]");
    $semua.each(function (i) { this.checked = !!data[i]; });
    const w = JSON.parse(localStorage.getItem("waktu-" + hariIni) || "[]");
    $waktu.each(function (i) { this.value = w[i] || "tepat"; });
  }

  // ---- Update tampilan ----
  function update() {
    const total = $utama.length;
    const selesai = $utama.filter(":checked").length;

    $("#progress-text").text(selesai + " / " + total + " selesai");
    $("#progress-bar").animate({ width: (selesai / total * 100) + "%" }, 300);

    let pesan = "Mulai dari satu ibadah.";
    if (selesai === total) pesan = "MasyaAllah! Semua ibadah hari ini selesai.";
    else if (selesai > 0) pesan = "Alhamdulillah, " + selesai + " ibadah telah selesai.";
    $("#progress-caption").fadeOut(150, function () {
      $(this).text(pesan).fadeIn(150);
    });

    // label Belum / Sudah
    $semua.each(function () {
      $(this).siblings("small").text(this.checked ? "Sudah" : "Belum");
    });

    $("#sunnah-count").text($(".sunnah-list input:checked").length + " / " + $(".sunnah-list input").length);
    kalender();
    hitungStreak(selesai === total);
  }

  // ---- Streak & lencana ----
  const LENCANA = [[3, "Langkah awal"], [7, "Sepekan"], [14, "Dua pekan"], [30, "Sebulan penuh"], [100, "Seratus hari"]];
  function hitungStreak(lengkap) {
    let streak = parseInt(localStorage.getItem("streak") || "0");
    const terakhir = localStorage.getItem("streak-terakhir");
    const kemarin = tgl(new Date(Date.now() - 864e5));
    if (terakhir && terakhir !== hariIni && terakhir !== kemarin) { streak = 0; localStorage.setItem("streak", 0); }
    if (lengkap && terakhir !== hariIni) {
      streak = (terakhir === kemarin) ? streak + 1 : 1;
      localStorage.setItem("streak", streak);
      localStorage.setItem("streak-terakhir", hariIni);
    }
    const terbaik = Math.max(streak, parseInt(localStorage.getItem("streak-terbaik") || "0"));
    localStorage.setItem("streak-terbaik", terbaik);
    const buka = LENCANA.filter(function (l) { return terbaik >= l[0]; });
    const lama = parseInt(localStorage.getItem("lencana-jumlah") || "-1");
    localStorage.setItem("lencana-jumlah", buka.length);
    let pesan = streak === 0 ? "Mulai konsisten beribadah hari ini!" : "Barakallah, pertahankan konsistensimu!";
    if (lama >= 0 && buka.length > lama) pesan = "Lencana baru terbuka: " + buka[buka.length - 1][1] + "!";
    $("#streak-count").text(streak);
    $("#streak-message").text(pesan);
    $("#streak-terbaik").text("Terbaik: " + terbaik + " hari");
    $("#lencana").html(LENCANA.map(function (l) {
      return "<li class='" + (terbaik >= l[0] ? "buka" : "") + "'><b>" + l[0] + "</b><span>" + l[1] + "</span></li>";
    }).join(""));
    const next = LENCANA.find(function (l) { return terbaik < l[0]; });
    $("#lencana-info").text(next ? "Lencana berikutnya: " + next[1] + ", " + (next[0] - terbaik) + " hari lagi." : "Semua lencana sudah terbuka. MasyaAllah!");
  }

  // ---- Mode Ramadhan on/off ----
  $("#toggle-ramadhan").on("click", function () {
    $("#ramadhan .ramadhan-list").slideToggle(300);
  });

  // ---- Smooth scroll ----
  $("a.button[href^='#']").on("click", function (e) {
    e.preventDefault();
    $("html, body").animate({ scrollTop: $($(this).attr("href")).offset().top - 20 }, 500);
  });

  // ---- Kalender ----
  const bulanTampil = new Date(); bulanTampil.setDate(1);
  function kalender() {
    const th = bulanTampil.getFullYear(), bl = bulanTampil.getMonth();
    const awal = (new Date(th, bl, 1).getDay() + 6) % 7; // Senin = 0
    const jml = new Date(th, bl + 1, 0).getDate();
    let html = "", lengkap = 0, wk = { awal: 0, tepat: 0, telat: 0 };
    for (let i = 0; i < awal; i++) html += "<span></span>";
    for (let d = 1; d <= jml; d++) {
      const key = tgl(new Date(th, bl, d));
      const data = JSON.parse(localStorage.getItem("ibadah-" + key) || "[]");
      const n = data.slice(0, 5).filter(Boolean).length;
      if (n === 5) lengkap++;
      const w = JSON.parse(localStorage.getItem("waktu-" + key) || "[]");
      let telat = false;
      data.slice(0, 5).forEach(function (c, i) { if (c) { const v = w[i] || "tepat"; wk[v]++; if (v === "telat") telat = true; } });
      html += "<span class='kal-hari lv" + n + (telat ? " telat" : "") + (key === hariIni ? " hari-ini" : "") + "' title='" + n + " / 5 salat" + (telat ? ", ada yang terlambat" : "") + "'>" + d + "</span>";
    }
    $("#kal-judul").text(bulanTampil.toLocaleDateString("id-ID", { month: "long", year: "numeric" }));
    $("#kal-grid").html(html);
    $("#kal-ringkas").text(lengkap + " hari lengkap. Awal waktu " + wk.awal + ", tepat waktu " + wk.tepat + ", terlambat " + wk.telat + ". Titik merah menandai hari dengan salat terlambat.");
  }
  $("#kal-prev").on("click", function () { bulanTampil.setMonth(bulanTampil.getMonth() - 1); kalender(); });
  $("#kal-next").on("click", function () { bulanTampil.setMonth(bulanTampil.getMonth() + 1); kalender(); });

  // ---- Tracker Al-Qur'an ----
  function qGet() { return Object.assign({ target: 5, halaman: 0, khatam: 0, log: {} }, JSON.parse(localStorage.getItem("quran") || "{}")); }
  function qSet(q) { localStorage.setItem("quran", JSON.stringify(q)); quran(); }
  function quran() {
    const q = qGet(), hari = q.log[hariIni] || 0;
    $("#q-hari").text(hari + " / " + q.target + " halaman hari ini");
    $("#q-bar").css("width", Math.min(100, hari / q.target * 100) + "%");
    $("#q-bar2").css("width", (q.halaman / 604 * 100) + "%");
    $("#q-target").val(q.target);
    $("#q-halaman").val(q.halaman);
    const juz = q.halaman ? Math.min(30, Math.ceil(q.halaman / 20)) : 0;
    $("#q-total").text("Halaman " + q.halaman + " dari 604, Juz " + juz + ". Khatam: " + q.khatam + " kali.");
    $("#q-estimasi").text("Dengan target ini, khatam sekitar " + Math.ceil((604 - q.halaman) / q.target) + " hari lagi.");
  }
  $(".q-tambah").on("click", function () {
    const q = qGet(), n = +$(this).data("n");
    q.log[hariIni] = (q.log[hariIni] || 0) + n;
    q.halaman += n;
    if (q.halaman >= 604) { q.halaman -= 604; q.khatam++; }
    qSet(q);
  });
  $("#q-undo").on("click", function () {
    const q = qGet();
    q.halaman = Math.max(0, q.halaman - (q.log[hariIni] || 0));
    q.log[hariIni] = 0;
    qSet(q);
  });
  $("#q-target").on("change", function () { const q = qGet(); q.target = Math.min(100, Math.max(1, +this.value || 5)); qSet(q); });
  $("#q-halaman").on("change", function () { const q = qGet(); q.halaman = Math.min(604, Math.max(0, +this.value || 0)); qSet(q); });

  // ---- Puasa: sunnah & qadha ----
  const NAMA_H = ["Muharram", "Safar", "Rabiulawal", "Rabiulakhir", "Jumadilawal", "Jumadilakhir", "Rajab", "Syaban", "Ramadhan", "Syawal", "Zulkaidah", "Zulhijah"];
  const HJ = new Intl.DateTimeFormat("id-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" });
  function hijri(d) {
    const o = {};
    HJ.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return { d: parseInt(o.day), m: parseInt(o.month), y: parseInt(o.year || o.relatedYear) };
  }
  const SUNNAH = [
    ["Puasa Senin / Kamis", function (g) { return g === 1 || g === 4; }],
    ["Ayyamul Bidh (13-15 Hijriah)", function (g, h) { return h.d >= 13 && h.d <= 15; }],
    ["Puasa Asyura (10 Muharram)", function (g, h) { return h.m === 1 && h.d === 10; }],
    ["Puasa Arafah (9 Zulhijah)", function (g, h) { return h.m === 12 && h.d === 9; }]
  ];
  function puasa() {
    const now = new Date(); now.setHours(12, 0, 0, 0);
    const hh = hijri(now);
    $("#hijri-hari-ini").text("Hari ini: " + hh.d + " " + NAMA_H[hh.m - 1] + " " + hh.y + " H");
    $("#sunnah-terdekat").html(SUNNAH.map(function (s) {
      for (let i = 0; i < 400; i++) {
        const t = new Date(now.getTime() + i * 864e5);
        if (s[1](t.getDay(), hijri(t))) {
          const ket = i === 0 ? "Hari ini" : t.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" }) + " (" + i + " hari lagi)";
          return "<div class='schedule-row'><span>" + s[0] + "</span><strong>" + ket + "</strong></div>";
        }
      }
      return "";
    }).join(""));
  }
  function qdGet() { return Object.assign({ total: 0, sisa: 0, log: {} }, JSON.parse(localStorage.getItem("qadha") || "{}")); }
  function qdSet(q) { localStorage.setItem("qadha", JSON.stringify(q)); qadha(); }
  function qadha() {
    const q = qdGet(), bayar = q.total - q.sisa;
    $("#qd-sisa").text(q.sisa + " hari tersisa");
    $("#qd-bar").css("width", (q.total ? bayar / q.total * 100 : 0) + "%");
    $("#qd-total").val(q.total);
    $("#qd-sisa-input").val(q.sisa);
    $("#qd-info").text(q.total ? bayar + " dari " + q.total + " hari sudah dibayar." + (q.sisa === 0 ? " Alhamdulillah, hutang puasa lunas." : "") : "Isi total hutang puasamu untuk mulai mencatat.");
    $("#qd-bayar").prop("disabled", q.sisa <= 0 || !!q.log[hariIni]);
    $("#qd-batal").prop("disabled", !q.log[hariIni]);
  }
  $("#qd-bayar").on("click", function () { const q = qdGet(); if (q.sisa > 0 && !q.log[hariIni]) { q.sisa--; q.log[hariIni] = true; qdSet(q); } });
  $("#qd-batal").on("click", function () { const q = qdGet(); if (q.log[hariIni]) { q.sisa++; delete q.log[hariIni]; qdSet(q); } });
  $("#qd-total").on("change", function () {
    const q = qdGet(), baru = Math.min(60, Math.max(0, +this.value || 0));
    q.sisa = Math.max(0, q.sisa + baru - q.total); q.total = baru; qdSet(q);
  });
  $("#qd-sisa-input").on("change", function () {
    const q = qdGet(); q.sisa = Math.min(60, Math.max(0, +this.value || 0));
    if (q.sisa > q.total) q.total = q.sisa;
    qdSet(q);
  });
  const jam = new Date().getHours();
  let tabDzikir = jam < 10 ? "pagi" : (jam >= 15 && jam < 20 ? "petang" : "salat");
  function dzikir() {
    const cnt = JSON.parse(localStorage.getItem("dzikir-" + hariIni) || "{}");
    $(".tab-baris button").each(function () { $(this).toggleClass("aktif", $(this).data("tab") === tabDzikir); });
    $("#dzikir-list").html(DZIKIR[tabDzikir].map(function (d, i) {
      const k = tabDzikir + i, c = cnt[k] || 0, ok = c >= d.n;
      return "<div class='dz-item" + (ok ? " selesai" : "") + "'>" + (d.j ? "<strong>" + d.j + "</strong>" : "") +
        "<p class='dz-ar' lang='ar' dir='rtl'>" + d.ar + "</p><p class='dz-lt'>" + d.lt + "</p><p class='dz-id'>" + d.id + "</p>" +
        "<button type='button' class='dz-hitung' data-k='" + k + "' data-n='" + d.n + "'>" + (ok ? "Selesai " : "Baca ") + c + " / " + d.n + "</button></div>";
    }).join(""));
  }
  $(".tab-baris button").on("click", function () { tabDzikir = $(this).data("tab"); dzikir(); });
  $("#dzikir-list").on("click", ".dz-hitung", function () {
    const cnt = JSON.parse(localStorage.getItem("dzikir-" + hariIni) || "{}");
    const k = $(this).data("k"), n = +$(this).data("n");
    cnt[k] = (cnt[k] || 0) >= n ? 0 : (cnt[k] || 0) + 1;
    localStorage.setItem("dzikir-" + hariIni, JSON.stringify(cnt));
    dzikir();
  });

  // ---- Event centang ----
  $semua.on("change", function () { simpan(); update(); });
  $waktu.on("change", function () { simpan(); kalender(); });

  muat();
  update();
  quran();
  qadha();
  puasa();
  dzikir();
});

// ---- Notifikasi ----
function tampilNotif(judul, isi) {
  if (navigator.serviceWorker && navigator.serviceWorker.ready) {
    navigator.serviceWorker.ready.then(function (r) { r.showNotification(judul, { body: isi, icon: "icon-192.png" }); })
      .catch(function () { new Notification(judul, { body: isi }); });
  } else { new Notification(judul, { body: isi }); }
}
function aktifkanNotifikasi() {
  if (!("Notification" in window)) {
    $("#notification-status").text("Browser tidak mendukung notifikasi.");
    return;
  }
  Notification.requestPermission().then(function (izin) {
    if (izin === "granted") {
      $("#notification-status").text(PESAN_NOTIF);
      tampilNotif("Catatan Ibadah", "Pengingat salat sudah aktif!");
    } else {
      $("#notification-status").text("Izin notifikasi ditolak. Aktifkan lewat pengaturan situs di browser.");
    }
  });
}
const PESAN_NOTIF = "Notifikasi aktif. Pengingat muncul saat waktu salat tiba, selama halaman atau aplikasi terbuka.";
function cekNotifSalat() {
  if (!jadwalT || !("Notification" in window) || Notification.permission !== "granted") return;
  const now = new Date(), hm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  URUT.forEach(function (u) {
    if (String(jadwalT[u[0]]).slice(0, 5) !== hm) return;
    const key = "notif-" + now.toLocaleDateString("sv-SE") + u[0];
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    tampilNotif("Waktu salat " + u[1], "Sudah masuk waktu " + u[1] + ". Jangan lupa centang di catatanmu.");
  });
}

// ---- Lokasi, jadwal & kiblat ----
const ZONA = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" };
function lokasi() {
  return { kota: localStorage.getItem("kota") || "Salatiga", negara: localStorage.getItem("negara") || "Indonesia" };
}

function tampilkanJadwal(t, sumber, zona) {
  jadwalT = t;
  const z = zona ? " " + zona : "";
  $("#jadwal-subuh").text(t.Fajr + z);
  $("#jadwal-dzuhur").text(t.Dhuhr + z);
  $("#jadwal-ashar").text(t.Asr + z);
  $("#jadwal-maghrib").text(t.Maghrib + z);
  $("#jadwal-isya").text(t.Isha + z);
  $("#jadwal-status").text(sumber);
  hitungMundur();
}

function kiblat(lat, lng) {
  lat = parseFloat(lat); lng = parseFloat(lng);
  if (isNaN(lat) || isNaN(lng)) { $("#kiblat-teks").text("Arah kiblat belum tersedia."); return; }
  const r = Math.PI / 180, p1 = lat * r, p2 = 21.4225 * r, dl = (39.8262 - lng) * r;
  const d = (Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / r + 360) % 360;
  const arah = ["Utara", "Timur Laut", "Timur", "Tenggara", "Selatan", "Barat Daya", "Barat", "Barat Laut"][Math.round(d / 45) % 8];
  $("#kiblat-jarum").css("transform", "rotate(" + d + "deg)");
  $("#kiblat-teks").text("Arah kiblat " + Math.round(d) + "° dari utara (" + arah + "). Panah menunjuk kiblat jika bagian atas ponsel menghadap utara.");
}

function muatJadwalSalat() {
  const L = lokasi(), key = "jadwal-" + L.kota.toLowerCase() + "-" + L.negara.toLowerCase();
  $("#in-kota").val(L.kota);
  $("#in-negara").val(L.negara);
  $("#jadwal-status").text("Memuat jadwal…");
  const params = { city: L.kota, country: L.negara };
  if (L.negara.toLowerCase() === "indonesia") params.method = 20; // 20 = Kemenag RI

  $.ajax({ url: "https://api.aladhan.com/v1/timingsByCity", method: "GET", dataType: "json", timeout: 8000, data: params })
  .done(function (res) {
    const m = res.data.meta || {};
    const c = { t: res.data.timings, lat: m.latitude, lng: m.longitude, zona: ZONA[m.timezone] || "" };
    localStorage.setItem(key, JSON.stringify(c));
    tampilkanJadwal(c.t, "Jadwal untuk " + L.kota + " (diperbarui online)", c.zona);
    kiblat(c.lat, c.lng);
  })
  .fail(function () {
    const c = JSON.parse(localStorage.getItem(key) || "null");
    if (c) {
      tampilkanJadwal(c.t, "Offline: memakai jadwal terakhir yang tersimpan", c.zona);
      kiblat(c.lat, c.lng);
    } else {
      $("#jadwal-status").text("Gagal memuat jadwal untuk " + L.kota + ". Periksa nama kota dan koneksi internet.");
      $("#kiblat-teks").text("Arah kiblat belum tersedia.");
    }
  });
}

$(document).ready(function () {
  muatJadwalSalat();

  $("#form-kota").on("submit", function (e) {
    e.preventDefault();
    localStorage.setItem("kota", $.trim($("#in-kota").val()) || "Salatiga");
    localStorage.setItem("negara", $.trim($("#in-negara").val()) || "Indonesia");
    muatJadwalSalat();
  });

  if ("Notification" in window && Notification.permission === "granted") $("#notification-status").text(PESAN_NOTIF);

  // Ekspor / impor
  $("#btn-ekspor").on("click", function () {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); data[k] = localStorage.getItem(k); }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "catatan-ibadah-" + new Date().toLocaleDateString("sv-SE") + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
    $("#cadangan-status").text("Data diekspor. Simpan file ini di tempat aman.");
  });
  $("#btn-impor").on("click", function () { $("#file-impor").trigger("click"); });
  $("#file-impor").on("change", function () {
    const f = this.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = function () {
      try {
        const d = JSON.parse(r.result);
        if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("format");
        Object.keys(d).forEach(function (k) { if (typeof d[k] === "string") localStorage.setItem(k, d[k]); });
        $("#cadangan-status").text("Data berhasil dipulihkan. Memuat ulang…");
        setTimeout(function () { location.reload(); }, 800);
      } catch (err) {
        $("#cadangan-status").text("File tidak valid. Pilih file cadangan .json dari Catatan Ibadah.");
      }
    };
    r.readAsText(f);
  });

  // PWA
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js");
});

// ---- Hitung mundur ke salat berikutnya ----
let jadwalT = null;
const URUT = [["Fajr", "Subuh"], ["Dhuhr", "Dzuhur"], ["Asr", "Ashar"], ["Maghrib", "Maghrib"], ["Isha", "Isya"]];
function hitungMundur() {
  if (!jadwalT) return;
  const now = new Date();
  function waktu(k, tambahHari) {
    const w = new Date(now);
    w.setDate(w.getDate() + tambahHari);
    w.setHours(parseInt(jadwalT[k]), parseInt(String(jadwalT[k]).split(":")[1]), 0, 0);
    return w;
  }
  let pilih = URUT.find(function (u) { return waktu(u[0], 0) > now; });
  const target = pilih ? waktu(pilih[0], 0) : waktu("Fajr", 1);
  if (!pilih) pilih = URUT[0];
  const s = Math.max(0, Math.floor((target - now) / 1000));
  const p = function (v) { return String(v).padStart(2, "0"); };
  $("#hm-nama").text("Menuju " + pilih[1]);
  $("#hm-waktu").text(p(Math.floor(s / 3600)) + ":" + p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60));
  $(".schedule-row").removeClass("next").filter("[data-key='" + pilih[0] + "']").addClass("next");
}
setInterval(function () { hitungMundur(); cekNotifSalat(); }, 1000);