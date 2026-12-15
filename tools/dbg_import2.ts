import { emptyData } from '../shared/src/types';
import { exportSnapshot } from '../shared/src/persist';

const d: any = emptyData();
d.pet.push({ id: 'p1', child_name: 'A', name: 'B', character_id: 'b41' });
const f: any = exportSnapshot(d, Date.now());
console.log('keys', Object.keys(f));
console.log('data keys', Object.keys(f.data || {}).slice(0, 6));
console.log('array?', Array.isArray(f.data?.pet), (f.data?.pet || []).length);
console.log('head', JSON.stringify(f).slice(0, 160));
