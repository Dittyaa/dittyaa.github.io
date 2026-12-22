// Simulasi deteksi dini: batas dari rata-rata dan simpangan baku, lalu cari titik di luar batas.
document.querySelectorAll('[data-sensor]').forEach((akar) => {
    const SIKLUS = 60;
    const ACUAN = 30;          // jumlah siklus sehat untuk menghitung batas
    const MULAI_LAMBAT = 40;   // siklus pertama yang dibuat melambat
    const TINGGI = 280;
    const TEPI = { atas: 26, kanan: 6, bawah: 44, kiri: 40 };
    const RENTANG = [1.05, 1.40];

    const wadah = akar.querySelector('[data-grafik]');
    const geser = akar.querySelector('[data-batas]');
    const tip = Grafik.keterangan(wadah);

    /** Angka acak yang selalu sama supaya grafik tidak berubah tiap kali dibuka. */
    function pengacak(benih) {
        return () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    }

    const acak = pengacak(2026);
    const normal = () => Math.sqrt(-2 * Math.log(acak())) * Math.cos(2 * Math.PI * acak());
    const data = Array.from({ length: SIKLUS }, (_, i) => {
        const melambat = Math.max(0, i + 1 - (MULAI_LAMBAT - 1)) * 0.0065;
        return 1.2 + normal() * 0.02 + melambat;
    });

    const sehat = data.slice(0, ACUAN);
    const rata = sehat.reduce((a, b) => a + b, 0) / ACUAN;
    const simpangan = Math.sqrt(sehat.reduce((a, b) => a + (b - rata) ** 2, 0) / (ACUAN - 1));

    function gambar(lebar) {
        const k = Number(geser.value);
        const atas = rata + k * simpangan;
        const bawah = rata - k * simpangan;
        const dasar = TINGGI - TEPI.bawah;
        const x = (i) => TEPI.kiri + (i / (SIKLUS - 1)) * (lebar - TEPI.kiri - TEPI.kanan);
        const y = (n) => dasar - ((n - RENTANG[0]) / (RENTANG[1] - RENTANG[0])) * (dasar - TEPI.atas);
        const lewat = data.map((n) => n > atas || n < bawah);

        const lama = wadah.querySelector('svg');
        if (lama) lama.remove();
        const svg = Grafik.el('svg', { height: TINGGI, role: 'img' });
        wadah.prepend(svg);

        [1.1, 1.2, 1.3, 1.4].forEach((n) => {
            Grafik.el('line', { class: 'kisi', x1: TEPI.kiri, x2: lebar, y1: y(n), y2: y(n) }, svg);
            Grafik.el('text', { x: TEPI.kiri - 8, y: y(n) + 4, 'text-anchor': 'end', teks: angka(n, 1) }, svg);
        });
        [1, 20, 40, 60].forEach((n) => {
            Grafik.el('text', { x: x(n - 1), y: dasar + 18, 'text-anchor': n === 60 ? 'end' : 'middle', teks: n }, svg);
        });
        Grafik.el('text', { x: TEPI.kiri, y: 12, teks: teks('Waktu gerak silinder, detik', 'Cylinder movement time, seconds') }, svg);
        Grafik.el('text', { x: TEPI.kiri + (lebar - TEPI.kiri) / 2, y: dasar + 38, 'text-anchor': 'middle', teks: teks('Siklus', 'Cycle') }, svg);

        Grafik.el('rect', { class: 'area', x: TEPI.kiri, width: lebar - TEPI.kiri, y: y(atas), height: Math.min(dasar, y(bawah)) - y(atas) }, svg);
        Grafik.el('line', { class: 'acuan', x1: x(MULAI_LAMBAT - 1), x2: x(MULAI_LAMBAT - 1), y1: TEPI.atas, y2: dasar }, svg);
        Grafik.el('text', { x: x(MULAI_LAMBAT - 1) - 8, y: TEPI.atas + 12, 'text-anchor': 'end', teks: teks('Mulai melambat', 'Starts slowing') }, svg);

        Grafik.el('polyline', { class: 'garis-utama', points: data.map((n, i) => `${x(i)},${y(n)}`).join(' ') }, svg);
        data.forEach((n, i) => {
            if (lewat[i]) Grafik.el('circle', { class: 'titik', cx: x(i), cy: y(n), r: 4.5 }, svg);
        });

        const bidik = Grafik.el('line', { class: 'bidik', y1: TEPI.atas, y2: dasar, visibility: 'hidden' }, svg);
        svg.addEventListener('pointermove', (e) => {
            const posisi = e.clientX - svg.getBoundingClientRect().left - TEPI.kiri;
            const i = Math.max(0, Math.min(SIKLUS - 1, Math.round(posisi / (lebar - TEPI.kiri - TEPI.kanan) * (SIKLUS - 1))));
            Grafik.atur(bidik, { x1: x(i), x2: x(i), visibility: 'visible' });
            tip.tampil(x(i), y(data[i]), teks(`Siklus ${i + 1}: ${angka(data[i], 2)} detik`, `Cycle ${i + 1}: ${angka(data[i], 2)} s`));
        });
        svg.addEventListener('pointerleave', () => {
            bidik.setAttribute('visibility', 'hidden');
            tip.tutup();
        });

        const palsu = lewat.slice(0, MULAI_LAMBAT - 1).filter(Boolean).length;
        const kena = lewat.indexOf(true, MULAI_LAMBAT - 1);
        const tangkap = kena < 0
            ? teks('Gejalanya tidak tertangkap.', 'The symptom is missed.')
            : teks(`Gejala tertangkap di siklus ${kena + 1}, ${kena + 1 - MULAI_LAMBAT} siklus setelah mulai.`, `Symptom caught at cycle ${kena + 1}, ${kena + 1 - MULAI_LAMBAT} cycles after it began.`);
        const alarm = palsu
            ? teks(`Alarm palsu: ${palsu}.`, `False alarms: ${palsu}.`)
            : teks('Tanpa alarm palsu.', 'No false alarms.');
        akar.querySelector('[data-hasil]').textContent = `${tangkap} ${alarm}`;
        akar.querySelector('[data-batas-teks]').textContent = teks(`± ${angka(k, 1)} simpangan`, `± ${angka(k, 1)} std dev`);
        svg.setAttribute('aria-label', `${tangkap} ${alarm}`);
    }

    geser.addEventListener('input', () => gambar(wadah.clientWidth));
    Grafik.pantau(wadah, gambar);
});
