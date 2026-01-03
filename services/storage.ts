
import { BreathRecord, AppSettings, CatProfile } from '../types';
import { v4 as uuidv4 } from 'uuid'; // Ensure uuid is imported or use a simple polyfill

// Simple UUID generator fallback if uuid module isn't strictly available in this env
const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

const KEYS = {
  RECORDS: 'cat_srr_records',
  SETTINGS: 'cat_srr_settings',
  CATS: 'cat_srr_cats', // List of CatProfile
  CURRENT_CAT_ID: 'cat_srr_current_cat_id',
  OLD_PROFILE: 'cat_srr_profile', // Deprecated
};

const DEFAULT_SETTINGS: AppSettings = {
  thresholdBpm: 30,
  measureDuration: 30,
  language: 'zh',
  theme: 'light', // Default to light per user request
};

// --- Migration Logic ---
const migrateDataIfNeeded = () => {
    const catsData = localStorage.getItem(KEYS.CATS);
    
    // If we already have cats data, migration is done.
    if (catsData) return;

    // Check for old profile
    const oldProfileData = localStorage.getItem(KEYS.OLD_PROFILE);
    const oldRecordsData = localStorage.getItem(KEYS.RECORDS);

    const firstCatId = generateId();
    let initialCats: CatProfile[] = [];

    if (oldProfileData) {
        // We have an old user. Migrate them.
        try {
            const oldProfile = JSON.parse(oldProfileData);
            initialCats.push({
                id: firstCatId,
                name: oldProfile.name || "Luna",
                breed: oldProfile.breed || "British Shorthair",
                isDefault: true
            });
        } catch (e) {
            initialCats.push({ id: firstCatId, name: "Luna", breed: "British Shorthair", isDefault: true });
        }
    } else {
        // Fresh install (or empty storage), create default
        initialCats.push({ id: firstCatId, name: "Luna", breed: "British Shorthair", isDefault: true });
    }

    // Save Cats
    localStorage.setItem(KEYS.CATS, JSON.stringify(initialCats));
    localStorage.setItem(KEYS.CURRENT_CAT_ID, firstCatId);

    // Migrate Records
    if (oldRecordsData) {
        try {
            const oldRecords = JSON.parse(oldRecordsData);
            // Add catId to all old records
            const newRecords = oldRecords.map((r: any) => ({
                ...r,
                catId: r.catId || firstCatId 
            }));
            localStorage.setItem(KEYS.RECORDS, JSON.stringify(newRecords));
        } catch (e) {
            console.error("Migration failed for records", e);
        }
    }
};

// Initialize migration on module load
migrateDataIfNeeded();


// --- Records ---

export const getRecords = (): BreathRecord[] => {
  try {
    const data = localStorage.getItem(KEYS.RECORDS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load records", e);
    return [];
  }
};

export const saveRecord = (record: BreathRecord): BreathRecord[] => {
  const current = getRecords();
  const updated = [record, ...current];
  localStorage.setItem(KEYS.RECORDS, JSON.stringify(updated));
  return updated;
};

export const updateRecord = (record: BreathRecord): BreathRecord[] => {
  const current = getRecords();
  const updated = current.map(r => r.id === record.id ? record : r);
  localStorage.setItem(KEYS.RECORDS, JSON.stringify(updated));
  return updated;
};

export const deleteRecord = (id: string): BreathRecord[] => {
  const current = getRecords();
  const updated = current.filter(r => r.id !== id);
  localStorage.setItem(KEYS.RECORDS, JSON.stringify(updated));
  return updated;
};

// --- Settings ---

export const getSettings = (): AppSettings => {
  try {
    const data = localStorage.getItem(KEYS.SETTINGS);
    const parsed = data ? JSON.parse(data) : {};
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings: AppSettings) => {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
};

// --- Cat Management ---

export const getCats = (): CatProfile[] => {
    try {
        const data = localStorage.getItem(KEYS.CATS);
        if (!data) return [];
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
};

export const saveCat = (cat: CatProfile): CatProfile[] => {
    const cats = getCats();
    const index = cats.findIndex(c => c.id === cat.id);
    let updatedCats;
    
    if (index >= 0) {
        // Update
        updatedCats = cats.map(c => c.id === cat.id ? cat : c);
    } else {
        // Create
        updatedCats = [...cats, cat];
    }
    
    localStorage.setItem(KEYS.CATS, JSON.stringify(updatedCats));
    return updatedCats;
};

export const deleteCat = (id: string): CatProfile[] => {
    const cats = getCats();
    if (cats.length <= 1) return cats; // Prevent deleting the last cat
    
    const updatedCats = cats.filter(c => c.id !== id);
    localStorage.setItem(KEYS.CATS, JSON.stringify(updatedCats));
    
    // Clean up records for this cat
    const allRecords = getRecords();
    const cleanRecords = allRecords.filter(r => r.catId !== id);
    localStorage.setItem(KEYS.RECORDS, JSON.stringify(cleanRecords));

    return updatedCats;
};

export const getCurrentCatId = (): string => {
    return localStorage.getItem(KEYS.CURRENT_CAT_ID) || '';
};

export const setCurrentCatId = (id: string) => {
    localStorage.setItem(KEYS.CURRENT_CAT_ID, id);
};
