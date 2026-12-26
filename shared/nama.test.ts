import { describe, expect, it } from 'vitest';
import { bacaNama } from './nama';

describe('nama tamu', () => {
  it('dirapikan spasi dan huruf awalnya', () => {
    expect(bacaNama('  rani ')).toBe('Rani');
    expect(bacaNama('ayu   dewi')).toBe('Ayu Dewi');
    expect(bacaNama('Nur’aini')).toBe("Nur'aini");
    expect(bacaNama('élise')).toBe('Élise');
    expect(bacaNama('RANI')).toBe('RANI');
  });

  it('menolak yang kosong, terlalu panjang, atau bukan huruf Latin', () => {
    for (const salah of [
      '',
      '  ',
      'Abcdefghijklm',
      'Rani2',
      'R@ni',
      '-Rani',
      'Rani-',
      '愛',
      '<b>',
    ]) {
      expect(bacaNama(salah), salah).toBeNull();
    }
    expect(bacaNama('Abcdefghijkl')).toBe('Abcdefghijkl');
  });
});
