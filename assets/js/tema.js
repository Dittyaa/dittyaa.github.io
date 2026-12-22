// Dimuat di <head> supaya tema dan pilihan animasi sudah terpasang sebelum halaman digambar.
(function () {
    const akar = document.documentElement;
    const baca = (kunci) => { try { return localStorage.getItem(kunci); } catch (e) { return null; } };
    akar.dataset.tema = baca('tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang');
    akar.dataset.gerak = baca('gerak') || (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'tidak' : 'ya');
    akar.classList.add('js');
})();
