
export enum CatStatus {
  SLEEPING = 'Sleeping',
  RESTING = 'Resting',
  POST_EXERCISE = 'Post-Exercise'
}

export const StatusTranslation: Record<CatStatus, string> = {
  [CatStatus.SLEEPING]: '熟睡',
  [CatStatus.RESTING]: '休息',
  [CatStatus.POST_EXERCISE]: '运动后'
};

export interface BreathRecord {
  id: string;
  catId: string; // New: Link record to specific cat
  timestamp: number;
  bpm: number;
  status: CatStatus;
  duration: number; // usually 30s
  rawCount: number;
}

export type Language = 'zh' | 'en';
export type Theme = 'light' | 'dark' | 'system';

export interface AppSettings {
  thresholdBpm: number; // Default 30 or 40
  measureDuration: number; // Default 30s
  language: Language;
  theme: Theme; // New Theme setting
}

export interface CatProfile {
  id: string;
  name: string;
  breed: string;
  isDefault?: boolean;
}

// Keep UserProfile for backward compatibility if needed, but CatProfile is main
export type UserProfile = CatProfile;

export interface Ripple {
  id: number;
  x: number;
  y: number;
}
