import { gudangBlob } from '../server/blob.js';
import { layani } from '../server/layani.js';

export default {
  fetch: (request: Request) =>
    layani(request, { gudang: gudangBlob, kode: process.env['KODE_DANI'] }),
};
