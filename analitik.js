// ANALITIK: graf bulat untuk bulan dipilih dan graf bar untuk 6 bulan.
// Fail ini guna fungsi dari app.js, seperti cari(), kiraJumlah() dan formatRM().

function paparAnalitik() {
  const jumlah = kiraJumlah(jobDalamBulan(bulanDipilih));
  paparDonat(jumlah);
  paparTrend();
}

// Graf bulat: setiap bahagian ialah satu bulatan yang dilukis sebahagian sahaja.
function paparDonat(jumlah) {
  const bahagian = ["dapat", "belum", "hilang"];
  const adaNilai = bahagian.filter((nama) => jumlah[nama] > 0).length;
  const jurang = adaNilai > 1 ? 1.2 : 0;
  let mula = 0;

  for (const nama of bahagian) {
    const peratus = jumlah.harga === 0 ? 0 : (jumlah[nama] / jumlah.harga) * 100;
    const bulatan = cari("#donat-" + nama);
    const panjang = Math.max(peratus - jurang, 0.4);
    bulatan.style.display = peratus === 0 ? "none" : "";
    bulatan.setAttribute("stroke-dasharray", `${panjang} ${100 - panjang}`);
    bulatan.setAttribute("stroke-dashoffset", -mula);
    mula += peratus;

    cari("#nilai-" + nama).textContent = formatRM(jumlah[nama]);
    cari("#peratus-" + nama).textContent = Math.round(peratus) + "%";
  }

  const adaDiskaun = jumlah.diskaun > 0;
  cari("#donat-jumlah").textContent = formatRM(jumlah.harga);
  cari("#donat-label").textContent = adaDiskaun ? "Lepas diskaun" : "Harga upah";
  cari("#nota-diskaun").textContent = adaDiskaun
    ? `Diskaun ${formatRM(jumlah.diskaun)} dah ditolak daripada harga upah.`
    : "";
}

// RM1,500 kekal penuh; RM12,300 jadi 12.3K supaya muat atas bar.
function formatRingkas(sen) {
  const ringgit = sen / 100;
  if (ringgit < 10000) return Math.round(ringgit).toLocaleString("en-MY");
  if (ringgit < 1000000) return (ringgit / 1000).toFixed(1).replace(".0", "") + "K";
  return (ringgit / 1000000).toFixed(1).replace(".0", "") + "J";
}

function paparTrend() {
  const data = [];
  for (let langkah = -5; langkah <= 0; langkah += 1) {
    const bulan = gerakBulan(bulanDipilih, langkah);
    data.push({ bulan, dapat: kiraJumlah(jobDalamBulan(bulan)).dapat });
  }
  const tertinggi = Math.max(...data.map((titik) => titik.dapat), 1);

  cari("#trend").replaceChildren(
    ...data.map(({ bulan, dapat }) => {
      const lajur = document.createElement("li");
      const bar = buatElemen("span", "bar-bulan", "");
      bar.style.height = (dapat / tertinggi) * 120 + "px";
      if (bulan === bulanDipilih) lajur.className = "dipilih";
      lajur.title = `${formatBulan(bulan)}: ${formatRM(dapat)}`;
      lajur.append(
        buatElemen("span", "nilai-bulan", formatRingkas(dapat)),
        bar,
        buatElemen("span", "nama-bulan", formatBulan(bulan).slice(0, 3)),
      );
      return lajur;
    }),
  );

  const beza = data[5].dapat - data[4].dapat;
  const bulanLepas = formatBulan(data[4].bulan);
  let teks = `Sama dengan ${bulanLepas}.`;
  if (beza > 0) teks = `${formatRM(beza)} lebih banyak daripada ${bulanLepas}.`;
  if (beza < 0) teks = `${formatRM(-beza)} kurang daripada ${bulanLepas}.`;
  if (data[5].dapat === 0 && data[4].dapat === 0) teks = "Belum ada income dalam dua bulan ini.";
  cari("#banding").textContent = teks;
}
