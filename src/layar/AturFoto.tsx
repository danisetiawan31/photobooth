import { type CSSProperties, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  type Aturan,
  gantiOrang,
  halangan,
  HURUF_FOTO,
  type IsiKotak,
  kotakFrame,
  MAKS_TAMBAHAN,
  NOMOR_FOTO,
  type NomorFoto,
  pasang,
  sama,
  type Susunan,
  susunanAwal,
  susunanSama,
} from '../atur/susunan';
import { type Bahan, ubahBahan } from '../cetak/bahan';
import { siapkanFrame } from '../cetak/cetak';
import {
  type Frame,
  type Isian,
  type JenisFrame,
  LEBAR_CETAK,
  type LetakFoto,
  type Orang,
  TINGGI_CETAK,
} from '../frame/frame';
import type { Kamera } from '../kamera/useKamera';
import { sebutDia, sebutKamu, useNama } from '../nama/nama';
import { FotoKecil } from './FotoKecil';
import { IkonBalik, IkonKanan, IkonKembali, IkonKiri, IkonTambah } from './Ikon';
import { PratinjauFrame } from './PratinjauFrame';
import { TambahFoto } from './TambahFoto';

type Saringan = JenisFrame | 'semua';
const SARINGAN: readonly { readonly id: Saringan; readonly nama: string }[] = [
  { id: 'semua', nama: 'Semua' },
  { id: 'keren', nama: 'Keren' },
  { id: 'musik', nama: 'Musik' },
  { id: 'lucu', nama: 'Lucu' },
];
const ORANG = ['dani', 'nasywa'] as const satisfies readonly Orang[];
const JARAK_GESER = 40;
const JEDA_SIAPKAN = 400;

interface Props {
  readonly semua: readonly Frame[];
  readonly pilihan: Frame;
  readonly bahan: Bahan;
  readonly isian: Isian;
  readonly susunanUntuk: (frame: Frame) => Susunan;
  /** Pemakai HP ini di foto jauhan. Foto tambahannya menjadi miliknya. */
  readonly aku?: Orang;
  readonly kamera: Kamera;
  readonly gagal: boolean;
  readonly mencetak: boolean;
  readonly kembali: { readonly tombol: string; readonly onKembali: () => void };
  readonly onPilih: (frame: Frame) => void;
  readonly onSusun: (susunan: Susunan) => void;
  readonly onTambah: (foto: HTMLCanvasElement) => void;
  readonly onCetak: () => void;
}

