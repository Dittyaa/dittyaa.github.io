// Roda gigi berputar pelan, dan makin cepat saat di-scroll
(function () {
    const svg = document.querySelector('[data-roda]');
    if (!svg) return;
    const besar = svg.querySelector('.roda-besar');
    const kecil = svg.querySelector('.roda-kecil');
    let sudut = 0;
    let dorongan = 0;
    svg.addEventListener('pointermove', (e) => { dorongan = jepit(dorongan + e.movementX * 1.4, -500, 500); });
    const gambar = (beda) => {
        if (bergerak()) sudut += (16 + dorongan + Gulir.cepat * 190) * beda;
        dorongan *= 0.965;
        besar.setAttribute('transform', `rotate(${sudut})`);
        kecil.setAttribute('transform', `rotate(${-sudut * 1.5 + 22.5})`);
    };
    Detak.ikut(gambar);
})();

// Garis perjalanan terisi mengikuti scroll
(function () {
    const riwayat = document.querySelector('[data-riwayat]');
    Detak.ikut(() => {
        const k = riwayat.getBoundingClientRect();
        riwayat.style.setProperty('--maju', bergerak() ? jepit((innerHeight * 0.6 - k.top) / k.height) : 1);
    });
})();

// Bola keahlian: jatuh, saling dorong, bisa diseret dan dilempar
(function () {
    const bagian = document.querySelector('[data-keahlian]');
    const arena = bagian.querySelector('.arena');
    const info = bagian.querySelector('.arena-info');
    const GRAVITASI = 2100;
    let lebar = 0;
    let tinggi = 0;
    let jalan = false;

    const bola = [...bagian.querySelectorAll('dl > div')].map((baris, i) => {
        const e = document.createElement('button');
        const nama = baris.querySelector('dt').textContent;
        e.type = 'button';
        e.className = 'bola';
        e.textContent = nama;
        e.setAttribute('aria-pressed', 'false');
        arena.append(e);
        const b = { e, baris, jumlah: Number(baris.dataset.jumlah), nama, x: 0, y: 0, vx: 0, vy: 0, r: 0, putar: 0, pegang: false };
        e.addEventListener('click', () => { if (!b.terseret) pilih(b); });
        seret(b);
        return b;
    });

    function pilih(b) {
        bola.forEach((n) => n.e.setAttribute('aria-pressed', n === b));
        info.replaceChildren();
        const judul = document.createElement('strong');
        judul.textContent = b.nama;
        info.append(judul, teks(' dipakai di ', ' was used in '), ...b.baris.querySelector('dd').cloneNode(true).childNodes);
        if (bergerak()) { b.vy -= 700; b.vx += (Math.random() - 0.5) * 500; }
    }

    function seret(b) {
        let lalu = null;
        b.e.addEventListener('pointerdown', (e) => {
            b.pegang = bergerak();
            b.terseret = false;
            b.e.setPointerCapture(e.pointerId);
            lalu = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        });
        b.e.addEventListener('pointermove', (e) => {
            if (!b.pegang) return;
            const beda = Math.max(8, e.timeStamp - lalu.t) / 1000;
            const dx = e.clientX - lalu.x;
            const dy = e.clientY - lalu.y;
            if (Math.abs(dx) + Math.abs(dy) > 3) b.terseret = true;
            b.x += dx;
            b.y += dy;
            b.vx = jepit(campur(b.vx, dx / beda, 0.5), -2600, 2600);
            b.vy = jepit(campur(b.vy, dy / beda, 0.5), -2600, 2600);
            lalu = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        });
        ['pointerup', 'pointercancel'].forEach((n) => b.e.addEventListener(n, () => { b.pegang = false; }));
    }
    function campur(a, b, t) { return a + (b - a) * t; }

    function ukur() {
        const pertama = !lebar;
        lebar = arena.clientWidth;
        tinggi = arena.clientHeight;
        const dasar = Math.sqrt(lebar * tinggi * 0.5 / bola.length / Math.PI);
        bola.forEach((b, i) => {
            const panjang = Math.max(...b.nama.split(/\s+/).map((k) => k.length));
            b.r = Math.max(dasar * (0.62 + Math.sqrt(b.jumlah) * 0.19), panjang * (lebar < 600 ? 4 : 5.3) + 8);
            b.e.style.width = b.e.style.height = `${b.r * 2}px`;
            b.e.style.fontSize = `${jepit(b.r * 1.7 / Math.max(4, panjang) * 1.45, 13, 34)}px`;
            if (pertama) {
                b.x = b.r + Math.random() * (lebar - b.r * 2);
                b.y = -b.r - i * 55;
                b.vx = (Math.random() - 0.5) * 300;
            }
        });
        if (!bergerak()) susunDiam();
    }

    /** Tanpa animasi: jalankan simulasi sampai tenang, lalu gambar sekali. */
    function susunDiam() {
        for (let i = 0; i < 900; i++) langkah(1 / 120);
        gambar();
    }

    function langkah(dt) {
        bola.forEach((b) => {
            if (b.pegang) return;
            b.vy += GRAVITASI * dt;
            b.vx *= 0.997;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
        });
        for (let ulang = 0; ulang < 3; ulang++) {
            for (let i = 0; i < bola.length; i++) {
                for (let j = i + 1; j < bola.length; j++) tabrak(bola[i], bola[j]);
            }
            bola.forEach(dinding);
        }
    }

    function tabrak(a, b) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const jarak = Math.hypot(dx, dy) || 0.01;
        const masuk = a.r + b.r + 3 - jarak;
        if (masuk <= 0) return;
        const nx = dx / jarak;
        const ny = dy / jarak;
        const ma = a.pegang ? 0 : 1 / (a.r * a.r);
        const mb = b.pegang ? 0 : 1 / (b.r * b.r);
        const m = ma + mb || 1;
        a.x -= nx * masuk * ma / m; a.y -= ny * masuk * ma / m;
        b.x += nx * masuk * mb / m; b.y += ny * masuk * mb / m;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (v >= 0) return;
        const dorong = -(1 + (v < -120 ? 0.45 : 0)) * v / m;
        a.vx -= dorong * ma * nx; a.vy -= dorong * ma * ny;
        b.vx += dorong * mb * nx; b.vy += dorong * mb * ny;
    }

    function dinding(b) {
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.55; }
        if (b.x > lebar - b.r) { b.x = lebar - b.r; b.vx = -Math.abs(b.vx) * 0.55; }
        if (b.y > tinggi - b.r) { b.y = tinggi - b.r; b.vy = b.vy > 120 ? -b.vy * 0.5 : 0; b.vx *= 0.985; }
    }

    function gambar() {
        bola.forEach((b) => { b.e.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px) rotate(${jepit(b.vx * 0.012, -16, 16)}deg)`; });
    }

    arena.hidden = false;
    info.hidden = false;
    ukur();
    new ResizeObserver(() => { if (arena.clientWidth !== lebar) ukur(); }).observe(arena);
    addEventListener('gerak', ukur);
    new IntersectionObserver(([d]) => { jalan = d.isIntersecting; }, { threshold: 0.15 }).observe(arena);
    Detak.ikut((beda) => {
        if (!jalan || !bergerak() || !beda) return;
        const n = Math.max(1, Math.round(beda * 120));
        for (let i = 0; i < n; i++) langkah(beda / n);
        gambar();
    });
})();

// Simpan sebagai PDF
(function () {
    const tombol = document.querySelector('[data-cetak]');
    const daftar = document.querySelector('.keahlian-daftar');
    tombol.hidden = false;
    tombol.addEventListener('click', () => window.print());
    addEventListener('beforeprint', () => { daftar.open = true; });
    addEventListener('afterprint', () => { daftar.open = false; });
})();
