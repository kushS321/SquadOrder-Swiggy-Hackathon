import {
  createDemoGroupHostelA,
  SEED_DROP_POINTS,
  SEED_SQUADS,
} from "@/lib/seed/data";
import type { AppNotification, GroupOrder, Squad, User } from "@/lib/domain/types";
import type { PersistedState, Repository } from "./Repository";

const STORAGE_KEY = "squadorder_state_v1";
const TAB_USER_KEY = "squadorder_tab_user_v1";
const LAST_USER_KEY = "squadorder_last_user_v1";
const CHANNEL_NAME = "squadorder-sync-v1";

function createInitialState(): PersistedState {
  const demo = createDemoGroupHostelA();
  return {
    groups: { [demo.code]: demo },
    squads: [...SEED_SQUADS],
    notifications: [
      {
        id: "notif-welcome",
        groupCode: demo.code,
        type: "update",
        title: "Demo group ready: Hostel A, late-night",
        body: "Share the invite link or open a second tab to join as Aman.",
        createdAt: Date.now() - 60_000,
        read: false,
      },
    ],
    customDropPoints: [...SEED_DROP_POINTS],
    updatedAt: Date.now(),
  };
}

export class LocalRepository implements Repository {
  readonly mode = "local" as const;
  private channel: BroadcastChannel | null = null;

  private getChannel(): BroadcastChannel | null {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
      return null;
    }
    if (!this.channel) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
    }
    return this.channel;
  }

  private readSync(): PersistedState {
    if (typeof window === "undefined") {
      return createInitialState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = createInitialState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
        return init;
      }
      return JSON.parse(raw) as PersistedState;
    } catch {
      return createInitialState();
    }
  }

  private writeSync(state: PersistedState) {
    if (typeof window === "undefined") return;
    const next = { ...state, updatedAt: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    this.getChannel()?.postMessage({ type: "STATE_SYNC", state: next });
  }

  async loadState(): Promise<PersistedState> {
    return this.readSync();
  }

  async saveGroup(group: GroupOrder): Promise<void> {
    const state = this.readSync();
    state.groups = { ...state.groups, [group.code]: group };
    this.writeSync(state);
  }

  async saveSquad(squad: Squad): Promise<void> {
    const state = this.readSync();
    const exists = state.squads.some((s) => s.id === squad.id);
    state.squads = exists
      ? state.squads.map((s) => (s.id === squad.id ? squad : s))
      : [squad, ...state.squads];
    this.writeSync(state);
  }

  async appendNotifications(notifications: AppNotification[]): Promise<void> {
    if (notifications.length === 0) return;
    const state = this.readSync();
    const existingIds = new Set(state.notifications.map((n) => n.id));
    const fresh = notifications.filter((n) => !existingIds.has(n.id));
    state.notifications = [...fresh, ...state.notifications].slice(0, 60);
    this.writeSync(state);
  }

  async markAllNotificationsRead(): Promise<void> {
    const state = this.readSync();
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    this.writeSync(state);
  }

  async addCustomDropPoint(dropPoint: string): Promise<void> {
    const trimmed = dropPoint.trim();
    if (!trimmed) return;
    const state = this.readSync();
    if (!state.customDropPoints.includes(trimmed)) {
      state.customDropPoints = [...state.customDropPoints, trimmed];
      this.writeSync(state);
    }
  }

  async resetAll(): Promise<PersistedState> {
    const fresh = createInitialState();
    this.writeSync(fresh);
    return fresh;
  }

  subscribe(onUpdate: (state: PersistedState) => void): () => void {
    if (typeof window === "undefined") return () => {};
    const channel = this.getChannel();

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "STATE_SYNC" && event.data?.state) {
        onUpdate(event.data.state as PersistedState);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          onUpdate(JSON.parse(event.newValue) as PersistedState);
        } catch {
          // ignore corrupted storage payloads
        }
      }
    };

    channel?.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);

    return () => {
      channel?.removeEventListener("message", onMessage);
      window.removeEventListener("storage", onStorage);
    };
  }

  getActiveUser(): User | null {
    if (typeof window === "undefined") return null;
    try {
      const tabRaw = window.sessionStorage.getItem(TAB_USER_KEY);
      if (tabRaw) return JSON.parse(tabRaw) as User;
      return null;
    } catch {
      return null;
    }
  }

  setActiveUser(user: User | null): void {
    if (typeof window === "undefined") return;
    if (!user) {
      window.sessionStorage.removeItem(TAB_USER_KEY);
      return;
    }
    const serialized = JSON.stringify(user);
    window.sessionStorage.setItem(TAB_USER_KEY, serialized);
    window.localStorage.setItem(LAST_USER_KEY, serialized);
  }
}
