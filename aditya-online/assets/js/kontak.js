// Pesan disusun langsung di gelembung obrolan, lalu dibuka di WhatsApp atau email milik pengunjung.
(function () {
    const formulir = document.querySelector('[data-kontak]');
    const gelembung = document.querySelector('[data-pratinjau]');
    formulir.hidden = false;

    function susun() {
        const nama = formulir.nama.value.trim();
        const pesan = formulir.pesan.value.trim();
        const salam = nama ? teks(`Halo Aditya, saya ${nama}.`, `Hi Aditya, I’m ${nama}.`) : teks('Halo Aditya!', 'Hi Aditya!');
        return { nama, pesan, topik: formulir.topik.value, isi: `${salam}\n${formulir.topik.value}.${pesan ? `\n\n${pesan}` : ''}` };
    }

    const perbarui = () => { gelembung.textContent = susun().isi; };
    formulir.addEventListener('input', perbarui);
    perbarui();

    formulir.addEventListener('submit', (e) => {
        e.preventDefault();
        const { nama, pesan, topik, isi } = susun();
        if (e.submitter && e.submitter.value === 'email') {
            location.href = `mailto:${formulir.dataset.email}?subject=${encodeURIComponent(`${topik}, ${nama}`)}&body=${encodeURIComponent(pesan)}`;
            return;
        }
        window.open(`https://wa.me/${formulir.dataset.wa}?text=${encodeURIComponent(isi)}`, '_blank', 'noopener');
    });

    const salin = document.querySelector('[data-salin]');
    if (salin && navigator.clipboard) {
        salin.hidden = false;
        salin.addEventListener('click', async () => {
            const awal = salin.textContent;
            await navigator.clipboard.writeText(salin.dataset.salin);
            salin.textContent = salin.dataset.selesai;
            setTimeout(() => { salin.textContent = awal; }, 1800);
        });
    }
})();
