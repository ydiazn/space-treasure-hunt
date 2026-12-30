import { AchievementManager } from '../systems/AchievementManager';

export interface RecentGameEntry {
  sceneKey: string;
  lastPlayedAt: number;
  sessions: number;
}

export interface HubUserProfile {
  playerName: string;
  avatarEmoji: string;
  favorites: string[]; // catalog game ids
  recent: RecentGameEntry[];
  totalSessions: number;
}

const HUB_PROFILE_KEY = 'arcade_hub_profile_v1';

const DEFAULT_PROFILE: HubUserProfile = {
  playerName: 'Jugador Pro',
  avatarEmoji: '🎮',
  favorites: ['futbol-pro', 'guardianes-reino'],
  recent: [],
  totalSessions: 0,
};

export const AVATAR_OPTIONS = ['🎮', '⚽', '👑', '🚀', '⚡', '🏆', '🛡️', '🔥'];

export function loadHubProfile(): HubUserProfile {
  if (typeof window === 'undefined') return { ...DEFAULT_PROFILE };
  try {
    const raw = window.localStorage.getItem(HUB_PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<HubUserProfile>;
    return {
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName.trim().slice(0, 20)
          : DEFAULT_PROFILE.playerName,
      avatarEmoji:
        typeof parsed.avatarEmoji === 'string' && parsed.avatarEmoji
          ? parsed.avatarEmoji
          : DEFAULT_PROFILE.avatarEmoji,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : DEFAULT_PROFILE.favorites,
      recent: Array.isArray(parsed.recent) ? parsed.recent.slice(0, 12) : [],
      totalSessions: typeof parsed.totalSessions === 'number' ? parsed.totalSessions : 0,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveHubProfile(profile: HubUserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HUB_PROFILE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new CustomEvent('arcade-hub-profile-updated'));
  } catch {
    // ignore storage errors
  }
}

export function recordGameLaunch(sceneKey: string): HubUserProfile {
  const profile = loadHubProfile();
  const now = Date.now();
  const existing = profile.recent.find((r) => r.sceneKey === sceneKey);
  const nextRecent = [
    {
      sceneKey,
      lastPlayedAt: now,
      sessions: (existing?.sessions ?? 0) + 1,
    },
    ...profile.recent.filter((r) => r.sceneKey !== sceneKey),
  ].slice(0, 12);

  const next: HubUserProfile = {
    ...profile,
    recent: nextRecent,
    totalSessions: profile.totalSessions + 1,
  };
  saveHubProfile(next);
  return next;
}

export function toggleFavoriteGame(gameId: string): HubUserProfile {
  const profile = loadHubProfile();
  const exists = profile.favorites.includes(gameId);
  const next: HubUserProfile = {
    ...profile,
    favorites: exists
      ? profile.favorites.filter((id) => id !== gameId)
      : [gameId, ...profile.favorites],
  };
  saveHubProfile(next);
  return next;
}

export function updateHubIdentity(playerName: string, avatarEmoji: string): HubUserProfile {
  const profile = loadHubProfile();
  const next: HubUserProfile = {
    ...profile,
    playerName: playerName.trim().slice(0, 20) || 'Jugador Pro',
    avatarEmoji: avatarEmoji || '🎮',
  };
  saveHubProfile(next);
  return next;
}

/**
 * Reads real, persisted game-specific records across Arcade Hub games
 * (never fabricates scores — returns null if the user has not played yet).
 */
export function getGameRecordSummary(tutorialGameId: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const unlocked = AchievementManager.getAllAchievements().filter(
      (a) => a.gameId === tutorialGameId && AchievementManager.isUnlocked(a.id)
    ).length;

    if (tutorialGameId === 'futbol_pro') {
      const extRaw = window.localStorage.getItem('futbol_pro_ext_v1');
      if (extRaw) {
        const ext = JSON.parse(extRaw) as {
          ranking?: { wins?: number; goalsFor?: number; points?: number };
        };
        if (ext.ranking && (ext.ranking.points ?? 0) > 0) {
          return `${ext.ranking.points} pts · ${ext.ranking.wins ?? 0}V · ${ext.ranking.goalsFor ?? 0} goles`;
        }
      }
    } else if (tutorialGameId === 'guardianes_reino') {
      const raw = window.localStorage.getItem('guardianes_reino_save_v1');
      if (raw) {
        const sv = JSON.parse(raw) as { gold?: number; completedMissions?: Record<string, number> };
        const stars = Object.values(sv.completedMissions ?? {}).reduce((a, b) => a + b, 0);
        if (stars > 0 || (sv.gold ?? 0) > 100) {
          return `${stars} ★ · ${sv.gold ?? 0} oro`;
        }
      }
    } else if (tutorialGameId === 'voxel_craft') {
      const raw = window.localStorage.getItem('voxel_craft_record_v1');
      if (raw) {
        const rec = JSON.parse(raw) as { bestScore?: number; diamonds?: number };
        if ((rec.bestScore ?? 0) > 0) {
          return `Récord ${rec.bestScore?.toLocaleString()} pts`;
        }
      }
    } else if (tutorialGameId === 'stickman_duelist') {
      const raw = window.localStorage.getItem('stickman_duelist_progress_v1');
      if (raw) {
        const p = JSON.parse(raw) as { wins?: number; coins?: number };
        if ((p.wins ?? 0) > 0) {
          return `${p.wins} victorias · ${p.coins ?? 0} 🪙`;
        }
      }
    }

    if (unlocked > 0) {
      return `${unlocked} logro${unlocked === 1 ? '' : 's'} desbloqueado${unlocked === 1 ? '' : 's'}`;
    }
  } catch {
    // ignore malformed storage
  }
  return null;
}
