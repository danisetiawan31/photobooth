import type { ReactNode } from 'react';

interface Props {
  readonly terbuka: boolean;
  readonly children: ReactNode;
}

/** Tirai dan cahaya yang selalu ada di belakang semua layar. */
export function Panggung({ terbuka, children }: Props) {
  return (
    <div className={terbuka ? 'panggung buka' : 'panggung'}>
      <div className="latar" aria-hidden="true" />
      <div className="kain kiri" aria-hidden="true" />
      <div className="kain kanan" aria-hidden="true" />
      <div className="atas" aria-hidden="true" />
      {children}
    </div>
  );
}
