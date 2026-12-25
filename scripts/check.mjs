// Menjalankan semua pemeriksaan bersamaan. Gagal bila salah satu gagal.
import { spawn } from 'node:child_process';

const daftar = ['typecheck', 'lint', 'format:check', 'test', 'build'];

function jalankan(nama) {
  return new Promise((selesai) => {
    const mulai = Date.now();
    const proses = spawn(`npm run --silent ${nama}`, { shell: true });
    let keluaran = '';
    proses.stdout.on('data', (d) => (keluaran += d));
    proses.stderr.on('data', (d) => (keluaran += d));
    proses.on('close', (kode) => {
      const lolos = kode === 0;
      const detik = ((Date.now() - mulai) / 1000).toFixed(1);
      console.log(`${lolos ? 'LOLOS' : 'GAGAL'}  ${nama} (${detik} dtk)`);
      if (!lolos) console.log(keluaran.trim());
      selesai(lolos);
    });
  });
}

const hasil = await Promise.all(daftar.map(jalankan));
if (hasil.includes(false)) process.exit(1);
