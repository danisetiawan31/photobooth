const GARIS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function IkonUlangi() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5 V10 H10 M5.5 10 A8 8 0 1 1 4.5 15" {...GARIS} />
    </svg>
  );
}

export function IkonWaktu() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="13" r="8" {...GARIS} />
      <path d="M12 9 V13 L15 15 M9.5 2.5 H14.5" {...GARIS} />
    </svg>
  );
}

/** Berpindah antara kamera depan dan belakang. */
export function IkonPutarKamera() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 11 A8 8 0 0 1 18.5 7.2 M20 13 A8 8 0 0 1 5.5 16.8" {...GARIS} />
      <path d="M19 3 V7.5 H14.5 M5 21 V16.5 H9.5" {...GARIS} />
      <circle cx="12" cy="12" r="2.4" {...GARIS} />
    </svg>
  );
}

export function IkonSalin() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2.5" {...GARIS} />
      <path
        d="M15 5.5 V5 A1.5 1.5 0 0 0 13.5 3.5 H5.5 A2 2 0 0 0 3.5 5.5 V13.5 A1.5 1.5 0 0 0 5 15 H5.5"
        {...GARIS}
      />
    </svg>
  );
}

export function IkonCentang() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12.5 L10 17.5 L19.5 7" {...GARIS} />
    </svg>
  );
}

export function IkonKiri() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 5 L8 12 L15 19" {...GARIS} />
    </svg>
  );
}

export function IkonKanan() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 5 L16 12 L9 19" {...GARIS} />
    </svg>
  );
}

export function IkonTambah() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5 V19 M5 12 H19" {...GARIS} strokeWidth={2.6} />
    </svg>
  );
}

/** Kembali ke keadaan semula. */
export function IkonBalik() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 9 H14 A5 5 0 0 1 14 19 H9 M9 4.5 L4.5 9 L9 13.5" {...GARIS} />
    </svg>
  );
}

/** Meninggalkan layar ini, dibedakan dari panah untuk mengganti frame. */
export function IkonKembali() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 12 H5 M11 5.5 L4.5 12 L11 18.5" {...GARIS} />
    </svg>
  );
}
