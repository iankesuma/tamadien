// Types shared by server engine and client.

export type Category = 'ibadah' | 'sekolah' | 'rumah';
export type TaskStatus = 'open' | 'pending' | 'done';
export type Rarity = 'Biasa' | 'Langka' | 'Epik' | 'Legenda';
export type Phase = 'Telur' | 'Bayi' | 'Remaja' | 'Dewasa';
export type QuestFamily = 'care' | 'game' | 'task' | 'harvest' | 'plant' | 'learn';
export type GameId =
  | 'ketapel' | 'mancing' | 'dungeon' | 'lari' | 'tangkap'
  | 'memori' | 'hijaiyah' | 'tupai' | 'ular';

export interface PetRow {
  id: string;
  child_name: string;
  name: string;
  character_id: string;
  level: number;
  xp: number;
  points: number;
  hunger: number;
  happy: number;
  health: number;
  clean: number;
  equipped: Record<string, string>;
  stats_updated_at: number;
  created_at: number;
}

export interface TaskRow {
  id: string;
  profile_id: string;
  title: string;
  category: Category;
  points: number;
  status: TaskStatus;
  recurring: number;
  created_at: number;
  completed_at: number | null;
  last_completed_day: string | null;
}

export interface InventoryRow { id: string; profile_id: string; item_key: string; qty: number; }

export interface GardenRow {
  profile_id: string; plot: number; crop: string | null;
  planted_at: number | null; watered: number;
}

export interface OwnedRow { profile_id: string; character_id: string; obtained_at: number; }

export interface SettingRow { key: string; value: string; }

export interface VerificationRow {
  id: string; profile_id: string; task_id: string; task_title: string;
  approved: number; points: number; at: number; category?: string;
}

export interface CredentialRow {
  id: string; profile_id: string; credential_id: string;
  public_key: string; counter: number; created_at: number;
}

export interface ActivityRow {
  id: string; profile_id: string; delta: number; text: string; at: number;
}

export interface GameSessionRow {
  token_hash: string; game: GameId; profile_id: string;
  created_at: number; expires_at: number; claimed: number;
  raw_score: number | null;
}

export interface MemorizationRow { profile_id: string; kind: 'surah' | 'asma'; ref: string; status: 'belum' | 'sedang' | 'hafal'; }

export interface DailyQuestRow { profile_id: string; day: string; quest: string; progress: number; claimed: number; }

export interface Data {
  pet: PetRow[];
  tasks: TaskRow[];
  inventory: InventoryRow[];
  garden: GardenRow[];
  owned_characters: OwnedRow[];
  settings: SettingRow[];
  verification_log: VerificationRow[];
  webauthn_credentials: CredentialRow[];
  activity_log: ActivityRow[];
  game_sessions: GameSessionRow[];
  memorization: MemorizationRow[];
  daily_quests: DailyQuestRow[];
}

export interface Store {
  load(): Data;
  save(d: Data): void;
}

export const emptyData = (): Data => ({
  pet: [], tasks: [], inventory: [], garden: [], owned_characters: [], settings: [],
  verification_log: [], webauthn_credentials: [], activity_log: [], game_sessions: [],
  memorization: [], daily_quests: [],
});

export interface ActionOk { ok: true; state?: any; [k: string]: any }
export interface ActionErr { ok: false; error: string }
export type ActionResult = ActionOk | ActionErr;
