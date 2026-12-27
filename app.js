// 1. DATA: semua job ada dalam array ini, dan salinannya disimpan dalam browser.
const KUNCI_SIMPANAN = "side-income-job";
let senaraiJob = [];
const SKRIN = { utama: "Side Income", analitik: "Analitik", kalendar: "Kalendar", hutang: "Hutang" };
let paparan = "utama"; // salah satu nama dalam SKRIN
let bulanDipilih = tarikhHariIni().slice(0, 7); // contoh: "2026-12"
let hariDipilih = tarikhHariIni(); // hari yang ditekan dalam kalendar
let idEdit = null; // id job yang sedang diedit; null bermaksud job baru
let idBayar = null; // id job yang sedang direkod bayarannya

// 2. ELEMEN: bahagian HTML yang kita nak baca atau ubah.
const cari = (pemilih) => document.querySelector(pemilih);

const dialog = cari("#dialog-job");
const borang = cari("#borang-job");
const inputNama = cari("#nama");
const inputPelanggan = cari("#pelanggan");
const inputTelefon = cari("#telefon");
const inputTarikh = cari("#tarikh");
const inputSiap = cari("#tarikh-siap");
const inputHarga = cari("#harga");
const inputDibayar = cari("#dibayar");
const inputTarikhBayar = cari("#tarikh-bayar");
const inputDiskaun = cari("#diskaun");
const inputTakBayar = cari("#tak-bayar");
const inputNota = cari("#nota");
const ralat = cari("#ralat");
const dialogBayar = cari("#dialog-bayar");
const borangBayar = cari("#borang-bayar");
const inputBayaran = cari("#bayaran");
const inputTarikhBayaran = cari("#tarikh-bayaran");
const ralatBayar = cari("#ralat-bayar");
const dialogPadam = cari("#dialog-padam");
const ralatPadam = cari("#ralat-padam");
const mesej = cari("#mesej");

// SIMPANAN: localStorage hanya terima teks, jadi array ditukar kepada teks JSON.
function simpanData(senaraiBaru) {
  try {
    localStorage.setItem(KUNCI_SIMPANAN, JSON.stringify(senaraiBaru));
    return true;
  } catch {
    return false;
  }
}

function muatData() {
  let teks = null;
  try {
    teks = localStorage.getItem(KUNCI_SIMPANAN);
    const data = teks === null ? [] : JSON.parse(teks);
    if (!Array.isArray(data)) throw new Error("Data bukan senarai");

    // Job lama mungkin belum ada medan yang ditambah kemudian, jadi lengkapkan dan simpan semula.
    const medanBaru = ["tarikhSiap", "telefon", "tarikhBayar"];
    if (data.some((job) => !job.id || medanBaru.some((medan) => job[medan] === undefined))) {
      const lengkap = data.map((job) => ({
        ...job,
        id: job.id || buatId(),
        tarikhSiap: job.tarikhSiap ?? "",
        telefon: job.telefon ?? "",
        tarikhBayar: job.tarikhBayar ?? "",
      }));
      simpanData(lengkap);
      return lengkap;
    }
    return data;
  } catch {
    // Asingkan data rosak supaya simpanan seterusnya tidak memadamnya.
    if (teks !== null) {
      try {
        localStorage.setItem(KUNCI_SIMPANAN + "-rosak", teks);
      } catch {}
    }
    cari("#amaran").textContent =
      "Rekod lama tak dapat dibaca. Jangan kosongkan data browser sebelum ia disemak.";
    return [];
  }
}

// ID: nama job boleh sama, jadi setiap job perlukan tanda pengenalan sendiri.
function buatId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function cariJob(id) {
  return senaraiJob.find((job) => job.id === id);
}

// Tambah, edit, bayar dan padam semuanya guna fungsi ini.
function tukarSenarai(senaraiBaru, tempatRalat) {
  if (!simpanData(senaraiBaru)) {
    tempatRalat.textContent = "Perubahan tak dapat disimpan. Semak sama ada browser menyekat simpanan, kemudian cuba lagi.";
    return false;
  }
  senaraiJob = senaraiBaru;
  return true;
}

// 3. DUIT: simpan dalam sen, sebab JavaScript kira 0.1 + 0.2 = 0.30000000000000004.
function keSen(teks) {
  return Math.round(Number(teks) * 100);
}

function formatRM(sen) {
  const angka = (sen / 100).toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return "RM" + angka;
}