/** Salinan kecil supaya semua pratinjau tidak berat di HP. */
function kecilkan(asal: HTMLCanvasElement): HTMLCanvasElement {
  const skala = Math.min(1, 640 / Math.max(asal.width, asal.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(asal.width * skala);
  kanvas.height = Math.round(asal.height * skala);
  const c = kanvas.getContext('2d');
  if (c) {
    c.imageSmoothingQuality = 'high';
    c.drawImage(asal, 0, 0, kanvas.width, kanvas.height);
  }
  return kanvas;
}

/** Tombol transparan tepat di atas kotak fotonya, ikut miring bila kotaknya miring. */
function letakTombol({ w, h, m: [a, b, c, d, x, y] }: LetakFoto): CSSProperties {
  return {
    left: `${(x / LEBAR_CETAK) * 100}%`,
    top: `${(y / TINGGI_CETAK) * 100}%`,
    width: `${((w * Math.hypot(a, b)) / LEBAR_CETAK) * 100}%`,
    height: `${((h * Math.hypot(c, d)) / TINGGI_CETAK) * 100}%`,
    rotate: `${Math.atan2(b, a)}rad`,
  };
}

const isiUntuk = (foto: NomorFoto, milik: Orang | undefined): IsiKotak =>
  milik ? { foto, milik } : { foto };
const huruf = (foto: NomorFoto) => `Foto ${HURUF_FOTO[foto]}`;
const kapital = (teks: string) => teks.charAt(0).toUpperCase() + teks.slice(1);

/** Memilih frame sekaligus foto yang dipakai di tiap kotaknya. */
export function AturFoto(props: Props) {
  const { semua, pilihan, bahan, isian, susunanUntuk, aku, kamera, gagal, mencetak } = props;
  const { kembali, onPilih, onSusun, onTambah, onCetak } = props;
  const namaTamu = useNama();
  const tamu = aku === 'dani' ? sebutDia(namaTamu) : sebutKamu(namaTamu);
  const sebut = (orang: Orang) => (orang === 'dani' ? 'Dani' : tamu);

  const kecil = useMemo(() => ubahBahan(bahan, kecilkan), [bahan]);
  const [saringan, setSaringan] = useState<Saringan>('semua');
  const [aktif, setAktif] = useState(0);
  const [pesan, setPesan] = useState<string | null>(null);
  const [menambah, setMenambah] = useState(false);
  const awalGeser = useRef<number | null>(null);
  const baruGeser = useRef(false);

  const tampil = saringan === 'semua' ? semua : semua.filter((f) => f.jenis === saringan);
  const letak = tampil.findIndex((f) => f.id === pilihan.id);

  const aturan: Aturan = {
    frame: pilihan,
    jenis: bahan.jenis,
    tambahan: bahan.tambahan.map((t) => t.milik),
  };
  const susunan = susunanUntuk(pilihan);
  const kini = susunan[aktif];
  const milik = kini?.milik;

  // Gambar penuh frame yang sedang dilihat diunduh lebih dulu, supaya mencetaknya cepat.
  useEffect(() => {
    const jeda = setTimeout(() => {
      siapkanFrame(pilihan, isian).catch(() => undefined);
    }, JEDA_SIAPKAN);
    return () => {
      clearTimeout(jeda);
    };
  }, [pilihan, isian]);

  const gantiFrame = (frame: Frame) => {
    setAktif(0);
    setPesan(null);
    onPilih(frame);
  };
  const pindah = (arah: 1 | -1) => {
    const tujuan = tampil[(letak + arah + tampil.length) % tampil.length];
    if (tujuan && tujuan.id !== pilihan.id && !mencetak) gantiFrame(tujuan);
  };
  const saring = (jenis: Saringan) => {
    setSaringan(jenis);
    if (jenis === 'semua' || pilihan.jenis === jenis) return;
    const pertama = semua.find((f) => f.jenis === jenis);
    if (pertama) gantiFrame(pertama);
  };
  const ubah = (baru: Susunan, kabar: string | null = null) => {
    setPesan(kabar);
    if (baru !== susunan) onSusun(baru);
  };

  const pilihFoto = (foto: NomorFoto) => {
    const isi = isiUntuk(foto, milik);
    switch (halangan(aturan, aktif, isi)) {
      case 'hati':
        setPesan('Hati harus berdua, ya');
        return;
      case 'milik-lain': {
        const pemilik = aturan.tambahan[foto - 4];
        const nama = pemilik ? sebut(pemilik) : '';
        setPesan(milik ? `${huruf(foto)} milik ${nama}` : `${huruf(foto)} hanya ada ${nama}`);
        return;
      }
      case null:
        ubah(pasang(aturan, susunan, aktif, isi));
    }
  };

  const terimaFoto = (foto: HTMLCanvasElement) => {
    const nomor: NomorFoto = bahan.tambahan.length === 0 ? 4 : 5;
    onTambah(foto);
    tutupKamera();
    // Setengah hati tidak diganti otomatis, karena pasangannya akan ikut hilang.
    if (milik === aku && !(milik && kini.foto === 0)) {
      const baru = { ...aturan, tambahan: [...aturan.tambahan, aku] };
      ubah(
        pasang(baru, susunan, aktif, isiUntuk(nomor, milik)),
        `${huruf(nomor)} langsung dipasang`,
      );
    } else if (aku) {
      setPesan(`${huruf(nomor)} masuk ke foto ${sebut(aku)}`);
    }
  };
  const tutupKamera = () => {
    setMenambah(false);
    kamera.matikan();
  };

  const selesaiGeser = (e: PointerEvent) => {
    if (awalGeser.current === null) return;
    const jauh = e.clientX - awalGeser.current;
    awalGeser.current = null;
    if (Math.abs(jauh) < JARAK_GESER) return;
    baruGeser.current = true;
    pindah(jauh < 0 ? 1 : -1);
  };

  const nomorTampil = NOMOR_FOTO.slice(0, 4 + bahan.tambahan.length);

  return (
    <main className="atur">
      <div className="jenis" role="group" aria-label="Jenis frame">
        {SARINGAN.map((j) => (
          <button
            key={j.id}
            type="button"
            aria-pressed={saringan === j.id}
            disabled={mencetak}
            onClick={() => {
              saring(j.id);
            }}
          >
            {j.nama}
          </button>
        ))}
      </div>

      <h1 aria-live="polite">{pilihan.nama}</h1>

      <div
        className="deret"
        onPointerDown={(e) => {
          awalGeser.current = e.clientX;
          baruGeser.current = false;
        }}
        onPointerUp={selesaiGeser}
        onPointerCancel={() => {
          awalGeser.current = null;
        }}
      >
        {tampil.map((f, i) => {
          const tengah = i === letak;
          return (
            <div
              key={f.id}
              className="kartu"
              role="group"
              aria-label={f.nama}
              aria-current={tengah}
              data-sisi={tengah ? 'tengah' : i < letak ? 'kiri' : 'kanan'}
            >
              <PratinjauFrame bahan={kecil} frame={f} susunan={susunanUntuk(f)} isian={isian} />
              {tengah &&
                kotakFrame(aturan).map((kotak, n) => (
                  <button
                    key={f.kotak[n]}
                    type="button"
                    className="kotak"
                    style={letakTombol(kotak)}
                    aria-label={f.kotak[n]}
                    aria-pressed={n === aktif}
                    disabled={mencetak}
                    onClick={() => {
                      // Menggeser di atas kotak bukan berarti memilih kotak itu.
                      if (baruGeser.current) return;
                      setAktif(n);
                      setPesan(null);
                    }}
                  />
                ))}
            </div>
          );
        })}
        <button
          type="button"
          className="bulat mundur"
          aria-label="Frame sebelumnya"
          disabled={mencetak || tampil.length < 2}
          onClick={() => {
            pindah(-1);
          }}
        >
          <IkonKiri />
        </button>
        <button
          type="button"
          className="bulat maju"
          aria-label="Frame berikutnya"
          disabled={mencetak || tampil.length < 2}
          onClick={() => {
            pindah(1);
          }}
        >
          <IkonKanan />
        </button>
        <button
          type="button"
          className="bulat mundur pojok"
          aria-label={kembali.tombol}
          disabled={mencetak}
          onClick={kembali.onKembali}
        >
          <IkonKembali />
        </button>
        {!susunanSama(susunan, susunanAwal(aturan)) && (
          <button
            type="button"
            className="bulat maju pojok"
            aria-label="Kembalikan susunan awal"
            disabled={mencetak}
            onClick={() => {
              ubah(susunanAwal(aturan));
            }}
          >
            <IkonBalik />
          </button>
        )}
      </div>

      <div className="tentang-kotak">
        <p aria-live="polite">
          <strong>{pilihan.kotak[aktif]}</strong>
          {pesan ?? (milik ? 'Ketuk foto di bawah' : 'Ketuk foto di bawah untuk mengganti')}
        </p>
        {milik && (
          <div className="orang" role="group" aria-label="Foto siapa">
            {ORANG.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={o === milik}
                disabled={mencetak}
                onClick={() => {
                  ubah(gantiOrang(aturan, susunan, aktif, o));
                }}
              >
                {kapital(sebut(o))}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pilihan-foto" role="group" aria-label="Foto yang bisa dipakai">
        {nomorTampil.map((foto) => {
          const isi = isiUntuk(foto, milik);
          const kunci = halangan(aturan, aktif, isi) !== null;
          const dipakai = susunan.some((s, i) => i !== aktif && sama(s, isi));
          return (
            <button
              key={foto}
              type="button"
              aria-label={dipakai && !kunci ? `${huruf(foto)}, sudah dipakai` : huruf(foto)}
              aria-pressed={sama(kini, isi)}
              aria-disabled={kunci}
              data-dipakai={dipakai && !kunci}
              disabled={mencetak}
              onClick={() => {
                pilihFoto(foto);
              }}
            >
              <FotoKecil
                bahan={kecil}
                isi={foto > 3 ? isiUntuk(foto, aturan.tambahan[foto - 4]) : isi}
              />
              {HURUF_FOTO[foto]}
            </button>
          );
        })}
        {bahan.tambahan.length < MAKS_TAMBAHAN && (
          <button
            type="button"
            className="tambah-lagi"
            aria-label="Tambah foto dari kamera"
            disabled={mencetak}
            onClick={() => {
              setMenambah(true);
              if (kamera.status.jenis !== 'hidup') void kamera.nyalakan();
            }}
          >
            <span className="foto-kecil">
              <IkonTambah />
            </span>
            Tambah
          </button>
        )}
      </div>

      <div className="bawah">
        {gagal && (
          <p className="kecil" role="alert">
            Framenya belum termuat. Fotonya aman, periksa internet lalu coba lagi.
          </p>
        )}
        <button type="button" className="utama" disabled={mencetak} onClick={onCetak}>
          {mencetak ? 'Menyiapkan' : gagal ? 'Coba lagi' : 'Cetak'}
        </button>
      </div>

      {menambah && (
        <TambahFoto
          kamera={kamera}
          seorang={aku !== undefined}
          onFoto={terimaFoto}
          onBatal={tutupKamera}
        />
      )}
    </main>
  );
}
