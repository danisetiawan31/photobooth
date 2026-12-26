import { useEffect, useState } from 'react';
import { bagikanTeks, salin } from '../bagikan/bagikan';
import type { EmpatKanvas } from '../cetak/bahan';
import { NOMOR_POSE } from '../sesi/pose';
import { sebutDia, useNama } from '../nama/nama';
import kursiDani from './gambar/kursi-dani.webp';
import { IkonCentang, IkonSalin } from './Ikon';
import { FotoJadi } from './Pasangan';

const PESAN = [
  'Kursi di sebelahku masih kosong. Mau foto bareng?',
  'Aku sudah foto duluan. Sekarang giliran kamu, santai saja.',
  'Ada 4 pose yang belum lengkap tanpa kamu.',
] as const;

export type Pengiriman =
  | { readonly jenis: 'mengirim'; readonly nomor: number }
  | { readonly jenis: 'gagal'; readonly pesan: string }
  | {
      readonly jenis: 'terkirim';
      readonly alamat: string;
      readonly onSelesai: () => void;
    };

interface Props {
  /** Null bila halaman ini dibuka lagi setelah fotonya terkirim. */
  readonly foto: EmpatKanvas | null;
  readonly pengiriman: Pengiriman;
  readonly onUlang?: () => void;
  readonly onPeriksaLagi?: () => void;
}

export function Undang({ foto, pengiriman, onUlang, onPeriksaLagi }: Props) {
  const nama = useNama();
  return (
    <main className="undang">
      <header className="kepala">
        <small>4 fotomu sudah siap</small>
        <h1>Undang {sebutDia(nama)}</h1>
      </header>
      <div className="ruang-tiket">
        <div className="tiket">
          {foto ? (
            <div className="tiket-foto">
              {NOMOR_POSE.map((n) => (
                <FotoJadi key={n} mode={{ jenis: 'dani' }} pose={n} foto={foto[n]} />
              ))}
            </div>
          ) : (
            <img src={kursiDani} alt="" />
          )}
          <dl>
            <div>
              <dt>Tiket untuk</dt>
              <dd className="nasywa">{nama ?? 'Kamu'}</dd>
            </div>
            <div>
              <dt>Baris</dt>
              <dd>A</dd>
            </div>
            <div>
              <dt>Kursi</dt>
              <dd>2</dd>
            </div>
          </dl>
        </div>
      </div>
      {pengiriman.jenis === 'terkirim' ? (
        <KirimTautan alamat={pengiriman.alamat} onSelesai={pengiriman.onSelesai} />
      ) : (
        <>
          <p className="kecil" role="status">
            {pengiriman.jenis === 'gagal'
              ? pengiriman.pesan
              : `Mengirim foto ${pengiriman.nomor} dari ${NOMOR_POSE.length}. Jangan ditutup dulu.`}
          </p>
          <div className="bawah">
            <button
              type="button"
              className="utama"
              disabled={pengiriman.jenis === 'mengirim'}
              onClick={onUlang}
            >
              {pengiriman.jenis === 'gagal' ? 'Coba lagi' : 'Mengirim'}
            </button>
            {pengiriman.jenis === 'gagal' && (
              <button type="button" className="tautan" onClick={onPeriksaLagi}>
                Periksa fotonya lagi
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}

interface PropsTautan {
  readonly alamat: string;
  readonly onSelesai: () => void;
}

const LAMA_CENTANG = 2500;

function KirimTautan({ alamat, onSelesai }: PropsTautan) {
  const dia = sebutDia(useNama());
  const [nomor, setNomor] = useState(0);
  const [kabar, setKabar] = useState<string | null>(null);
  const [tersalin, setTersalin] = useState(false);
  const pesan = PESAN[nomor % PESAN.length] ?? PESAN[0];
  const lengkap = `${pesan}\n${alamat}`;

  useEffect(() => {
    if (!tersalin) return;
    const jeda = setTimeout(() => {
      setTersalin(false);
    }, LAMA_CENTANG);
    return () => {
      clearTimeout(jeda);
    };
  }, [tersalin]);

  const salinIsi = async (isi: string, sebutan: string) => {
    const bisa = await salin(isi);
    setTersalin(bisa);
    setKabar(
      bisa
        ? `${sebutan} sudah disalin. Tempel di chat ${dia}.`
        : 'Belum bisa disalin. Tekan lama tautannya, lalu salin.',
    );
  };

  const kirim = async () => {
    const hasil = 'share' in navigator ? await bagikanTeks(lengkap) : 'gagal';
    if (hasil === 'terkirim') onSelesai();
    if (hasil === 'gagal') await salinIsi(lengkap, 'Pesannya');
  };

  return (
    <>
      <div className="isi-undangan">
        <div className="pesan">
          <p>{pesan}</p>
          <a href={alamat} target="_blank" rel="noreferrer">
            {`${location.host}/undangan`}
          </a>
          <button
            type="button"
            className="salin"
            aria-label="Salin tautan"
            onClick={() => {
              void salinIsi(alamat, 'Tautannya');
            }}
          >
            {tersalin ? <IkonCentang /> : <IkonSalin />}
          </button>
        </div>
        <p className="kecil" role="status">
          {kabar ?? 'Berlaku 7 hari, setelah itu fotonya dihapus.'}
        </p>
      </div>
      <div className="bawah">
        <button
          type="button"
          className="utama"
          onClick={() => {
            void kirim();
          }}
        >
          Kirim ke {dia}
        </button>
        <div className="sebaris">
          <button
            type="button"
            className="kedua"
            onClick={() => {
              setNomor(nomor + 1);
              setTersalin(false);
              setKabar(null);
            }}
          >
            Ganti pesan
          </button>
        </div>
        <button type="button" className="tautan" onClick={onSelesai}>
          Sudah kukirim
        </button>
      </div>
    </>
  );
}