function kiraBaki(job) {
  return job.harga - job.dibayar - job.diskaun - job.takBayar;
}

// harga = dapat + belum + diskaun + hilang, jadi setiap ringgit ada tempatnya.
// "hilang" hanya untuk duit yang pelanggan memang tak nak bayar.
function kiraJumlah(senarai) {
  const jumlah = { harga: 0, diskaun: 0, dapat: 0, belum: 0, hilang: 0 };
  for (const job of senarai) {
    jumlah.harga += job.harga;
    jumlah.diskaun += job.diskaun;
    jumlah.dapat += job.dibayar;
    jumlah.belum += kiraBaki(job);
    jumlah.hilang += job.takBayar;
  }
  return jumlah;
}

// TELEFON: WhatsApp perlukan kod negara, jadi 012-345 6789 ditukar kepada 60123456789.
// Pulangkan teks kosong kalau nombor itu tak lengkap.
function nomborWhatsApp(telefon) {
  let nombor = telefon.replace(/\D/g, "");
  if (!telefon.trim().startsWith("+")) {
    if (nombor.startsWith("00")) nombor = nombor.slice(2);
    else if (nombor.startsWith("0")) nombor = "6" + nombor;
    else if (nombor.startsWith("1") && nombor.length <= 10) nombor = "60" + nombor;
  }
  return nombor.length >= 10 && nombor.length <= 15 ? nombor : "";
}

// 4. TARIKH DAN BULAN
function keTeksTarikh(tarikh) {
  const bulan = String(tarikh.getMonth() + 1).padStart(2, "0");
  const hari = String(tarikh.getDate()).padStart(2, "0");
  return `${tarikh.getFullYear()}-${bulan}-${hari}`;
}

function tarikhHariIni() {
  return keTeksTarikh(new Date());
}

// Date uruskan pertukaran tahun: bulan selepas Disember 2026 jadi Januari 2027.
function gerakBulan(teksBulan, langkah) {
  const [tahun, bulan] = teksBulan.split("-").map(Number);
  return keTeksTarikh(new Date(tahun, bulan - 1 + langkah, 1)).slice(0, 7);
}

function formatBulan(teksBulan) {
  const nama = [
    "Januari", "Februari", "Mac", "April", "Mei", "Jun",
    "Julai", "Ogos", "September", "Oktober", "November", "Disember",
  ];
  const [tahun, bulan] = teksBulan.split("-").map(Number);
  return `${nama[bulan - 1]} ${tahun}`;
}

function jobDalamBulan(teksBulan) {
  return senaraiJob.filter((job) => job.tarikh.startsWith(teksBulan));
}

function formatTarikh(tarikh) {
  const [tahun, bulan, hari] = tarikh.split("-");
  return `${hari}/${bulan}/${tahun}`;
}

// Tarikh pendek untuk kad job, contoh: "25 Dis 2026".
function formatTarikhPendek(tarikh) {
  const nama = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
  const [tahun, bulan, hari] = tarikh.split("-").map(Number);
  return `${hari} ${nama[bulan - 1]} ${tahun}`;
}

// Bulan dan tahun yang sama tak diulang: "24 - 25 Dis 2026", "28 Nov - 2 Dis 2026".
function formatTarikhJob(job) {
  const mula = formatTarikhPendek(job.tarikh);
  if (!job.tarikhSiap) return "Mula " + mula;
  if (job.tarikhSiap === job.tarikh) return mula;

  const bahagian = mula.split(" ");
  if (job.tarikh.slice(0, 7) === job.tarikhSiap.slice(0, 7)) bahagian.length = 1;
  else if (job.tarikh.slice(0, 4) === job.tarikhSiap.slice(0, 4)) bahagian.length = 2;
  return `${bahagian.join(" ")} - ${formatTarikhPendek(job.tarikhSiap)}`;
}

// Hutang dikira dari tarikh siap. Kalau tiada, guna tarikh mula.
function tarikhHutang(job) {
  return job.tarikhSiap || job.tarikh;
}

// TEMPOH: berapa bulan penuh dan berapa hari dari satu tarikh hingga tarikh lain.
function kiraTempoh(tarikh, hingga = tarikhHariIni()) {
  const [tahunJob, bulanJob, hariJob] = tarikh.split("-").map(Number);
  const [tahunKini, bulanKini, hariKini] = hingga.split("-").map(Number);

  let bulan = (tahunKini - tahunJob) * 12 + (bulanKini - bulanJob);
  if (hariKini < hariJob) bulan -= 1; // bulan terakhir belum cukup

  const satuHari = 24 * 60 * 60 * 1000;
  const beza = Date.UTC(tahunKini, bulanKini - 1, hariKini) - Date.UTC(tahunJob, bulanJob - 1, hariJob);
  return { bulan, hari: beza / satuHari };
}

