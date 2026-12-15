import { emptyData } from '../shared/src/types';
import { ibadahStreak, dayKey } from '../shared/src/rules';

const d: any = emptyData();
const id = 'p1';
const now = Date.now();
d.pet.push({ id, child_name: 'A', name: 'B', character_id: 'b41' });
d.verification_log.push(
  { id: 'v1', profile_id: id, task_id: 't', task_title: 'x', approved: 1, points: 10, at: now - 3 * 86400000, category: 'ibadah' },
  { id: 'v2', profile_id: id, task_id: 't', task_title: 'x', approved: 1, points: 10, at: now - 2 * 86400000, category: 'ibadah' },
);
console.log('today', dayKey(now), '-2', dayKey(now - 2 * 86400000), '-3', dayKey(now - 3 * 86400000));
console.log('streak', ibadahStreak(d, id, dayKey(now)));
console.log('settings', JSON.stringify(d.settings));
