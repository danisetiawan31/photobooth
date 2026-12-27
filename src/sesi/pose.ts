export const JUMLAH_FOTO = 4;

export type NomorPose = 0 | 1 | 2 | 3;
export const NOMOR_POSE = [0, 1, 2, 3] as const satisfies readonly NomorPose[];
/** Pose terakhir terserah kalian, jadi tidak punya gambar contoh. */
export const POSE_BEBAS: NomorPose = 3;
