import type { AppNotification, GroupOrder, Squad, User } from "@/lib/domain/types";

export interface PersistedState {
  groups: Record<string, GroupOrder>;
  squads: Squad[];
  notifications: AppNotification[];
  customDropPoints: string[];
  updatedAt: number;
}

export interface Repository {
  readonly mode: "local" | "supabase";
  loadState(): Promise<PersistedState>;
  saveGroup(group: GroupOrder): Promise<void>;
  saveSquad(squad: Squad): Promise<void>;
  appendNotifications(notifications: AppNotification[]): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
  addCustomDropPoint(dropPoint: string): Promise<void>;
  resetAll(): Promise<PersistedState>;
  subscribe(onUpdate: (state: PersistedState) => void): () => void;

  // Per-tab active user identity so two tabs can simulate two different friends
  getActiveUser(): User | null;
  setActiveUser(user: User | null): void;
}
