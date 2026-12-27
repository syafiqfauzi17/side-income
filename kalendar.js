// KALENDAR: setiap job jadi satu jalur dari tarikh mula hingga tarikh siap.
// Fail ini guna fungsi dari app.js, seperti cari(), senaraiJob dan buatBarisJob().
const JALUR_MAKSIMUM = 3;

// Tanpa tarikh siap, kita hanya tahu hari mula, jadi jalurnya sehari sahaja.
function tarikhAkhir(job) {
  return job.tarikhSiap || job.tarikh;
}

function jobPadaHari(tarikh) {
  return senaraiJob.filter((job) => job.tarikh <= tarikh && tarikh <= tarikhAkhir(job));
}

// Beri setiap job satu lorong, supaya jalur yang bertindih tidak berlanggar.
function susunLorong(awal, akhir) {
  const lorong = new Map(); // id job -> nombor lorong
  const akhirLorong = []; // tarikh akhir job terakhir dalam setiap lorong

  const jobBulan = senaraiJob
    .filter((job) => job.tarikh <= akhir && tarikhAkhir(job) >= awal)
    .sort((a, b) => a.tarikh.localeCompare(b.tarikh));

  for (const job of jobBulan) {
    let nombor = akhirLorong.findIndex((tarikh) => tarikh < job.tarikh);
    if (nombor === -1) nombor = akhirLorong.length;
    akhirLorong[nombor] = tarikhAkhir(job);
    lorong.set(job.id, nombor);
  }
  return lorong;
}

function formatHari(tarikh) {
  const nama = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  const hari = new Date(tarikh + "T00:00");
  return `${nama[hari.getDay()]}, ${hari.getDate()} ${formatBulan(tarikh.slice(0, 7))}`;
}

function buatHari(tarikh, lorong) {
  const job = jobPadaHari(tarikh);
  const butang = document.createElement("button");
  butang.type = "button";
  butang.className = "hari";
  butang.dataset.tarikh = tarikh;
  butang.setAttribute("aria-pressed", String(tarikh === hariDipilih));
  butang.setAttribute("aria-label", `${formatHari(tarikh)}, ${job.length} job`);
  if (tarikh === tarikhHariIni()) butang.setAttribute("aria-current", "date");
  butang.append(buatElemen("span", "nombor", String(Number(tarikh.slice(8)))));

  for (let nombor = 0; nombor < JALUR_MAKSIMUM; nombor += 1) {
    const jalur = buatElemen("span", "jalur", "");
    const jobIni = job.find((calon) => lorong.get(calon.id) === nombor);
    if (jobIni) {
      jalur.classList.add(kiraBaki(jobIni) > 0 ? "belum" : "dapat");
      if (jobIni.tarikh === tarikh) jalur.classList.add("mula");
      if (tarikhAkhir(jobIni) === tarikh) jalur.classList.add("akhir");
    }
    butang.append(jalur);
  }

  const lebih = job.filter((calon) => lorong.get(calon.id) >= JALUR_MAKSIMUM).length;
  butang.append(buatElemen("span", "lebih", lebih > 0 ? "+" + lebih : ""));

  butang.addEventListener("click", () => {
    hariDipilih = tarikh;
    paparKalendar();
    cari(`[data-tarikh="${tarikh}"]`).focus();
  });
  return butang;
}

function tandaJob(job, tarikh) {
  if (job.tarikh === tarikh && job.tarikhSiap === tarikh) return "Hari mula dan siap";
  if (job.tarikh === tarikh) return "Hari mula";
  if (job.tarikhSiap === tarikh) return "Hari siap";
  return "Sedang berjalan";
}

function paparKalendar() {
  const [tahun, bulan] = bulanDipilih.split("-").map(Number);
  const jumlahHari = new Date(tahun, bulan, 0).getDate(); // hari 0 bulan depan = hari akhir bulan ini
  const semuaHari = Array.from(
    { length: jumlahHari },
    (_, i) => `${bulanDipilih}-${String(i + 1).padStart(2, "0")}`,
  );

  const lorong = susunLorong(semuaHari[0], semuaHari.at(-1));
  const butangHari = semuaHari.map((tarikh) => buatHari(tarikh, lorong));
  butangHari[0].style.gridColumnStart = new Date(tahun, bulan - 1, 1).getDay() + 1;
  cari("#grid-hari").replaceChildren(...butangHari);

  const jobHari = jobPadaHari(hariDipilih);
  cari("#tajuk-hari").textContent = formatHari(hariDipilih);
  cari("#bilangan-hari").textContent = jobHari.length + " job";
  cari("#kosong-hari").hidden = jobHari.length > 0;
  cari("#senarai-hari").replaceChildren(
    ...jobHari.map((job) => buatBarisJob(job, tandaJob(job, hariDipilih))),
  );
}
