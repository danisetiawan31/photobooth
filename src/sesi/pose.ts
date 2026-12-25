export const JUMLAH_FOTO = 4;

export const POSE = [
  { judul: 'Angkat hati', petunjuk: 'Bikin hati pakai tangan masing-masing.' },
  { judul: 'Pura-pura kaget', petunjuk: 'Dani menunjuk, Nasywa kaget.' },
  { judul: 'Dua jari', petunjuk: 'Klasik, tapi harus ada.' },
  { judul: 'Gaya bebas', petunjuk: 'Yang terakhir terserah kalian.' },
] as const;

export type NomorPose = 0 | 1 | 2 | 3;
export const NOMOR_POSE = [0, 1, 2, 3] as const satisfies readonly NomorPose[];