function formatTempoh(tarikh) {
  const tempoh = kiraTempoh(tarikh);
  if (tempoh.hari < 0) return "Belum sampai tarikh";
  if (tempoh.hari === 0) return "Hari ini";
  return formatJarak(tempoh);
}

// Tunjuk bila pelanggan bayar, dan berapa lama selepas job siap.
function formatBayaran(job) {
  if (!job.tarikhBayar) return "";
  const tarikh = formatTarikhPendek(job.tarikhBayar);
  if (kiraBaki(job) > 0) return `${formatRM(job.dibayar)} setakat ${tarikh}`;

  const asas = job.tarikhSiap ? "siap" : "mula";
  const tempoh = kiraTempoh(tarikhHutang(job), job.tarikhBayar);
  if (tempoh.hari < 0) return `${tarikh}, sebelum ${asas}`;
  if (tempoh.hari === 0) return `${tarikh}, hari sama ${asas}`;
  return `${tarikh}, ${formatJarak(tempoh)} lepas ${asas}`;
}

function formatJarak({ bulan, hari }) {
  if (bulan < 1) return `${hari} hari`;
  if (bulan < 12) return `${bulan} bulan`;

  const tahun = Math.floor(bulan / 12);
  const lebih = bulan % 12;
  return lebih === 0 ? `${tahun} tahun` : `${tahun} tahun ${lebih} bulan`;
}

// Semua job yang masih ada baki, dari semua bulan, paling lama di atas.
function jobBelumBayar() {
  return senaraiJob
    .filter((job) => kiraBaki(job) > 0)
    .sort((a, b) => tarikhHutang(a).localeCompare(tarikhHutang(b)));
}

// 5. BACA BORANG: tukar isi borang jadi satu object job.
function bacaBorang() {
  return {
    nama: inputNama.value.trim(),
    pelanggan: inputPelanggan.value.trim(),
    telefon: inputTelefon.value.trim(),
    tarikh: inputTarikh.value,
    tarikhSiap: inputSiap.value,
    harga: keSen(inputHarga.value),
    dibayar: keSen(inputDibayar.value),
    tarikhBayar: inputTarikhBayar.value,
    diskaun: keSen(inputDiskaun.value),
    takBayar: keSen(inputTakBayar.value),
    nota: inputNota.value.trim(),
  };
}

// Sebaliknya: isi borang dengan data job yang nak diedit.
function isiBorang(job) {
  const keTeks = (sen) => (sen === 0 ? "" : String(sen / 100));
  inputNama.value = job.nama;
  inputPelanggan.value = job.pelanggan;
  inputTelefon.value = job.telefon;
  inputTarikh.value = job.tarikh;
  inputSiap.value = job.tarikhSiap;
  inputHarga.value = keTeks(job.harga);
  inputDibayar.value = keTeks(job.dibayar);
  inputTarikhBayar.value = job.tarikhBayar;
  inputDiskaun.value = keTeks(job.diskaun);
  inputTakBayar.value = keTeks(job.takBayar);
  inputNota.value = job.nota;
}

function kosongkanBorang() {
  borang.reset();
  inputTarikh.value = tarikhHariIni();
}

// 6. PAPARAN
function buatElemen(tag, kelas, teks) {
  const elemen = document.createElement(tag);
  elemen.className = kelas;
  elemen.textContent = teks;
  return elemen;
}

function paparBar(id, nama, sen, jumlahHarga) {
  const bar = cari(id);
  bar.hidden = sen === 0;
  if (sen === 0) return;
  bar.style.flexGrow = sen;
  bar.title = `${nama}: ${formatRM(sen)} (${Math.round((sen / jumlahHarga) * 100)}%)`;
}

function paparAngkaBesar(id, jumlahSen) {
  const [ringgit, sen] = formatRM(jumlahSen).split(".");
  cari(id).replaceChildren(ringgit, buatElemen("span", "kecil", "." + sen));
}

