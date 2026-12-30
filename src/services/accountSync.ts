import { buildApiUrl, getRuntimeEnvironmentMode } from './backendConfig';
import { HubUserProfile, loadHubProfile, saveHubProfile } from '../game/performance/HubProfileStore';
import { multiplayerClient } from './multiplayerClient';

export interface CloudAccountSummary {
  username: string;
  playerName: string;
  avatarEmoji: string;
  createdAt: number;
  updatedAt: number;
  lastSyncedFrom?: string;
}

export interface AccountSyncSnapshot {
  authenticated: boolean;
  account: CloudAccountSummary | null;
  syncing: boolean;
  lastSyncedAt: number | null;
  error: string | null;
}

interface StoredAuthSession {
  token: string;
  account: CloudAccountSummary;
}

const AUTH_SESSION_STORAGE_KEY = 'arcade_hub_cloud_session_v1';

/**
 * Exact set of Arcade Hub localStorage keys synced between Web & Android APK.
 * Syncing these preserves 100% of game logic while sharing progress across devices.
 */
const SYNCED_STORAGE_KEYS: readonly string[] = [
  'arcade_hub_profile_v1',
  'nv_mp_player_name_v1',
  'neurovision_achievements_v1',
  'neurovision_tutorial_mode_v1',
  'futbol_pro_ext_v1',
  'guardianes_reino_save_v1',
  'voxel_craft_record_v1',
  'stickman_duelist_progress_v1',
  'bubble_shooter_records_v1',
  'core_defense_records_v1',
  'neon_parkour_records_v1',
  'world_conqueror_campaign_v1',
  'world_conqueror_active_save_v1',
  'world_conqueror_graphics_v1',
];

function collectLocalGameSaves(): Record<string, string> {
  const saves: Record<string, string> = {};
  if (typeof window === 'undefined') return saves;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (key === AUTH_SESSION_STORAGE_KEY) continue;
      const isKnownKey =
        SYNCED_STORAGE_KEYS.includes(key) ||
        key.startsWith('arcade_hub_') ||
        key.startsWith('futbol_pro_') ||
        key.startsWith('guardianes_') ||
        key.startsWith('voxel_craft_') ||
        key.startsWith('stickman_') ||
        key.startsWith('bubble_shooter_') ||
        key.startsWith('core_defense_') ||
        key.startsWith('neon_parkour_') ||
        key.startsWith('world_conqueror_') ||
        key.startsWith('neurovision_');

      if (isKnownKey) {
        const val = window.localStorage.getItem(key);
        if (typeof val === 'string' && val.length <= 200_000) {
          saves[key] = val;
        }
      }
    }
  } catch {
    // ignore storage read errors
  }
  return saves;
}

function applyCloudSavesToLocal(
  saves: Record<string, string> | undefined,
  profile: HubUserProfile | undefined
): void {
  if (typeof window === 'undefined') return;
  try {
    if (saves && typeof saves === 'object') {
      for (const [key, val] of Object.entries(saves)) {
        if (key === AUTH_SESSION_STORAGE_KEY) continue;
        if (typeof val === 'string') {
          window.localStorage.setItem(key, val);
        }
      }
    }
    if (profile && typeof profile === 'object') {
      saveHubProfile(profile);
      if (profile.playerName) {
        multiplayerClient.setPlayerName(profile.playerName);
      }
    }
    window.dispatchEvent(new CustomEvent('arcade-hub-account-synced'));
  } catch {
    // ignore storage errors
  }
}

type AccountListener = (snap: AccountSyncSnapshot) => void;

class AccountSyncService {
  private token: string | null = null;
  private account: CloudAccountSummary | null = null;
  private syncing = false;
  private lastSyncedAt: number | null = null;
  private error: string | null = null;
  private listeners = new Set<AccountListener>();
  private debouncedSyncTimer: number | null = null;

  constructor() {
    this.restoreStoredSession();
  }

