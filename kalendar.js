// KALENDAR: tunjuk berapa job yang mula pada setiap tarikh.
// Fail ini guna fungsi dari app.js, seperti cari(), senaraiJob dan buatBarisJob().
const TITIK_MAKSIMUM = 3;

function jobPadaHari(tarikh) {
  return senaraiJob.filter((job) => job.tarikh === tarikh);
}

function formatHari(tarikh) {
  const nama = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  const hari = new Date(tarikh + "T00:00");
  return `${nama[hari.getDay()]}, ${hari.getDate()} ${formatBulan(tarikh.slice(0, 7))}`;
}

function buatHari(tarikh) {
  const bilangan = jobPadaHari(tarikh).length;
  const butang = document.createElement("button");
  butang.type = "button";
  butang.className = "hari";
  butang.dataset.tarikh = tarikh;
  butang.setAttribute("aria-pressed", String(tarikh === hariDipilih));
  butang.setAttribute("aria-label", `${formatHari(tarikh)}, ${bilangan} job`);
  if (tarikh === tarikhHariIni()) butang.setAttribute("aria-current", "date");
  butang.append(buatElemen("span", "nombor", String(Number(tarikh.slice(8)))));

  // Satu titik untuk satu job. Job keempat dan seterusnya jadi "+1", "+2".
  const barisTitik = buatElemen("span", "baris-titik", "");
  for (let i = 0; i < Math.min(bilangan, TITIK_MAKSIMUM); i += 1) {
    barisTitik.append(buatElemen("span", "titik-job", ""));
  }
  if (bilangan > TITIK_MAKSIMUM) barisTitik.append("+" + (bilangan - TITIK_MAKSIMUM));
  butang.append(barisTitik);

  butang.addEventListener("click", () => {
    hariDipilih = tarikh;
    paparKalendar();
    cari(`[data-tarikh="${tarikh}"]`).focus();
  });
  return butang;
}

function paparKalendar() {
  const [tahun, bulan] = bulanDipilih.split("-").map(Number);
  const jumlahHari = new Date(tahun, bulan, 0).getDate(); // hari 0 bulan depan = hari akhir bulan ini
  const butangHari = Array.from({ length: jumlahHari }, (_, i) =>
    buatHari(`${bulanDipilih}-${String(i + 1).padStart(2, "0")}`),
  );
  butangHari[0].style.gridColumnStart = new Date(tahun, bulan - 1, 1).getDay() + 1;
  cari("#grid-hari").replaceChildren(...butangHari);

  const jobHari = jobPadaHari(hariDipilih);
  cari("#tajuk-hari").textContent = formatHari(hariDipilih);
  cari("#bilangan-hari").textContent = jobHari.length + " job";
  cari("#kosong-hari").hidden = jobHari.length > 0;
  cari("#senarai-hari").replaceChildren(...jobHari.map((job) => buatBarisJob(job)));
}