function paparHutang() {
  const hutang = jobBelumBayar();
  const hutangLama = hutang.filter((job) => kiraTempoh(tarikhHutang(job)).bulan >= 1);

  paparAngkaBesar("#jumlah-hutang", kiraJumlah(hutang).belum);
  cari("#bilangan-hutang").textContent = `daripada ${hutang.length} job, semua bulan`;
  cari("#hutang-paling-lama").textContent =
    hutang.length > 0 ? formatTempoh(tarikhHutang(hutang[0])) : "Tiada";
  cari("#hutang-lama").textContent = formatRM(kiraJumlah(hutangLama).belum);
  cari("#kosong-hutang").hidden = hutang.length > 0;
  cari("#senarai-hutang").replaceChildren(...hutang.map((job) => buatBarisJob(job)));
}

function paparRingkasan() {
  const jobBulanIni = jobDalamBulan(bulanDipilih);
  const jumlah = kiraJumlah(jobBulanIni);

  paparAngkaBesar("#jumlah-dapat", jumlah.dapat);
  cari("#jumlah-harga").textContent =
    `daripada ${formatRM(jumlah.harga)} harga upah, ${jobBulanIni.length} job`;

  // Jumlah untuk setiap warna ada di skrin Analitik.
  paparBar("#bar-dapat", "Dah dapat", jumlah.dapat, jumlah.harga);
  paparBar("#bar-belum", "Belum bayar", jumlah.belum, jumlah.harga);
  paparBar("#bar-diskaun", "Diskaun", jumlah.diskaun, jumlah.harga);
  paparBar("#bar-hilang", "Tak dapat", jumlah.hilang, jumlah.harga);
}

function buatButang(teks, job, fungsi) {
  const butang = buatElemen("button", "butang-kecil", teks);
  butang.type = "button";
  butang.setAttribute("aria-label", `${teks}: ${job.nama}`);
  butang.addEventListener("click", () => fungsi(job.id));
  return butang;
}

// Pautan wa.me buka chat WhatsApp terus, walaupun nombor itu tiada dalam contact.
function buatPautanWhatsApp(job) {
  const pautan = buatElemen("a", "butang-kecil whatsapp", "WhatsApp");
  // Kalau logo tiada, butang dan senarai job mesti tetap keluar.
  const logo = cari("#logo-whatsapp");
  if (logo) pautan.prepend(logo.content.cloneNode(true));
  pautan.href = "https://wa.me/" + nomborWhatsApp(job.telefon);
  pautan.target = "_blank";
  pautan.rel = "noopener noreferrer";
  pautan.setAttribute("aria-label", `WhatsApp ${job.pelanggan}`);
  return pautan;
}

// BUTIRAN: bayaran, diskaun dan nota disorok sampai butang ditekan.
// Id yang terbuka diingat, supaya butiran tak tertutup sendiri bila senarai dilukis semula.
const butiranTerbuka = new Set();

function buatButiran(job) {
  const isi = [
    ["Dibayar", formatBayaran(job)],
    ["Diskaun", job.diskaun > 0 ? formatRM(job.diskaun) : ""],
    ["Tak dapat", job.takBayar > 0 ? formatRM(job.takBayar) : ""],
    ["Nota", job.nota],
  ].filter(([, nilai]) => nilai);
  if (isi.length === 0) return [];

  const jadual = buatElemen("dl", "jadual-butiran", "");
  for (const [label, nilai] of isi) {
    jadual.append(buatElemen("dt", "", label), buatElemen("dd", "", nilai));
  }

  const butang = buatElemen("button", "buka-butiran", "");
  butang.type = "button";
  const papar = () => {
    const terbuka = butiranTerbuka.has(job.id);
    jadual.hidden = !terbuka;
    butang.textContent = terbuka ? "Tutup butiran" : "Butiran";
    butang.setAttribute("aria-expanded", terbuka);
    butang.setAttribute("aria-label", `${butang.textContent}: ${job.nama}`);
  };
  butang.addEventListener("click", () => {
    if (!butiranTerbuka.delete(job.id)) butiranTerbuka.add(job.id);
    papar();
  });
  papar();
  return [butang, jadual];
}

