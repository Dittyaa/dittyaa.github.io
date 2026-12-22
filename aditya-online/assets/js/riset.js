// Kaca pembesar mengikuti kursor, atau bergerak sendiri kalau tidak ada kursor
(function () {
    const kepala = document.querySelector('.kepala-halaman');
    const svg = document.querySelector('[data-kaca]');
    const lensa = svg.querySelector('.kaca-lensa');
    const potong = svg.querySelector('clipPath circle');
    const kini = { x: 230, y: 170 };
    let kursor = null;
    kepala.addEventListener('pointermove', (e) => { kursor = { x: e.clientX, y: e.clientY }; });
    kepala.addEventListener('pointerleave', () => { kursor = null; });
    Detak.ikut((beda, waktu) => {
        if (!bergerak()) return;
        const k = svg.getBoundingClientRect();
        if (k.bottom < 0) return;
        const x = kursor ? jepit((kursor.x - k.left) / k.width * 400, 20, 380) : 200 + Math.cos(waktu * 0.8) * 130;
        const y = kursor ? jepit((kursor.y - k.top) / k.height * 400, 20, 380) : 185 + Math.sin(waktu * 1.3) * 110;
        kini.x += (x - kini.x) * 0.1;
        kini.y += (y - kini.y) * 0.1;
        potong.setAttribute('cx', kini.x);
        potong.setAttribute('cy', kini.y);
        lensa.setAttribute('transform', `translate(${kini.x - 230} ${kini.y - 170})`);
    });
})();

// Matriks factual dan faithful
(function () {
    const sel = [...document.querySelectorAll('.matriks-sel')];
    function pilih(tombol) {
        sel.forEach((s) => {
            s.setAttribute('aria-pressed', s === tombol);
            document.getElementById(s.getAttribute('aria-describedby')).classList.toggle('aktif', s === tombol);
        });
    }
    sel.forEach((s) => s.addEventListener('click', () => pilih(s)));
    pilih(sel[0]);
})();
