export type UserRole = "dm" | "player";

export type CharacterStatus = "alive" | "wounded" | "missing";

export type MapPinCategory = "city" | "dungeon" | "quest" | "danger";

export interface Profile {
  id: string;
  username: string;
  role: UserRole;
  created_at?: string;
}

export interface CharacterStats {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export interface Character {
  id: string;
  user_id: string;
  name: string;
  race: string;
  character_class: string;
  level: number;
  status: CharacterStatus;
  avatar_url: string | null;
  short_bio: string;
  backstory: string;
  armor_class: number;
  max_hp: number;
  current_hp: number;
  speed: number;
  stats: CharacterStats;
  inventory: string;
  created_at: string;
  /** True only for built-in fallback preview entries when Supabase tables are empty/uninitialized */
  is_fallback?: boolean;
}

export interface MapPin {
  id: string;
  title: string;
  description: string;
  x_percent: number;
  y_percent: number;
  category: MapPinCategory;
  created_at?: string;
  is_fallback?: boolean;
}