function buatBarisJob(job) {
  const baki = kiraBaki(job);
  const baris = document.createElement("li");
  baris.dataset.id = job.id;

  const huruf = buatElemen("span", "huruf", [...job.pelanggan][0].toUpperCase());
  huruf.setAttribute("aria-hidden", "true");

  const maklumat = document.createElement("div");
  maklumat.append(
    buatElemen("h3", "", job.nama),
    buatElemen("p", "butiran", job.pelanggan),
    buatElemen("p", "butiran", formatTarikhJob(job)),
  );

  const duit = buatElemen("div", "duit", "");
  duit.append(buatElemen("p", "harga", formatRM(job.harga)));
  if (baki > 0) {
    duit.append(buatElemen("p", "status hutang", "Belum " + formatRM(baki)));
    duit.append(buatElemen("p", "status", formatTempoh(tarikhHutang(job))));
  } else if (job.dibayar > 0 && job.takBayar === 0) {
    duit.append(buatElemen("p", "status lunas", "Dah bayar"));
  } else {
    duit.append(buatElemen("p", "status", "Tiada baki"));
  }

  baris.append(huruf, maklumat, duit);

  const [bukaButiran, jadual] = buatButiran(job);
  const tindakan = buatElemen("div", "tindakan", "");
  if (bukaButiran) tindakan.append(bukaButiran);
  if (baki > 0) tindakan.append(buatButang("Rekod bayaran", job, bukaBayar));
  if (nomborWhatsApp(job.telefon)) tindakan.append(buatPautanWhatsApp(job));
  tindakan.append(buatButang("Edit", job, bukaEdit));
  baris.append(tindakan);
  if (jadual) baris.append(jadual);

  return baris;
}

function paparUtama() {
  paparRingkasan();

  const dipilih = jobDalamBulan(bulanDipilih).sort((a, b) => b.tarikh.localeCompare(a.tarikh));
  cari("#bilangan").textContent = dipilih.length + " job";
  cari("#senarai-job").replaceChildren(...dipilih.map((job) => buatBarisJob(job)));

  const belumAdaJob = senaraiJob.length === 0;
  cari("#kosong").hidden = dipilih.length > 0;
  cari("#tambah-pertama").hidden = !belumAdaJob;
  cari("#teks-kosong").textContent = belumAdaJob
    ? "Belum ada job. Rekod upah pertama kau di sini."
    : `Tiada job pada ${formatBulan(bulanDipilih)}. Tekan + untuk tambah.`;
  cari("#muat-turun").disabled = belumAdaJob;
}

// Tunjuk satu skrin, sorok yang lain, kemudian isi skrin itu dengan data terkini.
function paparSemua() {
  for (const skrin of document.querySelectorAll("[data-skrin]")) {
    skrin.hidden = skrin.dataset.skrin !== paparan;
  }
  for (const pautan of document.querySelectorAll(".menu a")) {
    if (pautan.hash === "#" + paparan) pautan.setAttribute("aria-current", "page");
    else pautan.removeAttribute("aria-current");
  }

  // Hutang dari semua bulan, jadi pilihan bulan tidak dipakai di situ.
  const gunaBulan = paparan !== "hutang";
  cari("#tajuk-skrin").textContent = SKRIN[paparan];
  cari("#pilih-bulan").hidden = !gunaBulan;
  cari("#nama-bulan").textContent = formatBulan(bulanDipilih);
  cari("#bulan-semasa").hidden = !gunaBulan || bulanDipilih === tarikhHariIni().slice(0, 7);

  if (paparan === "utama") paparUtama();
  if (paparan === "analitik") paparAnalitik();
  if (paparan === "kalendar") paparKalendar();
  if (paparan === "hutang") paparHutang();
}

function paparBakiBorang() {
  cari("#baki-borang").textContent = formatRM(kiraBaki(bacaBorang()));
}

// 7. EVENT: apa jadi bila butang ditekan atau borang diisi.
function bukaBorang() {
  const sedangEdit = idEdit !== null;
  cari("#tajuk-borang").textContent = sedangEdit ? "Edit job" : "Tambah job";
  cari("#hantar-borang").textContent = sedangEdit ? "Simpan perubahan" : "Simpan job";
  cari("#buka-padam").hidden = !sedangEdit;
  ralat.textContent = "";
  mesej.textContent = "";
  paparBakiBorang();
  dialog.showModal();
}

function bukaTambah() {
  if (idEdit !== null) kosongkanBorang();
  idEdit = null;
  if (paparan === "kalendar") inputTarikh.value = hariDipilih;
  bukaBorang();
}

function bukaEdit(id) {
  idEdit = id;
  isiBorang(cariJob(id));
  bukaBorang();
}

