import { shared as localShared, onlyImport, update } from './vendor-a.js';
import { other } from './vendor-b.js';

export { onlyReexport } from './vendor-a.js';
export { localShared as aliasOne, localShared as aliasTwo, other as fromOther, update };
export const sum = localShared + onlyImport + other;
