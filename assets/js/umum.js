// Dipakai semua halaman: bahasa, animasi masuk, kursor, dok, tombol, tema, dan transisi.
const AKAR = document.documentElement;
const INGGRIS = AKAR.lang === 'en';
const teks = (id, en) => (INGGRIS ? en : id);
const angka = (nilai, desimal = 0) => nilai.toLocaleString(INGGRIS ? 'en' : 'id', { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
const bergerak = () => AKAR.dataset.gerak === 'ya';
const jepit = (n, min = 0, maks = 1) => Math.max(min, Math.min(maks, n));
const simpan = (kunci, nilai) => { try { localStorage.setItem(kunci, nilai); } catch (e) { /* penyimpanan diblokir browser */ } };

/** Satu requestAnimationFrame untuk semua animasi. fn(detik sejak frame lalu, waktu). */
const Detak = (() => {
    const daftar = new Set();
    let lalu = 0;
    function putar(kini) {
        const beda = Math.min(0.05, (kini - lalu) / 1000);
        lalu = kini;
        daftar.forEach((fn) => fn(beda, kini / 1000));
        requestAnimationFrame(putar);
    }
    requestAnimationFrame(putar);
    return { ikut: (fn) => daftar.add(fn), berhenti: (fn) => daftar.delete(fn) };
})();

/** Kecepatan scroll yang diperhalus, dalam layar per detik. */
const Gulir = { cepat: 0 };
(() => {
    let lalu = scrollY;
    Detak.ikut((beda) => {
        const kini = scrollY;
        const mentah = beda ? (kini - lalu) / innerHeight / beda : 0;
        Gulir.cepat += (jepit(mentah, -8, 8) - Gulir.cepat) * 0.12;
        lalu = kini;
    });
})();

/** Memecah teks elemen menjadi span per kata. Pembaca layar tetap membaca teks utuh. */
function pecahKata(elemen, bungkus) {
    const simpul = document.createTreeWalker(elemen, NodeFilter.SHOW_TEXT);
    const daftar = [];
    while (simpul.nextNode()) daftar.push(simpul.currentNode);
    daftar.forEach((node) => {
        const pecahan = node.textContent.split(/(\s+)/).map((bagian) => (bagian.trim() ? bungkus(bagian) : document.createTextNode(bagian)));
        node.replaceWith(...pecahan);
    });
}

document.querySelectorAll('[data-pecah]').forEach((judul) => {
    let i = 0;
    pecahKata(judul, (kata) => {
        const luar = document.createElement('span');
        const dalam = document.createElement('span');
        luar.className = 'kata';
        dalam.textContent = kata;
        dalam.style.setProperty('--i', i++);
        luar.append(dalam);
        return luar;
    });
});

// Teks yang menyala kata demi kata mengikuti scroll
const NYALA = [...document.querySelectorAll('[data-nyala]')].map((elemen) => {
    const kata = [];
    pecahKata(elemen, (isi) => {
        const span = document.createElement('span');
        span.className = 'kata-nyala';
        span.textContent = isi;
        kata.push(span);
        return span;
    });
    return { elemen, kata, tautan: [...elemen.querySelectorAll('.klaim-tautan')] };
});
Detak.ikut(() => NYALA.forEach(({ elemen, kata, tautan }) => {
    const kotak = elemen.getBoundingClientRect();
    if (kotak.bottom < -200 || kotak.top > innerHeight + 200) return;
    const maju = jepit((innerHeight * 0.88 - kotak.top) / (kotak.height + innerHeight * 0.32));
    const batas = maju * kata.length;
    kata.forEach((k, i) => k.classList.toggle('nyala', i < batas));
    tautan.forEach((t) => t.classList.toggle('tersorot', t.lastElementChild.classList.contains('nyala')));
}));

// Elemen yang masuk layar. Saudara kandung masuk bergiliran.
document.querySelectorAll('[data-muncul]').forEach((elemen) => {
    const saudara = [...elemen.parentElement.children].filter((s) => s.hasAttribute('data-muncul'));
    elemen.style.setProperty('--i', saudara.indexOf(elemen) % 6);
});
const pengamatMasuk = new IntersectionObserver((daftar) => daftar.forEach((d) => {
    if (!d.isIntersecting) return;
    d.target.classList.add('masuk');
    pengamatMasuk.unobserve(d.target);
    d.target.dispatchEvent(new CustomEvent('masuk'));
}), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('[data-pecah], [data-muncul], [data-jam], [data-saringan]').forEach((e) => pengamatMasuk.observe(e));

// Ilustrasi proyek hanya bergerak saat terlihat
const pengamatAdegan = new IntersectionObserver((daftar) => daftar.forEach((d) => d.target.classList.toggle('main', d.isIntersecting)));
document.querySelectorAll('[data-adegan]').forEach((e) => pengamatAdegan.observe(e));

/** Angka berjalan dari data-dari (atau 0) ke data-hitung. */
function hitung(elemen) {
    if (!bergerak()) return;
    const akhir = Number(elemen.dataset.hitung);
    const awal = Number(elemen.dataset.dari || 0);
    let t = 0;
    const langkah = (beda) => {
        t = Math.min(1, t + beda / 1.6);
        elemen.textContent = Math.round(awal + (akhir - awal) * (1 - (1 - t) ** 4));
        if (t === 1) Detak.berhenti(langkah);
    };
    Detak.ikut(langkah);
}
document.querySelectorAll('[data-hitung]').forEach((e) => {
    const pemicu = e.closest('[data-muncul], [data-jam]');
    if (pemicu.classList.contains('masuk')) hitung(e);
    else pemicu.addEventListener('masuk', () => hitung(e), { once: true });
});

// Tombol: warna mengisi dari arah kursor, dan yang bertanda data-magnet ikut tertarik
document.querySelectorAll('.tombol').forEach((tombol) => {
    const catat = (e) => {
        const k = tombol.getBoundingClientRect();
        tombol.style.setProperty('--x', `${e.clientX - k.left}px`);
        tombol.style.setProperty('--y', `${e.clientY - k.top}px`);
        return k;
    };
    tombol.addEventListener('pointerenter', catat);
    tombol.addEventListener('pointerleave', (e) => { catat(e); tombol.style.translate = ''; });
    if (tombol.hasAttribute('data-magnet')) {
        tombol.addEventListener('pointermove', (e) => {
            if (!bergerak() || e.pointerType !== 'mouse') return;
            const k = tombol.getBoundingClientRect();
            tombol.style.translate = `${(e.clientX - k.left - k.width / 2) * 0.28}px ${(e.clientY - k.top - k.height / 2) * 0.4}px`;
        });
    }
});

// Kartu miring mengikuti kursor
document.querySelectorAll('[data-miring], .galeri li').forEach((kartu) => {
    kartu.addEventListener('pointermove', (e) => {
        if (!bergerak() || e.pointerType !== 'mouse') return;
        const k = kartu.getBoundingClientRect();
        const x = (e.clientX - k.left) / k.width - 0.5;
        const y = (e.clientY - k.top) / k.height - 0.5;
        kartu.style.transition = 'none';
        kartu.style.transform = `perspective(1100px) rotateX(${-y * 7}deg) rotateY(${x * 9}deg)`;
        const gambar = kartu.querySelector('.adegan, .kaca');
        if (gambar) gambar.style.translate = `${x * 34}px ${y * 34}px`;
    });
    kartu.addEventListener('pointerleave', () => {
        kartu.style.transition = 'transform 0.9s var(--pegas), scale 0.6s var(--pegas)';
        kartu.style.transform = '';
        const gambar = kartu.querySelector('.adegan, .kaca');
        if (gambar) gambar.style.translate = '';
    });
});

// Huruf besar di kaki melar saat kursor mendekat
document.querySelectorAll('[data-lentur]').forEach((baris) => {
    const isi = baris.textContent;
    baris.textContent = '';
    baris.setAttribute('role', 'text');
    baris.setAttribute('aria-label', isi);
    const huruf = [...isi].map((h) => {
        const span = document.createElement('span');
        span.className = 'huruf';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = h === ' ' ? '\u00a0' : h;
        baris.append(span);
        return { span, kini: 0, sasaran: 0 };
    });
    let x = null;
    baris.parentElement.addEventListener('pointermove', (e) => { x = e.clientX; });
    baris.parentElement.addEventListener('pointerleave', () => { x = null; });
    Detak.ikut((beda, waktu) => {
        if (!bergerak()) return;
        const kotak = baris.getBoundingClientRect();
        if (kotak.top > innerHeight || kotak.bottom < 0) return;
        const jangkau = kotak.width * 0.2;
        huruf.forEach((h, i) => {
            const k = h.span.getBoundingClientRect();
            const pusat = x === null ? kotak.left + kotak.width * (0.5 + 0.5 * Math.sin(waktu * 0.9)) : x;
            h.sasaran = Math.exp(-(((k.left + k.width / 2 - pusat) / jangkau) ** 2)) * (x === null ? 0.7 : 1);
        });
        huruf.forEach((h) => {
            h.kini += (h.sasaran - h.kini) * 0.14;
            h.span.style.fontStretch = `${82 + h.kini * 43}%`;
            h.span.style.fontWeight = 640 + h.kini * 260;
        });
    });
});

// Dok: penanda putih meluncur ke menu yang disentuh
(() => {
    const dok = document.querySelector('.dok');
    const menu = [...dok.querySelectorAll('a')];
    const aktif = dok.querySelector('[aria-current]');
    const warna = ['#fff', '#ffd43b', '#ffa8e1', '#ff8a57', '#7f93ff'];
    const tuju = (a) => {
        menu.forEach((m) => m.classList.toggle('kena', m === a));
        dok.style.setProperty('--lebar', a ? `${a.offsetWidth}px` : '0px');
        if (a) {
            dok.style.setProperty('--geser', `${a.offsetLeft}px`);
            dok.style.setProperty('--warna-tanda', warna[menu.indexOf(a)]);
        }
    };
    dok.classList.add('siap');
    document.fonts.ready.then(() => tuju(aktif));
    menu.forEach((a) => {
        a.addEventListener('pointerenter', () => tuju(a));
        a.addEventListener('focus', () => tuju(a));
    });
    dok.addEventListener('pointerleave', () => tuju(aktif));
    dok.addEventListener('focusout', () => tuju(aktif));
    addEventListener('resize', () => tuju(aktif));
})();

// Lingkaran yang mengikuti kursor dan membesar di atas tautan
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const kursor = document.createElement('div');
    const label = document.createElement('span');
    kursor.className = 'kursor';
    kursor.setAttribute('aria-hidden', 'true');
    kursor.hidden = true;
    kursor.append(label);
    document.body.append(kursor);
    const kini = { x: 0, y: 0 };
    const sasaran = { x: 0, y: 0 };
    addEventListener('pointermove', (e) => {
        if (kursor.hidden) Object.assign(kini, { x: e.clientX, y: e.clientY });
        kursor.hidden = !bergerak();
        Object.assign(sasaran, { x: e.clientX, y: e.clientY });
        const kena = e.target.closest('[data-kursor]');
        kursor.classList.toggle('besar', Boolean(kena));
        kursor.classList.toggle('sedang', !kena && Boolean(e.target.closest('a, button, label, summary, input[type=range]')));
        if (kena) label.textContent = kena.dataset.kursor;
    });
    AKAR.addEventListener('pointerleave', () => { kursor.hidden = true; });
    Detak.ikut(() => {
        kini.x += (sasaran.x - kini.x) * 0.22;
        kini.y += (sasaran.y - kini.y) * 0.22;
        kursor.style.transform = `translate(${kini.x}px, ${kini.y}px)`;
    });
}

// Ganti tema: warna baru menyebar dari tombolnya
document.querySelector('[data-ganti-tema]').addEventListener('click', (e) => {
    const ganti = () => {
        AKAR.dataset.tema = AKAR.dataset.tema === 'gelap' ? 'terang' : 'gelap';
        simpan('tema', AKAR.dataset.tema);
    };
    if (!document.startViewTransition || !bergerak()) return ganti();
    const k = e.currentTarget.getBoundingClientRect();
    const x = k.left + k.width / 2;
    const y = k.top + k.height / 2;
    AKAR.classList.add('transisi-dalam');
    const transisi = document.startViewTransition(ganti);
    transisi.ready.then(() => AKAR.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
    ));
    transisi.finished.then(() => AKAR.classList.remove('transisi-dalam'));
});

// Animasi bisa dimatikan atau dinyalakan sendiri, terlepas dari pengaturan perangkat
(() => {
    const tombol = document.querySelector('[data-ganti-gerak]');
    const kabar = document.querySelector('[data-kabar-gerak]');
    const atur = (nyala) => {
        AKAR.dataset.gerak = nyala ? 'ya' : 'tidak';
        tombol.setAttribute('aria-pressed', nyala);
        simpan('gerak', AKAR.dataset.gerak);
        kabar.hidden = true;
        dispatchEvent(new CustomEvent('gerak'));
    };
    tombol.setAttribute('aria-pressed', bergerak());
    tombol.addEventListener('click', () => atur(!bergerak()));
    document.querySelector('[data-nyalakan]').addEventListener('click', () => atur(true));
    let sudahMemilih = false;
    try { sudahMemilih = Boolean(localStorage.getItem('gerak')); } catch (e) { /* penyimpanan diblokir browser */ }
    kabar.hidden = bergerak() || sudahMemilih;
})();

// Pindah halaman tanpa animasi kalau animasi dimatikan
addEventListener('pagereveal', (e) => {
    if (e.viewTransition && !bergerak()) e.viewTransition.skipTransition();
});