// Senarai dilukis semula selepas simpan, jadi fokus papan kekunci perlu diletak semula.
let pemasaMesej;
function siap(teks, id) {
  paparSemua();
  mesej.textContent = teks;
  clearTimeout(pemasaMesej);
  pemasaMesej = setTimeout(() => (mesej.textContent = ""), 5000);

  const baris = [...document.querySelectorAll("[data-skrin]:not([hidden]) li[data-id]")].find(
    (li) => li.dataset.id === id,
  );
  (baris?.querySelector("button.butang-kecil") ?? cari("#tajuk-skrin")).focus();
}

cari("#buka-borang").addEventListener("click", bukaTambah);
cari("#tambah-pertama").addEventListener("click", bukaTambah);

for (const butang of document.querySelectorAll("[data-tutup]")) {
  butang.addEventListener("click", () => butang.closest("dialog").close());
}

// MENU: pautan seperti #kalendar tukar alamat, jadi butang Back telefon pun berfungsi.
function skrinDariAlamat() {
  const nama = location.hash.slice(1);
  return Object.hasOwn(SKRIN, nama) ? nama : "utama";
}

function pergiKe(skrin) {
  paparan = skrin;
  location.hash = skrin;
}

window.addEventListener("hashchange", () => {
  if (skrinDariAlamat() === paparan) return;
  for (const terbuka of document.querySelectorAll("dialog[open]")) terbuka.close();
  paparan = skrinDariAlamat();
  mesej.textContent = "";
  paparSemua();
  window.scrollTo(0, 0);
});

function pilihBulan(teksBulan) {
  bulanDipilih = teksBulan;
  const hariIni = tarikhHariIni();
  hariDipilih = hariIni.startsWith(teksBulan) ? hariIni : teksBulan + "-01";
  mesej.textContent = "";
  paparSemua();
}

cari("#bulan-sebelum").addEventListener("click", () => pilihBulan(gerakBulan(bulanDipilih, -1)));
cari("#bulan-selepas").addEventListener("click", () => pilihBulan(gerakBulan(bulanDipilih, 1)));
cari("#bulan-semasa").addEventListener("click", () => {
  pilihBulan(tarikhHariIni().slice(0, 7));
  cari("#bulan-sebelum").focus(); // butang ini hilang, jadi pindahkan fokus
});

borang.addEventListener("input", () => {
  ralat.textContent = "";
  paparBakiBorang();
});

borang.addEventListener("submit", (event) => {
  event.preventDefault();
  const job = bacaBorang();

  if (!job.nama || !job.pelanggan) {
    ralat.textContent = "Isi nama job dan pelanggan.";
    (job.nama ? inputPelanggan : inputNama).focus();
    return;
  }

  if (job.telefon && !nomborWhatsApp(job.telefon)) {
    ralat.textContent = "No telefon tak lengkap. Contoh: 012-345 6789.";
    inputTelefon.focus();
    return;
  }

  if (job.tarikhBayar && job.dibayar === 0) {
    ralat.textContent = "Isi jumlah dah dibayar, atau kosongkan tarikh bayar.";
    inputDibayar.focus();
    return;
  }

  if (job.tarikhBayar > tarikhHariIni()) {
    ralat.textContent = "Tarikh bayar tak boleh selepas hari ini.";
    inputTarikhBayar.focus();
    return;
  }

  if (job.tarikhSiap && job.tarikhSiap < job.tarikh) {
    ralat.textContent = "Tarikh siap tak boleh lebih awal daripada tarikh mula.";
    inputSiap.focus();
    return;
  }

  if (kiraBaki(job) < 0) {
    ralat.textContent = "Jumlah bayaran, diskaun dan tak akan bayar melebihi harga upah. Semak semula angka.";
    inputDibayar.focus();
    return;
  }

  const sedangEdit = idEdit !== null;
  if (sedangEdit && !cariJob(idEdit)) {
    ralat.textContent = "Job ini dah dipadam dalam tab lain.";
    return;
  }

  job.id = sedangEdit ? idEdit : buatId();
  const senaraiBaru = sedangEdit
    ? senaraiJob.map((lama) => (lama.id === job.id ? job : lama))
    : [...senaraiJob, job];

  if (!tukarSenarai(senaraiBaru, ralat)) return;

  // Buka bulan dan hari job itu supaya ia terus nampak.
  if (!sedangEdit && paparan !== "kalendar") pergiKe("utama");
  if (paparan === "utama" || paparan === "kalendar") {
    bulanDipilih = job.tarikh.slice(0, 7);
    hariDipilih = job.tarikh;
  }

  idEdit = null;
  kosongkanBorang();
  dialog.close();
  siap(`Job "${job.nama}" disimpan.`, job.id);
});

