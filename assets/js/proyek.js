// Saring proyek tanpa muat ulang: kartu yang tersisa meluncur ke tempat barunya.
(function () {
    const saring = document.querySelector('[data-saring]');
    const kartu = [...document.querySelectorAll('[data-galeri] > li')];

    function terapkan(tautan) {
        const peran = tautan.dataset.peran;
        saring.querySelectorAll('a').forEach((a) => (a === tautan ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
        kartu.forEach((k) => { k.hidden = Boolean(peran) && !k.dataset.peran.split(' ').includes(peran); });
        history.replaceState(null, '', tautan.href);
    }

    // Versi statis tidak punya server yang membaca ?peran=, jadi dibaca di sini
    const awal = saring.querySelector(`[data-peran="${CSS.escape(new URLSearchParams(location.search).get('peran') || '')}"]`);
    if (awal && !awal.hasAttribute('aria-current')) terapkan(awal);

    saring.addEventListener('click', (e) => {
        const tautan = e.target.closest('a');
        if (!tautan || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        if (!document.startViewTransition || !bergerak()) return terapkan(tautan);
        kartu.forEach((k, i) => { k.style.viewTransitionName = `kartu-${i}`; });
        document.documentElement.classList.add('transisi-dalam');
        document.startViewTransition(() => terapkan(tautan)).finished.then(() => {
            kartu.forEach((k) => { k.style.viewTransitionName = ''; });
            document.documentElement.classList.remove('transisi-dalam');
        });
    });
})();
