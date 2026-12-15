import { emptyData } from '../shared/src/types';
import { exportSnapshot, importSnapshot } from '../shared/src/persist';

const d: any = emptyData();
d.pet.push({ id: 'p1', child_name: 'A', name: 'B', character_id: 'b41' });
d.settings.push({ key: 'schema_version', value: '2' });
const f = exportSnapshot(d, Date.now());
const text = JSON.stringify(f);
console.log('len', text.length);
const r = importSnapshot(text);
console.log('import', JSON.stringify(r).slice(0, 300));