// REKOD BAYARAN
function paparBakiSelepas() {
  const job = cariJob(idBayar);
  if (!job) return;
  const selepas = kiraBaki(job) - keSen(inputBayaran.value);
  cari("#baki-selepas").textContent = formatRM(Math.max(selepas, 0));
}

function bukaBayar(id) {
  const job = cariJob(id);
  idBayar = id;
  cari("#butiran-bayar").textContent = `${job.nama}, ${job.pelanggan}. Belum bayar ${formatRM(kiraBaki(job))}.`;
  inputBayaran.value = String(kiraBaki(job) / 100);
  inputTarikhBayaran.value = tarikhHariIni();
  ralatBayar.textContent = "";
  mesej.textContent = "";
  paparBakiSelepas();
  dialogBayar.showModal();
  inputBayaran.select();
}

borangBayar.addEventListener("input", () => {
  ralatBayar.textContent = "";
  paparBakiSelepas();
});

borangBayar.addEventListener("submit", (event) => {
  event.preventDefault();
  const job = cariJob(idBayar);
  const bayaran = keSen(inputBayaran.value);

  if (!job) {
    ralatBayar.textContent = "Job ini dah dipadam dalam tab lain.";
    return;
  }

  if (bayaran > kiraBaki(job)) {
    ralatBayar.textContent = `Bayaran melebihi baki ${formatRM(kiraBaki(job))}. Semak semula angka.`;
    inputBayaran.focus();
    return;
  }

  const tarikh = inputTarikhBayaran.value;
  if (tarikh > tarikhHariIni()) {
    ralatBayar.textContent = "Tarikh bayar tak boleh selepas hari ini.";
    inputTarikhBayaran.focus();
    return;
  }

  // Kalau dibayar beberapa kali, simpan tarikh yang paling akhir.
  const tarikhBayar = tarikh > job.tarikhBayar ? tarikh : job.tarikhBayar;
  const dikemas = { ...job, dibayar: job.dibayar + bayaran, tarikhBayar };
  const senaraiBaru = senaraiJob.map((lama) => (lama.id === job.id ? dikemas : lama));
  if (!tukarSenarai(senaraiBaru, ralatBayar)) return;

  dialogBayar.close();
  siap(`Bayaran ${formatRM(bayaran)} untuk "${job.nama}" direkod.`, job.id);
});

// PADAM: tanya dulu, sebab job yang dipadam tak boleh dikembalikan.
cari("#buka-padam").addEventListener("click", () => {
  const job = cariJob(idEdit);
  if (!job) {
    ralat.textContent = "Job ini dah dipadam dalam tab lain.";
    return;
  }
  cari("#butiran-padam").textContent =
    `"${job.nama}" untuk ${job.pelanggan}, ${formatRM(job.harga)}. Rekod ini tak boleh dikembalikan.`;
  ralatPadam.textContent = "";
  dialogPadam.showModal();
});

cari("#sahkan-padam").addEventListener("click", () => {
  const job = cariJob(idEdit);
  const senaraiBaru = senaraiJob.filter((lama) => lama.id !== idEdit);
  if (!tukarSenarai(senaraiBaru, ralatPadam)) return;

  idEdit = null;
  kosongkanBorang();
  dialogPadam.close();
  dialog.close();
  siap(job ? `Job "${job.nama}" dipadam.` : "Job dipadam.");
});

// BACKUP: tukar semua job jadi satu fail yang boleh disimpan di luar browser.
let jobDariBackup = [];

function mesejBackup(teks, teksRalat = "") {
  cari("#mesej-backup").textContent = teks;
  cari("#ralat-backup").textContent = teksRalat;
}

cari("#muat-turun").addEventListener("click", () => {
  const isi = { app: "side-income", versi: 1, dibuat: tarikhHariIni(), job: senaraiJob };
  const fail = new Blob([JSON.stringify(isi, null, 2)], { type: "application/json" });
  const pautan = document.createElement("a");
  pautan.href = URL.createObjectURL(fail);
  pautan.download = `side-income-backup-${tarikhHariIni()}.json`;
  pautan.click();
  setTimeout(() => URL.revokeObjectURL(pautan.href), 10000);
  mesejBackup(`Muat turun ${senaraiJob.length} job bermula. Semak fail itu dalam folder Downloads.`);
});

