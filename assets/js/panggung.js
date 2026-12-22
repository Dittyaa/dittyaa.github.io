/*
 * Panggung 3D di beranda, WebGL murni tanpa pustaka.
 * Sekelompok titik yang sama berubah bentuk mengikuti scroll:
 *   0 nama "ADITYA"   1 tumpukan boks yang diratakan   2 gelombang sensor   3 klaster kalimat
 */
(function () {
    const akar = document.querySelector('[data-panggung]');
    const layar = akar.querySelector('.panggung-layar');
    const kanvas = akar.querySelector('canvas');
    const tirai = akar.querySelector('.panggung-tirai');
    const label = [...akar.querySelectorAll('.label-klaster')];
    const babak = [...akar.querySelectorAll('[data-babak]')];
    const gl = kanvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });

    const WARNA_LATAR = ['var(--dasar)', 'var(--biru)', 'var(--oranye)', 'var(--pink)'];
    const JUMLAH = innerWidth < 700 ? 6500 : 14000;
    const JARAK_KAMERA = 3.2;
    const KLASTER = [[-0.62, 0.4, 0.1], [0.42, 0.5, -0.25], [-0.42, -0.42, 0.25], [0.12, -0.02, 0.35], [1.0, -0.62, 0]];
    const LABEL_KLASTER = [0, 3, 4];

    let lebar = 1, tinggi = 1, rasio = 1, tegak = false;
    let kini = 0, kiniRata = 0, masuk = 0;
    let mutu = 1, hitungan = 0, lamaFrame = 0, frameLalu = 0;
    const tikus = { x: 0, y: 0, halusX: 0, halusY: 0, kuat: 0, sasaran: 0 };
    const ledakan = [];

    const acak = Math.random;
    const campur = (a, b, t) => a + (b - a) * t;
    const lembut = (t) => t * t * (3 - 2 * t);

    function bacaWarna(nama) {
        const heks = getComputedStyle(document.documentElement).getPropertyValue(nama).trim();
        return [1, 3, 5].map((i) => parseInt(heks.slice(i, i + 2), 16));
    }

    /** Posisi scroll diterjemahkan ke nilai 0 sampai 3, plus kemajuan perataan boks di babak pertama. */
    function bacaScroll() {
        let nilai = 0;
        let rata = 0;
        babak.forEach((b, i) => {
            const k = b.getBoundingClientRect();
            nilai += jepit((innerHeight * 0.95 - k.top) / (innerHeight * 0.95));
            if (i === 0) rata = jepit((-k.top + innerHeight * 0.05) / (k.height - innerHeight * 1.15));
        });
        return { nilai, rata };
    }

    /** Warna babak berikutnya naik dari bawah seperti gelombang dan menutup warna sebelumnya. */
    function gambarLatar(t) {
        const i = Math.min(2, Math.floor(t));
        const f = jepit(t - i);
        layar.style.backgroundColor = WARNA_LATAR[i];
        tirai.style.backgroundColor = WARNA_LATAR[i + 1];
        tirai.style.clipPath = `ellipse(${60 + f * 130}% ${f * 175}% at 50% 100%)`;
    }

    if (!gl) {
        Detak.ikut(() => gambarLatar(bacaScroll().nilai));
        return;
    }

    // ---------- Bentuk ----------
    /** Titik di dalam huruf, x dari -1 sampai 1. */
    function bentukNama(baris) {
        const c = document.createElement('canvas');
        c.width = 1400;
        c.height = 420 * baris.length;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        const setel = (px) => { g.font = `900 ${px}px "Mona Sans"`; if ('fontStretch' in g) g.fontStretch = 'expanded'; };
        setel(300);
        const ukuran = 300 * 1370 / Math.max(...baris.map((b) => g.measureText(b).width));
        setel(ukuran);
        const jarak = ukuran * 0.8;
        const atas = (c.height - jarak * baris.length) / 2 + jarak * 0.92;
        baris.forEach((b, i) => g.fillText(b, 700, atas + i * jarak));

        const piksel = g.getImageData(0, 0, c.width, c.height).data;
        const isi = [];
        for (let y = 0; y < c.height; y += 2) {
            for (let x = 0; x < c.width; x += 2) {
                if (piksel[(y * c.width + x) * 4 + 3] > 140) isi.push(x, y);
            }
        }
        const hasil = new Float32Array(JUMLAH * 3);
        for (let i = 0; i < JUMLAH; i++) {
            const p = Math.floor(acak() * isi.length / 2) * 2;
            hasil[i * 3] = (isi[p] + acak() * 2 - 700) / 700;
            hasil[i * 3 + 1] = -(isi[p + 1] + acak() * 2 - c.height / 2) / 700;
            hasil[i * 3 + 2] = (acak() - 0.5) * 0.16;
        }
        return hasil;
    }

    /** Titik di permukaan kubus, lebih rapat di rusuknya supaya bentuknya terbaca. */
    function titikKubus(s) {
        const p = [acak() - 0.5, acak() - 0.5, acak() - 0.5];
        const sumbu = Math.floor(acak() * 3);
        p[sumbu] = acak() < 0.5 ? -0.5 : 0.5;
        if (acak() < 0.55) p[(sumbu + 1) % 3] = acak() < 0.5 ? -0.5 : 0.5;
        return p.map((n) => n * s);
    }

    function bentukBoks() {
        const asli = [9, 2, 6, 1, 8, 4, 3, 7];
        const RATA = 5;
        const s = 0.2;
        const lubang = [];
        asli.forEach((n, k) => { for (let b = n; b < RATA; b++) lubang.push([k, b]); });
        const boks = [];
        asli.forEach((n, k) => {
            for (let b = 0; b < n; b++) boks.push({ dari: [k, b], ke: b < RATA ? [k, b] : lubang.shift(), lebih: b >= RATA });
        });
        const letak = ([k, b]) => [(k - 3.5) * s * 1.18, (b - 3.4) * s * 1.08, 0];
        const a = new Float32Array(JUMLAH * 3);
        const z = new Float32Array(JUMLAH * 3);
        const tanda = new Float32Array(JUMLAH);
        for (let i = 0; i < JUMLAH; i++) {
            const b = boks[i % boks.length];
            const t = titikKubus(s * 0.94);
            letak(b.dari).forEach((n, k) => { a[i * 3 + k] = n + t[k]; });
            letak(b.ke).forEach((n, k) => { z[i * 3 + k] = n + t[k]; });
            tanda[i] = b.lebih ? 1 : 0;
        }
        return { a, z, tanda };
    }

    /** Barisan garis sensor. y dihitung di shader supaya terus bergerak. */
    function bentukGelombang() {
        const BARIS = 30;
        const hasil = new Float32Array(JUMLAH * 3);
        const tanda = new Float32Array(JUMLAH);
        for (let i = 0; i < JUMLAH; i++) {
            const aneh = i % 11 === 0;
            const b = aneh ? 21 : i % BARIS;
            hasil[i * 3] = acak() * 2 - 1;
            hasil[i * 3 + 1] = 0;
            hasil[i * 3 + 2] = (b / (BARIS - 1) - 0.5) * 1.9;
            tanda[i] = aneh ? 1 : 0;
        }
        return { hasil, tanda };
    }

    function bentukKlaster() {
        const hasil = new Float32Array(JUMLAH * 3);
        const tanda = new Float32Array(JUMLAH);
        const normal = () => Math.sqrt(-2 * Math.log(1 - acak())) * Math.cos(2 * Math.PI * acak());
        for (let i = 0; i < JUMLAH; i++) {
            const k = i % 13 === 0 ? 4 : i % 4;
            const lebarK = k === 4 ? 0.07 : 0.17;
            for (let n = 0; n < 3; n++) hasil[i * 3 + n] = KLASTER[k][n] + normal() * lebarK;
            tanda[i] = k;
        }
        return { hasil, tanda };
    }

    // ---------- Shader ----------
    const VERTEX = `
        attribute vec3 aNama, aBoks, aBoksRata, aGelombang, aKlaster;
        attribute vec4 aSifat;    // acak, warna nama, boks berlebih, sinyal aneh
        attribute float aGrup;
        uniform float uT, uRata, uWaktu, uMasuk, uRasio, uUkuran, uSkalaNama, uAduk, uKuat, uTegak;
        uniform vec3 uLetak, uKlik[3];
        uniform vec2 uTikus;
        uniform mat3 uPutar;
        uniform vec3 uTinta;
        varying vec3 vWarna;

        const vec3 BIRU = vec3(0.184, 0.302, 1.0);
        const vec3 ORANYE = vec3(1.0, 0.42, 0.173);
        const vec3 PINK = vec3(1.0, 0.45, 0.8);
        const vec3 KUNING = vec3(1.0, 0.831, 0.231);
        const vec3 HITAM = vec3(0.051, 0.055, 0.078);
        const vec3 PUTIH = vec3(1.0);

        float tahap(float n) { return smoothstep(0.0, 1.0, clamp(n * 1.7 - aSifat.x * 0.7, 0.0, 1.0)); }

        void main() {
            float r = aSifat.x;
            float k1 = tahap(clamp(uT, 0.0, 1.0));
            float k2 = tahap(clamp(uT - 1.0, 0.0, 1.0));
            float k3 = tahap(clamp(uT - 2.0, 0.0, 1.0));

            vec3 tebar = vec3(sin(r * 91.0), cos(r * 57.0), sin(r * 33.0)) * (1.6 + 1.4 * fract(r * 7.0));
            vec3 nama = mix(tebar, aNama * uSkalaNama, tahap(uMasuk));
            nama.y += sin(uWaktu * 1.3 + aNama.x * 4.0) * 0.012;

            float m = smoothstep(0.0, 1.0, clamp(uRata * 1.35 - aBoksRata.x * 0.12 - 0.12, 0.0, 1.0));
            vec3 boks = mix(aBoks, aBoksRata, m);
            boks.z += sin(m * 3.1416) * aSifat.z * 0.65;
            boks.y += sin(m * 3.1416) * aSifat.z * 0.35;

            float x = aGelombang.x;
            float z = aGelombang.z;
            float tepi = 1.0 - x * x * 0.55;
            float y = sin(x * 5.0 + uWaktu * 1.4 + z * 2.2) * 0.1 + sin(x * 11.0 - uWaktu * 0.9 + z * 6.0) * 0.045;
            float lonjak = pow(max(0.0, sin(x * 3.4 - uWaktu * 1.5)), 12.0) * aSifat.w;
            vec3 gelombang = vec3(x * uRasio * 1.5, y * tepi + lonjak * 0.62, z);

            vec3 klaster = aKlaster + vec3(sin(uWaktu * 0.8 + r * 40.0), cos(uWaktu * 0.7 + r * 60.0), sin(uWaktu + r * 20.0)) * 0.018;
            klaster += normalize(KLASTER_JAUH) * step(3.5, aGrup) * (0.06 + 0.06 * sin(uWaktu * 1.2));

            vec3 p = mix(mix(mix(nama, boks, k1), gelombang, k2), klaster, k3);
            float aduk = sin(k1 * 3.1416) + sin(k2 * 3.1416) + sin(k3 * 3.1416);
            p += vec3(sin(r * 40.0 + uWaktu), cos(r * 57.0 + uWaktu * 1.2), sin(r * 23.0)) * (aduk * 0.42 + uAduk * 0.1);

            vec3 q = uPutar * p;
            float dalam = ${JARAK_KAMERA.toFixed(1)} / (${JARAK_KAMERA.toFixed(1)} - q.z * uLetak.z);
            vec2 s = q.xy * dalam * uLetak.z + uLetak.xy;

            vec2 d = s - uTikus;
            float j = length(d) + 0.0001;
            float dorong = exp(-j * j / 0.055) * uKuat;
            s += d / j * dorong * 0.2;
            for (int i = 0; i < 3; i++) {
                vec2 e = s - uKlik[i].xy;
                float je = length(e) + 0.0001;
                float umur = uKlik[i].z;
                float gelang = exp(-pow((je - umur * 2.6) / 0.24, 2.0)) * (1.0 - umur) + exp(-je * 2.2) * sin(min(1.0, umur * 1.15) * 3.1416) * 1.3;
                s += e / je * gelang * step(0.0, umur) * step(umur, 1.0) * (0.35 + r * 0.55);
                dorong += gelang * step(0.0, umur) * step(umur, 1.0) * 0.5;
            }

            gl_Position = vec4(s.x / uRasio, s.y, 0.0, 1.0);
            float besar = uUkuran * dalam * (0.65 + 0.7 * fract(r * 13.0));
            // Titik gelombang menghilang di area teks supaya tetap terbaca
            float dekatTeks = (1.0 - smoothstep(-0.35, 0.12, s.x / uRasio + uTegak * 2.0 * step(0.0, s.y) - uTegak * 2.0 * step(s.y, 0.0))) * (1.0 - smoothstep(0.0, 0.42, s.y));
            besar *= 1.0 - dekatTeks * k2 * (1.0 - k3);
            besar *= 1.0 + aSifat.w * k2 * (1.0 - k3) * 1.1 + step(3.5, aGrup) * k3 * 0.5;
            gl_PointSize = besar * (1.0 + dorong * 0.9);

            vec3 wNama = aSifat.y < 0.5 ? uTinta : (aSifat.y < 1.5 ? BIRU : (aSifat.y < 2.5 ? ORANYE : PINK));
            vec3 wBoks = mix(PUTIH, KUNING, aSifat.z);
            vec3 wGelombang = mix(HITAM, PUTIH, aSifat.w);
            vec3 wKlaster = aGrup < 0.5 ? HITAM : (aGrup < 1.5 ? BIRU : (aGrup < 2.5 ? ORANYE : (aGrup < 3.5 ? HITAM : PUTIH)));
            vWarna = mix(mix(mix(wNama, wBoks, k1), wGelombang, k2), wKlaster, k3);
        }
    `.replace('KLASTER_JAUH', `vec3(${KLASTER[4].map((n) => n.toFixed(3)).join()})`);

    const FRAGMENT = `
        precision mediump float;
        varying vec3 vWarna;
        void main() {
            float a = 1.0 - smoothstep(0.42, 0.5, length(gl_PointCoord - 0.5));
            if (a < 0.02) discard;
            gl_FragColor = vec4(vWarna * a, a);
        }
    `;

    function rakit(jenis, sumber) {
        const s = gl.createShader(jenis);
        gl.shaderSource(s, sumber);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
    }

    const program = gl.createProgram();
    gl.attachShader(program, rakit(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, rakit(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const u = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
        const nama = gl.getActiveUniform(program, i).name;
        u[nama.replace('[0]', '')] = gl.getUniformLocation(program, nama);
    }

    const penyangga = {};
    function isiAtribut(nama, data, ukuran) {
        const letak = gl.getAttribLocation(program, nama);
        penyangga[nama] = penyangga[nama] || gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, penyangga[nama]);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(letak);
        gl.vertexAttribPointer(letak, ukuran, gl.FLOAT, false, 0, 0);
    }

    const boks = bentukBoks();
    const gelombang = bentukGelombang();
    const klaster = bentukKlaster();
    const sifat = new Float32Array(JUMLAH * 4);
    for (let i = 0; i < JUMLAH; i++) {
        const warna = acak();
        sifat.set([acak(), warna < 0.46 ? 0 : 1 + Math.floor((warna - 0.46) / 0.1801), boks.tanda[i], gelombang.tanda[i]], i * 4);
    }
    isiAtribut('aBoks', boks.a, 3);
    isiAtribut('aBoksRata', boks.z, 3);
    isiAtribut('aGelombang', gelombang.hasil, 3);
    isiAtribut('aKlaster', klaster.hasil, 3);
    isiAtribut('aGrup', klaster.tanda, 1);
    isiAtribut('aSifat', sifat, 4);

    function ukur() {
        const dpr = Math.min(devicePixelRatio || 1, 2) * mutu;
        lebar = layar.clientWidth;
        tinggi = layar.clientHeight;
        rasio = lebar / tinggi;
        kanvas.width = lebar * dpr;
        kanvas.height = tinggi * dpr;
        gl.viewport(0, 0, kanvas.width, kanvas.height);
        gl.uniform1f(u.uRasio, rasio);
        const baru = rasio < 0.85;
        gl.uniform1f(u.uTegak, baru ? 1 : 0);
        if (baru !== tegak || !penyangga.aNama) {
            tegak = baru;
            isiAtribut('aNama', bentukNama(tegak ? ['ADI', 'TYA'] : ['ADITYA']), 3);
        }
        gl.uniform1f(u.uSkalaNama, tegak ? rasio * 0.9 : Math.min(rasio * 0.93, 2.6));
        gl.uniform1f(u.uUkuran, dpr * Math.max(2.4, Math.min(lebar, 1700) * (tegak ? 0.0085 : 0.0034)) / Math.sqrt(Math.max(mutu, 0.4)));
    }

    // Letak [x, y, skala], putaran [rx, ry] untuk tiap babak
    const tata = () => (tegak
        ? { letak: [[0, 0.12, 1], [0, 0.5, 0.5], [0, 0.42, 0.72], [-0.02, 0.5, 0.42]], putar: [[0, 0], [0.28, -0.5], [0.5, 0.25], [0.15, 0]] }
        : { letak: [[0, 0.1, 1], [rasio * 0.5, -0.06, 0.78], [0, 0.26, 1.05], [rasio * 0.38, 0.08, 0.82]], putar: [[0, 0], [0.3, -0.62], [0.5, 0.2], [0.12, 0]] });

    function matriks(rx, ry) {
        const [sx, cx, sy, cy] = [Math.sin(rx), Math.cos(rx), Math.sin(ry), Math.cos(ry)];
        return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    }

    function kePiksel(p, m, letak) {
        const x = m[0] * p[0] + m[3] * p[1] + m[6] * p[2];
        const y = m[1] * p[0] + m[4] * p[1] + m[7] * p[2];
        const z = m[2] * p[0] + m[5] * p[1] + m[8] * p[2];
        const k = JARAK_KAMERA / (JARAK_KAMERA - z * letak[2]) * letak[2];
        return [((x * k + letak[0]) / rasio * 0.5 + 0.5) * lebar, (0.5 - (y * k + letak[1]) * 0.5) * tinggi];
    }

    let terlihat = true;
    new IntersectionObserver(([d]) => { terlihat = d.isIntersecting; }).observe(akar);

    /** Perangkat yang berat menggambarnya otomatis diberi resolusi dan jumlah titik lebih rendah. */
    function sesuaikanMutu() {
        const kiniMs = performance.now();
        const lama = kiniMs - frameLalu;
        frameLalu = kiniMs;
        if (lama > 1000) return;
        lamaFrame += lama;
        if (++hitungan < 24) return;
        if (lamaFrame / hitungan > 34 && mutu > 0.35) {
            mutu *= 0.7;
            ukur();
        }
        hitungan = 0;
        lamaFrame = 0;
    }

    function gambar(beda, waktu) {
        if (!terlihat) return;
        sesuaikanMutu();
        const gerak = bergerak();
        const scroll = bacaScroll();
        const laju = gerak ? 1 - Math.exp(-beda * 7) : 1;
        kini = campur(kini, gerak ? scroll.nilai : Math.round(scroll.nilai), laju);
        kiniRata = campur(kiniRata, scroll.rata, laju);
        masuk = gerak ? Math.min(1, masuk + beda / 1.9) : 1;
        tikus.halusX = campur(tikus.halusX, tikus.x, 0.12);
        tikus.halusY = campur(tikus.halusY, tikus.y, 0.12);
        tikus.kuat = campur(tikus.kuat, gerak ? tikus.sasaran : 0, 0.1);

        const i = Math.min(2, Math.floor(kini));
        const f = lembut(jepit(kini - i));
        const { letak, putar } = tata();
        const l = letak[i].map((n, k) => campur(n, letak[i + 1][k], f));
        const rx = campur(putar[i][0], putar[i + 1][0], f) - tikus.halusY * 0.18;
        const ry = campur(putar[i][1], putar[i + 1][1], f) + tikus.halusX / rasio * 0.38 + (gerak ? jepit(kini - 2) * Math.sin(waktu * 0.35) * 0.45 : 0);
        const m = matriks(rx, ry);

        for (let n = ledakan.length - 1; n >= 0; n--) {
            ledakan[n].umur += beda / 1.5;
            if (ledakan[n].umur > 1) ledakan.splice(n, 1);
        }
        const klik = [0, 1, 2].flatMap((n) => (ledakan[n] ? [ledakan[n].x, ledakan[n].y, ledakan[n].umur] : [0, 0, -1]));

        gl.uniform1f(u.uT, kini);
        gl.uniform1f(u.uRata, kiniRata);
        gl.uniform1f(u.uWaktu, gerak ? waktu % 1000 : 0);
        gl.uniform1f(u.uMasuk, masuk);
        gl.uniform1f(u.uAduk, gerak ? Math.min(1.5, Math.abs(Gulir.cepat)) * 0.5 : 0);
        gl.uniform1f(u.uKuat, tikus.kuat);
        gl.uniform2f(u.uTikus, tikus.halusX, tikus.halusY);
        gl.uniform3fv(u.uLetak, l);
        gl.uniform3fv(u.uKlik, klik);
        gl.uniformMatrix3fv(u.uPutar, false, m);
        gl.uniform3fv(u.uTinta, bacaWarna('--tinta').map((n) => n / 255));
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, Math.round(JUMLAH * Math.max(0.5, mutu)));
        gambarLatar(kini);

        label.forEach((e, n) => {
            const tampil = kini > 2.8;
            e.style.opacity = tampil ? 1 : 0;
            if (!tampil) return;
            const [x, y] = kePiksel(KLASTER[LABEL_KLASTER[n]], m, l);
            const batas = lebar - e.offsetWidth - 12;
            e.style.transform = `translate(${jepit(x - e.offsetWidth / 2, 12, batas)}px, ${y - tinggi * (tegak ? 0.07 : 0.17)}px)`;
        });
    }

    function posisi(e) {
        const k = layar.getBoundingClientRect();
        return [((e.clientX - k.left) / lebar * 2 - 1) * rasio, 1 - (e.clientY - k.top) / tinggi * 2];
    }
    akar.addEventListener('pointermove', (e) => { [tikus.x, tikus.y] = posisi(e); tikus.sasaran = 1; });
    ['pointerleave', 'pointercancel'].forEach((n) => akar.addEventListener(n, () => { tikus.sasaran = 0; }));
    akar.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') tikus.sasaran = 0; });
    akar.addEventListener('click', (e) => {
        if (!bergerak() || e.target.closest('a, button')) return;
        const [x, y] = posisi(e);
        ledakan.push({ x, y, umur: 0 });
        if (ledakan.length > 3) ledakan.shift();
    });

    document.fonts.load('900 100px "Mona Sans"').finally(() => {
        ukur();
        new ResizeObserver(ukur).observe(layar);
        Detak.ikut(gambar);
    });
})();
