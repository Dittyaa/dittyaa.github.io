// Klaim yang bisa diperiksa
(function () {
    const bagian = document.querySelector('[data-klaim]');
    const tumpuk = bagian.querySelector('.bukti-tumpuk');
    const tautan = [...bagian.querySelectorAll('.klaim-tautan')];
    let aktif = null;

    function tutup() {
        if (!aktif) return;
        aktif.setAttribute('aria-expanded', 'false');
        document.querySelector(aktif.getAttribute('href')).classList.remove('aktif');
        aktif = null;
    }

    function buka(t, x, y) {
        const kartu = document.querySelector(t.getAttribute('href'));
        tutup();
        aktif = t;
        t.setAttribute('aria-expanded', 'true');
        const k = bagian.getBoundingClientRect();
        const kiri = jepit(x - k.left - 60, 16, k.width - kartu.offsetWidth - 16);
        // Kartu muncul di bawah kursor, atau di atasnya kalau ruang di bawah tidak cukup
        const diAtas = y + kartu.offsetHeight + 130 > innerHeight;
        const atas = diAtas ? y - k.top - kartu.offsetHeight - 40 : y - k.top + 28;
        tumpuk.style.transform = matchMedia('(max-width: 56rem)').matches ? '' : `translate(${kiri}px, ${atas}px)`;
        kartu.style.setProperty('--asal', `${x - k.left - kiri}px ${diAtas ? '100%' : '0'}`);
        kartu.classList.add('aktif');
    }

    tautan.forEach((t) => {
        t.setAttribute('role', 'button');
        t.setAttribute('aria-expanded', 'false');
        t.addEventListener('click', (e) => {
            e.preventDefault();
            if (aktif === t) return tutup();
            const k = t.getClientRects()[0];
            buka(t, e.clientX || k.left + 40, e.clientY || k.bottom);
        });
    });
    bagian.querySelectorAll('.bukti-tutup').forEach((b) => {
        b.hidden = false;
        b.addEventListener('click', () => { const t = aktif; tutup(); t.focus({ preventScroll: true }); });
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
    document.addEventListener('click', (e) => { if (aktif && !e.target.closest('.klaim-tautan, .bukti')) tutup(); });
    new IntersectionObserver(([d]) => { if (!d.isIntersecting) tutup(); }).observe(bagian);
})();

// Teks berlari: arah dan kecepatannya ikut scroll
(function () {
    const lari = document.querySelector('[data-lari]');
    const daftar = [...lari.children];
    let x = 0;
    let arah = -1;
    Detak.ikut((beda) => {
        if (!bergerak()) return;
        if (Math.abs(Gulir.cepat) > 0.05) arah = Gulir.cepat > 0 ? -1 : 1;
        const lebar = daftar[0].offsetWidth;
        x = (x + (arah * 90 - Gulir.cepat * 420) * beda) % lebar;
        if (x > 0) x -= lebar;
        daftar.forEach((d) => { d.style.transform = `translateX(${x}px) skewX(${jepit(-Gulir.cepat * 5, -14, 14)}deg)`; });
    });
})();

// Kartu bertumpuk: kartu lama mengecil saat kartu baru menutupinya
(function () {
    const kartu = [...document.querySelectorAll('.tumpuk-kartu')];
    kartu.forEach((k, i) => k.style.setProperty('--n', i));
    Detak.ikut(() => {
        if (!bergerak()) return kartu.forEach((k) => { k.style.transform = ''; });
        kartu.forEach((k, i) => {
            const depan = kartu[i + 1];
            if (!depan) return;
            const tutup = jepit((innerHeight - depan.getBoundingClientRect().top) / innerHeight);
            k.style.transform = tutup ? `scale(${1 - tutup * 0.09}) rotate(${tutup * (i % 2 ? 1.6 : -1.6)}deg)` : '';
            k.style.filter = tutup ? `brightness(${1 - tutup * 0.22})` : '';
        });
    });
})();