// Fail boleh rosak atau diubah, jadi semak setiap job sebelum terima.
function semakJob(job) {
  const teksAda = (nilai) => typeof nilai === "string" && nilai.trim() !== "";
  const senSah = (nilai) => Number.isSafeInteger(nilai) && nilai >= 0;
  const tarikhSah = (nilai) =>
    /^\d{4}-\d{2}-\d{2}$/.test(nilai) && keTeksTarikh(new Date(nilai + "T00:00")) === nilai;
  // Backup lama belum ada tiga medan ini.
  const tarikhSiap = job?.tarikhSiap ?? "";
  const telefon = job?.telefon ?? "";
  const tarikhBayar = job?.tarikhBayar ?? "";

  const sah =
    job !== null &&
    typeof job === "object" &&
    teksAda(job.nama) &&
    teksAda(job.pelanggan) &&
    typeof job.nota === "string" &&
    tarikhSah(job.tarikh) &&
    (tarikhSiap === "" || (tarikhSah(tarikhSiap) && tarikhSiap >= job.tarikh)) &&
    typeof telefon === "string" &&
    (tarikhBayar === "" || tarikhSah(tarikhBayar)) &&
    [job.harga, job.dibayar, job.diskaun, job.takBayar].every(senSah) &&
    job.harga > 0 &&
    kiraBaki(job) >= 0;
  if (!sah) throw new Error("Job tidak sah");

  return {
    id: teksAda(job.id) ? job.id : buatId(),
    nama: job.nama.trim(),
    pelanggan: job.pelanggan.trim(),
    telefon: telefon.trim(),
    tarikh: job.tarikh,
    tarikhSiap,
    harga: job.harga,
    dibayar: job.dibayar,
    tarikhBayar,
    diskaun: job.diskaun,
    takBayar: job.takBayar,
    nota: job.nota,
  };
}

function bacaBackup(teks) {
  const isi = JSON.parse(teks);
  if (isi?.app !== "side-income" || isi.versi !== 1 || !Array.isArray(isi.job)) {
    throw new Error("Bukan backup Side Income");
  }
  const senarai = isi.job.map(semakJob);
  const idUnik = new Set(senarai.map((job) => job.id));
  if (senarai.length === 0 || idUnik.size !== senarai.length) {
    throw new Error("Senarai job tidak sah");
  }
  return { dibuat: isi.dibuat, senarai };
}

cari("#pilih-backup").addEventListener("click", () => {
  mesejBackup("");
  cari("#fail-backup").click();
});

cari("#fail-backup").addEventListener("change", async (event) => {
  const fail = event.target.files[0];
  if (!fail) return;

  try {
    const { dibuat, senarai } = bacaBackup(await fail.text());
    jobDariBackup = senarai;

    const asal = /^\d{4}-\d{2}-\d{2}$/.test(dibuat) ? ` dari ${formatTarikh(dibuat)}` : "";
    const kesan =
      senaraiJob.length > 0
        ? `${senaraiJob.length} job dalam app sekarang akan diganti dan tak boleh dikembalikan.`
        : "App sekarang masih kosong.";
    cari("#butiran-pulih").textContent = `Backup${asal} ada ${senarai.length} job. ${kesan}`;
    cari("#ralat-pulih").textContent = "";
    cari("#dialog-pulih").showModal();
  } catch {
    mesejBackup("", "Fail ini bukan backup Side Income yang sah. Rekod sekarang tak berubah.");
  } finally {
    event.target.value = ""; // supaya fail yang sama boleh dipilih semula
  }
});

cari("#sahkan-pulih").addEventListener("click", () => {
  if (!tukarSenarai(jobDariBackup, cari("#ralat-pulih"))) return;
  cari("#amaran").textContent = "";
  mesej.textContent = "";
  paparSemua();
  cari("#dialog-pulih").close();
  mesejBackup(`${senaraiJob.length} job dipulihkan.`);
});

// Kalau app dibuka dalam dua tab, tab ini ikut perubahan dari tab lain.
window.addEventListener("storage", () => {
  senaraiJob = muatData();
  paparSemua();
});

// PASANG DI TELEFON: sw.js hanya berfungsi melalui alamat web, bukan bila fail didwiklik.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch((ralatSw) => {
    console.warn("Mod tanpa internet tidak aktif:", ralatSw);
  });
}

// 8. MULA
senaraiJob = muatData();
paparan = skrinDariAlamat();
inputTarikh.value = tarikhHariIni();
paparBakiBorang();
paparSemua();
