export const JUMLAH_FOTO = 4;

export type NomorPose = 0 | 1 | 2 | 3;
export const NOMOR_POSE = [0, 1, 2, 3] as const satisfies readonly NomorPose[];