  private restoreStoredSession(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
      if (typeof parsed.token === 'string' && parsed.account && parsed.account.username) {
        this.token = parsed.token;
        this.account = parsed.account;
      }
    } catch {
      // ignore corrupted session
    }
  }

  private persistSession(): void {
    if (typeof window === 'undefined') return;
    try {
      if (this.token && this.account) {
        const payload: StoredAuthSession = {
          token: this.token,
          account: this.account,
        };
        window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(payload));
      } else {
        window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }

  public getSnapshot(): AccountSyncSnapshot {
    return {
      authenticated: Boolean(this.token && this.account),
      account: this.account,
      syncing: this.syncing,
      lastSyncedAt: this.lastSyncedAt,
      error: this.error,
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {
        // ignore listener failure
      }
    });
  }

  public subscribe(listener: AccountListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public clearError(): void {
    this.error = null;
    this.emit();
  }

  public async register(username: string, password: string): Promise<{ ok: boolean; error?: string }> {
    this.syncing = true;
    this.error = null;
    this.emit();

    const localProfile = loadHubProfile();
    const localSaves = collectLocalGameSaves();

    try {
      const res = await fetch(buildApiUrl('/api/accounts/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          playerName: localProfile.playerName,
          avatarEmoji: localProfile.avatarEmoji,
          profile: localProfile,
          saves: localSaves,
          clientPlatform: getRuntimeEnvironmentMode(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        token?: string;
        account?: CloudAccountSummary;
      };
      if (!res.ok || !data.token || !data.account) {
        const msg = data.error || 'No se pudo crear la cuenta.';
        this.error = msg;
        this.syncing = false;
        this.emit();
        return { ok: false, error: msg };
      }

      this.token = data.token;
      this.account = data.account;
      this.lastSyncedAt = Date.now();
      this.syncing = false;
      this.persistSession();
      this.emit();
      return { ok: true };
    } catch {
      const msg = 'No hay conexión con el servidor de cuentas de Arcade Hub.';
      this.error = msg;
      this.syncing = false;
      this.emit();
      return { ok: false, error: msg };
    }
  }

  public async login(username: string, password: string): Promise<{ ok: boolean; error?: string }> {
    this.syncing = true;
    this.error = null;
    this.emit();

    try {
      const res = await fetch(buildApiUrl('/api/accounts/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          clientPlatform: getRuntimeEnvironmentMode(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        token?: string;
        account?: CloudAccountSummary;
        profile?: HubUserProfile;
        saves?: Record<string, string>;
      };
      if (!res.ok || !data.token || !data.account) {
        const msg = data.error || 'Usuario o contraseña incorrectos.';
        this.error = msg;
        this.syncing = false;
        this.emit();
        return { ok: false, error: msg };
      }

      this.token = data.token;
      this.account = data.account;
      applyCloudSavesToLocal(data.saves, data.profile);
      this.lastSyncedAt = Date.now();
      this.syncing = false;
      this.persistSession();
      this.emit();
      return { ok: true };
    } catch {
      const msg = 'No hay conexión con el servidor de cuentas de Arcade Hub.';
      this.error = msg;
      this.syncing = false;
      this.emit();
      return { ok: false, error: msg };
    }
  }

  public async refreshFromCloud(): Promise<boolean> {
    if (!this.token) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

    this.syncing = true;
    this.emit();

    try {
      const res = await fetch(buildApiUrl('/api/accounts/me'), {
        headers: { Authorization: `Bearer ${this.token}` },
      });
      if (res.status === 401) {
        this.logout();
        return false;
      }
      if (!res.ok) {
        this.syncing = false;
        this.emit();
        return false;
      }
      const data = (await res.json()) as {
        account?: CloudAccountSummary;
        profile?: HubUserProfile;
        saves?: Record<string, string>;
      };
      if (data.account) {
        this.account = data.account;
        applyCloudSavesToLocal(data.saves, data.profile);
        this.lastSyncedAt = Date.now();
        this.persistSession();
      }
      this.syncing = false;
      this.emit();
      return true;
    } catch {
      this.syncing = false;
      this.emit();
      return false;
    }
  }

  public async syncNow(): Promise<boolean> {
    if (!this.token) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

    this.syncing = true;
    this.error = null;
    this.emit();

    const localProfile = loadHubProfile();
    const localSaves = collectLocalGameSaves();

    try {
      const res = await fetch(buildApiUrl('/api/accounts/sync'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          profile: localProfile,
          saves: localSaves,
          clientPlatform: getRuntimeEnvironmentMode(),
        }),
      });
      if (res.status === 401) {
        this.logout();
        return false;
      }
      if (!res.ok) {
        this.syncing = false;
        this.error = 'No se pudo sincronizar en este momento.';
        this.emit();
        return false;
      }
      const data = (await res.json()) as { account?: CloudAccountSummary };
      if (data.account) {
        this.account = data.account;
        this.persistSession();
      }
      this.lastSyncedAt = Date.now();
      this.syncing = false;
      this.emit();
      return true;
    } catch {
      this.syncing = false;
      this.error = 'Sin conexión para sincronizar.';
      this.emit();
      return false;
    }
  }

  public scheduleAutoSync(): void {
    if (!this.token || typeof window === 'undefined') return;
    if (this.debouncedSyncTimer !== null) {
      window.clearTimeout(this.debouncedSyncTimer);
    }
    this.debouncedSyncTimer = window.setTimeout(() => {
      this.debouncedSyncTimer = null;
      void this.syncNow();
    }, 1500);
  }

  public logout(): void {
    this.token = null;
    this.account = null;
    this.syncing = false;
    this.lastSyncedAt = null;
    this.error = null;
    this.persistSession();
    this.emit();
  }
}

export const accountSyncService = new AccountSyncService();
