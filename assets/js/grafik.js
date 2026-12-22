// Pembantu kecil untuk menggambar grafik SVG. Dipakai heijunka.js dan sensor.js.
const Grafik = {
    el(tag, atribut, induk) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Grafik.atur(node, atribut);
        if (induk) induk.append(node);
        return node;
    },

    atur(node, atribut) {
        for (const [nama, nilai] of Object.entries(atribut)) {
            if (nama === 'teks') node.textContent = nilai;
            else node.setAttribute(nama, nilai);
        }
    },

    /** Memanggil gambar(lebar) sekali di awal dan setiap lebar wadah berubah. */
    pantau(wadah, gambar) {
        let lebar = 0;
        new ResizeObserver(() => {
            if (wadah.clientWidth === lebar) return;
            lebar = wadah.clientWidth;
            gambar(lebar);
        }).observe(wadah);
    },

    /** Kotak keterangan yang mengikuti titik (x, y) dan tidak keluar dari wadah. */
    keterangan(wadah) {
        const kotak = document.createElement('div');
        kotak.className = 'keterangan';
        kotak.hidden = true;
        wadah.append(kotak);
        return {
            tampil(x, y, isi) {
                kotak.textContent = isi;
                kotak.hidden = false;
                const kiri = Math.max(0, Math.min(wadah.clientWidth - kotak.offsetWidth, x - kotak.offsetWidth / 2));
                kotak.style.transform = `translate(${kiri}px, ${Math.max(0, y - kotak.offsetHeight - 10)}px)`;
            },
            tutup() { kotak.hidden = true; },
        };
    },
};
