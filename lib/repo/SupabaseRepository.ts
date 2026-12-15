import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mergeGroupOrders } from "@/lib/domain/merge";
import type { AppNotification, GroupOrder, Squad, User } from "@/lib/domain/types";
import { LocalRepository } from "./LocalRepository";
import type { PersistedState, Repository } from "./Repository";

/**
 * Optional SupabaseRepository enabled when NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are configured. Uses Postgres tables defined
 * in supabase/schema.sql plus Supabase Realtime subscriptions.
 */
export class SupabaseRepository implements Repository {
  readonly mode = "supabase" as const;
  private client: SupabaseClient;
  private localFallback = new LocalRepository();

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  async loadState(): Promise<PersistedState> {
    try {
      const [{ data: groupRows }, { data: squadRows }, { data: notifRows }] =
        await Promise.all([
          this.client.from("group_orders").select("code, payload"),
          this.client.from("squads").select("id, payload"),
          this.client
            .from("notifications")
            .select("id, payload")
            .order("created_at", { ascending: false })
            .limit(60),
        ]);

      const groups: Record<string, GroupOrder> = {};
      for (const row of groupRows ?? []) {
        if (row.payload) groups[row.code] = row.payload as GroupOrder;
      }

      const squads = (squadRows ?? []).map((r) => r.payload as Squad);
      const notifications = (notifRows ?? []).map(
        (r) => r.payload as AppNotification,
      );

      const fallback = await this.localFallback.loadState();
      return {
        groups: Object.keys(groups).length > 0 ? groups : fallback.groups,
        squads: squads.length > 0 ? squads : fallback.squads,
        notifications,
        customDropPoints: fallback.customDropPoints,
        updatedAt: Date.now(),
      };
    } catch {
      return this.localFallback.loadState();
    }
  }

  async saveGroup(group: GroupOrder): Promise<void> {
    let toSave = group;
    try {
      const { data } = await this.client
        .from("group_orders")
        .select("payload")
        .eq("code", group.code)
        .maybeSingle();
      if (data?.payload) {
        toSave = mergeGroupOrders(data.payload as GroupOrder, group);
      }
    } catch {
      // proceed with incoming group
    }
    await this.localFallback.saveGroup(toSave);
    await this.client.from("group_orders").upsert({
      code: toSave.code,
      status: toSave.status,
      payload: toSave,
      updated_at: new Date().toISOString(),
    });
  }

  async saveSquad(squad: Squad): Promise<void> {
    await this.localFallback.saveSquad(squad);
    await this.client.from("squads").upsert({
      id: squad.id,
      name: squad.name,
      payload: squad,
    });
  }

  async appendNotifications(notifications: AppNotification[]): Promise<void> {
    await this.localFallback.appendNotifications(notifications);
    if (notifications.length === 0) return;
    await this.client.from("notifications").upsert(
      notifications.map((n) => ({
        id: n.id,
        group_code: n.groupCode,
        payload: n,
        created_at: new Date(n.createdAt).toISOString(),
      })),
    );
  }

  async markAllNotificationsRead(): Promise<void> {
    await this.localFallback.markAllNotificationsRead();
  }

  async addCustomDropPoint(dropPoint: string): Promise<void> {
    await this.localFallback.addCustomDropPoint(dropPoint);
  }

  async resetAll(): Promise<PersistedState> {
    return this.localFallback.resetAll();
  }

  subscribe(onUpdate: (state: PersistedState) => void): () => void {
    const unsubLocal = this.localFallback.subscribe(onUpdate);
    const channel = this.client
      .channel("squadorder-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "group_orders" },
        () => {
          void this.loadState().then(onUpdate);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => {
          void this.loadState().then(onUpdate);
        },
      )
      .subscribe();

    return () => {
      unsubLocal();
      void this.client.removeChannel(channel);
    };
  }

  getActiveUser(): User | null {
    return this.localFallback.getActiveUser();
  }

  setActiveUser(user: User | null): void {
    this.localFallback.setActiveUser(user);
  }
}
