// Simulasi heijunka: membagi order ke delapan truk supaya tidak ada yang meluap.
document.querySelectorAll('[data-heijunka]').forEach((akar) => {
    const TRUK = 8;
    const KAPASITAS = 40;
    const JENIS_PART = 5;
    const TINGGI = 270;
    const TEPI = { atas: 26, kanan: 4, bawah: 44, kiri: 34 };

    const wadah = akar.querySelector('[data-grafik]');
    const hasil = akar.querySelector('[data-hasil]');
    const tombol = [...akar.querySelectorAll('[data-mode]')];
    const tip = Grafik.keterangan(wadah);
    let mode = 'asli';
    let muatan = {};
    let svg = null;
    let kolom = [];
    let skala = null;

    const jumlah = (deret) => deret.reduce((a, b) => a + b, 0);
    const luapan = (deret) => deret.map((n) => Math.max(0, n - KAPASITAS));
    const acak = (min, maks) => min + Math.floor(Math.random() * (maks - min + 1));

    /** Tiap part dipesan dalam dua lot yang jatuh di truk acak. */
    function buatOrder() {
        const muatanAsli = Array(TRUK).fill(0);
        const totalPart = [];
        for (let p = 0; p < JENIS_PART; p++) {
            const total = acak(44, 60);
            const lot = acak(18, total - 18);
            muatanAsli[acak(0, TRUK - 1)] += lot;
            muatanAsli[acak(0, TRUK - 1)] += total - lot;
            totalPart.push(total);
        }
        return { muatanAsli, totalPart };
    }

    /** Bagi rata tiap part, lalu taruh sisanya di truk yang paling ringan. */
    function ratakan(totalPart) {
        const rata = Array(TRUK).fill(0);
        totalPart.forEach((total) => {
            const bagian = Math.floor(total / TRUK);
            rata.forEach((_, i) => { rata[i] += bagian; });
            for (let sisa = total % TRUK; sisa > 0; sisa--) {
                rata[rata.indexOf(Math.min(...rata))]++;
            }
        });
        return rata;
    }

    function orderBaru() {
        let order;
        do { order = buatOrder(); } while (luapan(order.muatanAsli).filter(Boolean).length < 2 || Math.max(...order.muatanAsli) > 100);
        muatan = { asli: order.muatanAsli, rata: ratakan(order.totalPart) };
    }

    /** Kerangka grafik: kisi, sumbu, dan kolom kosong. Tingginya diisi perbarui(). */
    function bangun(lebar) {
        if (svg) svg.remove();
        svg = Grafik.el('svg', { height: TINGGI, role: 'img' });
        wadah.prepend(svg);

        const dasar = TINGGI - TEPI.bawah;
        const maks = Math.ceil(Math.max(...muatan.asli) / 20) * 20;
        const petak = (lebar - TEPI.kiri - TEPI.kanan) / TRUK;
        const tebal = Math.min(24, petak * 0.6);
        const y = (n) => dasar - (n / maks) * (dasar - TEPI.atas);
        skala = { y, dasar };

        for (let n = 0; n <= maks; n += 20) {
            Grafik.el('line', { class: 'kisi', x1: TEPI.kiri, x2: lebar, y1: y(n), y2: y(n) }, svg);
            Grafik.el('text', { x: TEPI.kiri - 8, y: y(n) + 4, 'text-anchor': 'end', teks: n }, svg);
        }

        const id = `potong-${Math.random().toString(36).slice(2)}`;
        Grafik.el('rect', { x: 0, y: 0, width: lebar, height: dasar }, Grafik.el('clipPath', { id }, svg));
        const lapis = Grafik.el('g', { 'clip-path': `url(#${id})` }, svg);

        kolom = Array.from({ length: TRUK }, (_, i) => {
            const tengah = TEPI.kiri + petak * (i + 0.5);
            const kotak = { x: tengah - tebal / 2, width: tebal, y: dasar, height: 0, rx: 4 };
            const k = {
                tengah,
                muat: Grafik.el('rect', { ...kotak, class: 'isi-utama' }, lapis),
                luap: Grafik.el('rect', { ...kotak, class: 'isi-bahaya' }, lapis),
                label: Grafik.el('text', { class: 'teks-tegas', x: tengah, 'text-anchor': 'middle' }, svg),
            };
            Grafik.el('text', { x: tengah, y: dasar + 18, 'text-anchor': 'middle', teks: i + 1 }, svg);
            const sasaran = Grafik.el('rect', { x: tengah - petak / 2, y: 0, width: petak, height: dasar, fill: 'transparent' }, svg);
            sasaran.addEventListener('pointerenter', () => {
                const n = muatan[mode][i];
                tip.tampil(tengah, y(n) - 12, teks(`Truk ${i + 1}: ${n} boks`, `Truck ${i + 1}: ${n} boxes`));
            });
            sasaran.addEventListener('pointerleave', tip.tutup);
            return k;
        });

        Grafik.el('line', { class: 'acuan', x1: TEPI.kiri, x2: lebar, y1: y(KAPASITAS), y2: y(KAPASITAS) }, svg);
        Grafik.el('text', { x: TEPI.kiri, y: 12, teks: teks(`Boks per truk, kapasitas ${KAPASITAS}`, `Boxes per truck, capacity ${KAPASITAS}`) }, svg);
        Grafik.el('text', { x: TEPI.kiri + (lebar - TEPI.kiri) / 2, y: dasar + 38, 'text-anchor': 'middle', teks: teks('Keberangkatan truk', 'Truck departure') }, svg);
        perbarui();
    }

    function perbarui() {
        const deret = muatan[mode];
        const luap = luapan(deret);
        const { y, dasar } = skala;

        kolom.forEach((k, i) => {
            const batas = Math.min(deret[i], KAPASITAS);
            const jeda = luap[i] ? 2 : 0;
            Grafik.atur(k.muat, { y: y(batas) + jeda, height: deret[i] ? dasar - y(batas) + 4 : 0 });
            Grafik.atur(k.luap, { y: y(deret[i]), height: luap[i] ? y(KAPASITAS) - y(deret[i]) : 0 });
            Grafik.atur(k.label, { y: y(deret[i]) - 7, teks: luap[i] ? `+${luap[i]}` : '' });
        });

        const truk = luap.filter(Boolean).length;
        hasil.textContent = truk
            ? teks(`${truk} truk meluap, ${jumlah(luap)} boks tidak terangkut.`, `${truk} trucks overflow, ${jumlah(luap)} boxes left behind.`)
            : teks(`Semua terangkut. Tiap truk membawa ${Math.min(...deret)} sampai ${Math.max(...deret)} boks.`, `Everything fits. Each truck carries ${Math.min(...deret)} to ${Math.max(...deret)} boxes.`);
        svg.setAttribute('aria-label', teks('Muatan per truk: ', 'Load per truck: ') + deret.join(', '));
        tip.tutup();
    }

    tombol.forEach((t) => t.addEventListener('click', () => {
        mode = t.dataset.mode;
        tombol.forEach((lain) => lain.setAttribute('aria-pressed', lain === t));
        perbarui();
    }));
    akar.querySelector('[data-acak]').addEventListener('click', () => {
        orderBaru();
        bangun(wadah.clientWidth);
    });

    orderBaru();
    Grafik.pantau(wadah, bangun);
});
