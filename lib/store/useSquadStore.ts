"use client";

import { create } from "zustand";
import { decodeInvitePayload } from "@/lib/domain/inviteLink";
import { mergeGroupOrders } from "@/lib/domain/merge";
import { computeSplit } from "@/lib/domain/split";
import {
  advanceDeliveryStep,
  cancelGroup,
  changeSplitMode,
  closeCart,
  expireGroupIfPastDeadline,
  joinGroup,
  markOrdersPlaced,
  recordPayment,
  removePendingMembersAndContinue,
  startDelivering,
  startPaying,
  updateCartItemQty,
} from "@/lib/domain/stateMachine";
import { formatRs, rupeesToPaise } from "@/lib/domain/money";
import type {
  AppNotification,
  AvatarColor,
  GroupOrder,
  MenuItem,
  Restaurant,
  RestaurantOrder,
  SplitMode,
  Squad,
  User,
} from "@/lib/domain/types";
import { getRepository } from "@/lib/repo";
import {
  createDemoGroupHostelA,
  RESTAURANTS_BY_ID,
  SEED_RESTAURANTS,
  SEED_USERS,
} from "@/lib/seed/data";
import type { SwiggyCapabilities } from "@/lib/swiggy/SwiggyProvider";

export interface ToastMessage {
  id: string;
  message: string;
  tone: "success" | "error" | "info";
}

interface CreateGroupInput {
  name: string;
  dropPoint: string;
  deadlineMinutes: number;
  lateNightMode: boolean;
  eventMode: boolean;
  eventName?: string;
  headcount?: number;
  perHeadBudgetRs?: number;
}

interface SquadStoreState {
  hydrated: boolean;
  repoMode: "local" | "supabase";
  user: User | null;
  authVersion: number;
  groups: Record<string, GroupOrder>;
  squads: Squad[];
  notifications: AppNotification[];
  customDropPoints: string[];
  toasts: ToastMessage[];
  deliverySpeed: 1 | 5 | 20;
  capabilities: SwiggyCapabilities | null;
  placingOrdersForCode: string | null;

  init: () => Promise<void>;
  loginUser: (user: User) => void;
  updateProfile: (patch: Partial<Pick<User, "name" | "avatarColor" | "dietPref">>) => void;
  logout: () => void;

  pushToast: (message: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;

  createGroup: (input: CreateGroupInput) => Promise<string | null>;
  addDropPoint: (dropPoint: string) => Promise<void>;
  hydrateGroup: (
    code: string,
    inviteToken?: string | null,
  ) => Promise<GroupOrder | null>;
  joinGroupByCode: (
    code: string,
    inviteToken?: string | null,
  ) => Promise<{ ok: boolean; error?: string }>;
  updateItem: (
    code: string,
    restaurant: Restaurant,
    menuItem: MenuItem,
    delta: number,
  ) => Promise<{ ok: boolean; error?: string }>;
  closeGroupCart: (code: string) => Promise<{ ok: boolean; error?: string }>;
  setGroupSplitMode: (code: string, mode: SplitMode) => Promise<{ ok: boolean; error?: string }>;
  proceedToPay: (code: string) => Promise<{ ok: boolean; error?: string }>;
  payMyShare: (
    code: string,
    method: string,
  ) => Promise<{ ok: boolean; error?: string; locked?: boolean }>;
  placeAllGroupOrders: (
    code: string,
    retryOnly?: boolean,
  ) => Promise<{ ok: boolean; error?: string; notice?: string }>;
  removePendingMembers: (code: string) => Promise<{
    ok: boolean;
    flaggedRestaurants?: string[];
    error?: string;
  }>;
  sendPaymentReminders: (code: string) => Promise<void>;
  advanceDelivery: (code: string, orderId?: string) => Promise<void>;
  rateOrder: (code: string, rating: number) => Promise<void>;
  saveGroupAsSquad: (code: string, name: string) => Promise<{ ok: boolean; squadId?: string }>;
  reorderFromSquad: (squadId: string) => Promise<string | null>;
  updateEventConfig: (
    code: string,
    patch: Partial<GroupOrder["eventConfig"]>,
  ) => Promise<void>;
  cancelGroupOrder: (code: string) => Promise<{ ok: boolean; error?: string }>;
  checkExpiry: (code: string) => Promise<void>;
  markAllRead: () => Promise<void>;

  // Demo controls
  demoAddFriends: (code: string) => Promise<number>;
  demoAddRandomItems: (code: string) => Promise<number>;
  demoMarkNextFriendPaid: (code: string) => Promise<boolean>;
  demoMarkAllPaid: (code: string) => Promise<void>;
  demoSetSpeed: (speed: 1 | 5 | 20) => void;
  demoLoadHostelGroup: () => Promise<string>;
  demoResetAll: () => Promise<void>;
}

let unsubRepo: (() => void) | null = null;

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const inFlightGroupSaves = new Set<string>();

async function syncGroupWithServer(group: GroupOrder): Promise<GroupOrder | null> {
  if (typeof window === "undefined") return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`/api/groups/${encodeURIComponent(group.code)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { group?: GroupOrder };
    return data.group ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGroupFromServer(code: string): Promise<GroupOrder | null> {
  if (typeof window === "undefined") return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`/api/groups/${encodeURIComponent(code)}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { group?: GroupOrder | null };
    return data.group ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function saveEverywhere(group: GroupOrder): Promise<GroupOrder> {
  const repo = getRepository();
  inFlightGroupSaves.add(group.code);
  try {
    await repo.saveGroup(group);
    if (repo.mode !== "local") return group;

    const serverMerged = await syncGroupWithServer(group);
    if (!serverMerged) return group;

    const finalMerged = mergeGroupOrders(group, serverMerged);
    if (JSON.stringify(finalMerged) !== JSON.stringify(group)) {
      await repo.saveGroup(finalMerged);
    }
    return finalMerged;
  } finally {
    inFlightGroupSaves.delete(group.code);
  }
}

export const useSquadStore = create<SquadStoreState>((set, get) => ({
  hydrated: false,
  repoMode: "local",
  user: null,
  authVersion: 0,
  groups: {},
  squads: [],
  notifications: [],
  customDropPoints: [],
  toasts: [],
  deliverySpeed: 1,
  capabilities: null,
  placingOrdersForCode: null,

  init: async () => {
    const repo = getRepository();
    const state = await repo.loadState();
    const user = repo.getActiveUser();

    if (!unsubRepo) {
      unsubRepo = repo.subscribe((synced) => {
        set({
          groups: synced.groups,
          squads: synced.squads,
          notifications: synced.notifications,
          customDropPoints: synced.customDropPoints,
        });
      });
    }

    set({
      hydrated: true,
      repoMode: repo.mode,
      user,
      groups: state.groups,
      squads: state.squads,
      notifications: state.notifications,
      customDropPoints: state.customDropPoints,
    });

    // Fetch server-side Swiggy capabilities once
    fetch("/api/swiggy/capabilities")
      .then((r) => (r.ok ? r.json() : null))
      .then((caps: SwiggyCapabilities | null) => {
        if (caps) set({ capabilities: caps });
      })
      .catch(() => {});
  },

  loginUser: (user) => {
    const repo = getRepository();
    repo.setActiveUser(user);
    set({ user });
  },

  updateProfile: (patch) => {
    const curr = get().user;
    if (!curr) return;
    const updated: User = { ...curr, ...patch };
    getRepository().setActiveUser(updated);
    set({ user: updated });
  },

  logout: () => {
    getRepository().setActiveUser(null);
    set((s) => ({ user: null, authVersion: s.authVersion + 1 }));
  },

  pushToast: (message, tone = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, tone }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3400);
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  addDropPoint: async (dropPoint) => {
    const repo = getRepository();
    await repo.addCustomDropPoint(dropPoint);
    const trimmed = dropPoint.trim();
    if (trimmed && !get().customDropPoints.includes(trimmed)) {
      set((s) => ({ customDropPoints: [...s.customDropPoints, trimmed] }));
    }
  },

  createGroup: async (input) => {
    const user = get().user;
    if (!user) return null;
    const now = Date.now();
    const code = generateCode();
    const group: GroupOrder = {
      code,
      name: input.name.trim(),
      organizerId: user.id,
      dropPoint: input.dropPoint.trim(),
      deadlineAt: now + input.deadlineMinutes * 60_000,
      createdAt: now,
      status: "OPEN",
      lateNightMode: input.lateNightMode,
      eventConfig: {
        enabled: input.eventMode,
        eventName: input.eventName?.trim() || input.name.trim(),
        headcount: input.headcount ?? 12,
        perHeadBudgetPaise: rupeesToPaise(input.perHeadBudgetRs ?? 200),
      },
      splitMode: "byItems",
      members: [
        {
          userId: user.id,
          name: user.name,
          avatarColor: user.avatarColor,
          role: "organizer",
          joinedAt: now,
          status: "joined",
          paymentStatus: "none",
        },
      ],
      items: [],
      orders: [],
    };

    const repo = getRepository();
    await saveEverywhere(group);
    await repo.addCustomDropPoint(input.dropPoint);
    const notif: AppNotification = {
      id: `notif-create-${code}-${now}`,
      groupCode: code,
      type: "update",
      title: `Created "${group.name}"`,
      body: `Share code ${code} with friends. Drop point: ${group.dropPoint}.`,
      createdAt: now,
      read: false,
    };
    await repo.appendNotifications([notif]);

    set((s) => ({
      groups: { ...s.groups, [code]: group },
      notifications: [notif, ...s.notifications],
      customDropPoints: s.customDropPoints.includes(group.dropPoint)
        ? s.customDropPoints
        : [...s.customDropPoints, group.dropPoint],
    }));

    return code;
  },

  hydrateGroup: async (rawCode, inviteToken) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return null;

    const repo = getRepository();
    const fresh = await repo.loadState();
    let localGroup = fresh.groups[code] ?? get().groups[code] ?? null;

    if (inFlightGroupSaves.has(code)) {
      return localGroup;
    }

    const serverGroup =
      repo.mode === "local" ? await fetchGroupFromServer(code) : null;

    if (inFlightGroupSaves.has(code)) {
      return get().groups[code] ?? localGroup;
    }

    if (serverGroup) {
      const merged = localGroup
        ? mergeGroupOrders(localGroup, serverGroup)
        : serverGroup;

      if (!localGroup || JSON.stringify(merged) !== JSON.stringify(localGroup)) {
        await repo.saveGroup(merged);
        localGroup = merged;
        set((s) => ({ groups: { ...s.groups, [code]: merged } }));
      }
      if (JSON.stringify(merged) !== JSON.stringify(serverGroup)) {
        void syncGroupWithServer(merged);
      }
    } else if (!localGroup && inviteToken) {
      const decoded = decodeInvitePayload(inviteToken);
      if (decoded && decoded.code === code) {
        const saved = await saveEverywhere(decoded);
        localGroup = saved;
        set((s) => ({ groups: { ...s.groups, [code]: saved } }));
      }
    } else if (!localGroup && code === "HOSTEL") {
      const demo = createDemoGroupHostelA();
      const saved = await saveEverywhere(demo);
      localGroup = saved;
      set((s) => ({ groups: { ...s.groups, [code]: saved } }));
    } else if (localGroup && !serverGroup && repo.mode === "local") {
      void syncGroupWithServer(localGroup);
    }

    return localGroup;
  },

  joinGroupByCode: async (rawCode, inviteToken) => {
    const code = rawCode.trim().toUpperCase();
    const user = get().user;
    if (!user) return { ok: false, error: "Sign in first to join a group." };
    const repo = getRepository();
    const group = await get().hydrateGroup(code, inviteToken);
    if (!group) {
      return { ok: false, error: `No group order found with code "${code}".` };
    }

    const res = joinGroup(group, user);
    if (res.error) {
      return { ok: false, error: res.error };
    }
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));
    const synced = await saveEverywhere(res.group);
    if (res.notifications.length > 0) {
      await repo.appendNotifications(res.notifications);
    }
    set((s) => ({
      groups: { ...s.groups, [code]: synced },
    }));
    return { ok: true };
  },

  updateItem: async (code, restaurant, menuItem, delta) => {
    const user = get().user;
    const group = get().groups[code];
    if (!user || !group) {
      return { ok: false, error: "Group or user session not found." };
    }
    const res = updateCartItemQty(group, user.id, restaurant, menuItem, delta);
    if (res.error) {
      return { ok: false, error: res.error };
    }
    set((s) => ({ groups: { ...s.groups, [code]: res.group } }));
    const synced = await saveEverywhere(res.group);
    set((s) => ({ groups: { ...s.groups, [code]: synced } }));
    return { ok: true };
  },

  closeGroupCart: async (code) => {
    const user = get().user;
    const group = get().groups[code];
    if (!user || !group) {
      return { ok: false, error: "Group not found." };
    }
    const res = closeCart(group, user.id, RESTAURANTS_BY_ID);
    if (res.error) {
      return { ok: false, error: res.error };
    }
    const repo = getRepository();
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));
    const synced = await saveEverywhere(res.group);
    await repo.appendNotifications(res.notifications);
    set((s) => ({
      groups: { ...s.groups, [code]: synced },
    }));
    return { ok: true };
  },

  setGroupSplitMode: async (code, mode) => {
    const user = get().user;
    const group = get().groups[code];
    if (!user || !group) return { ok: false, error: "Group not found." };
    const res = changeSplitMode(group, user.id, mode);
    if (res.error) return { ok: false, error: res.error };
    set((s) => ({ groups: { ...s.groups, [code]: res.group } }));
    const synced = await saveEverywhere(res.group);
    set((s) => ({ groups: { ...s.groups, [code]: synced } }));
    return { ok: true };
  },

  proceedToPay: async (code) => {
    const group = get().groups[code];
    if (!group) return { ok: false, error: "Group not found." };
    const res = startPaying(group, RESTAURANTS_BY_ID);
    if (res.error) return { ok: false, error: res.error };
    const repo = getRepository();
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));
    const synced = await saveEverywhere(res.group);
    await repo.appendNotifications(res.notifications);
    set((s) => ({
      groups: { ...s.groups, [code]: synced },
    }));
    return { ok: true };
  },

  payMyShare: async (code, method) => {
    const user = get().user;
    const group = get().groups[code];
    if (!user || !group) return { ok: false, error: "Group not found." };

    const res = recordPayment(group, user.id, method, RESTAURANTS_BY_ID);
    if (res.error) return { ok: false, error: res.error };

    const repo = getRepository();
    // Optimistically update UI immediately so user sees instant feedback
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));

    const syncedGroup = await saveEverywhere(res.group);
    if (res.notifications.length > 0) {
      await repo.appendNotifications(res.notifications);
    }
    set((s) => ({
      groups: { ...s.groups, [code]: syncedGroup },
    }));

    const locked = syncedGroup.status === "LOCKED";
    if (locked) {
      await get().placeAllGroupOrders(code);
    }
    return { ok: true, locked };
  },

  placeAllGroupOrders: async (code) => {
    const group = get().groups[code];
    if (!group) return { ok: false, error: "Group not found." };
    if (group.status === "ORDERED" || group.status === "DELIVERING" || group.status === "DONE") {
      return { ok: true };
    }
    if (get().placingOrdersForCode === code) {
      return { ok: true };
    }

    set({ placingOrdersForCode: code });
    try {
      const itemsByRest = new Map<string, typeof group.items>();
      for (const item of group.items) {
        if (item.qty <= 0) continue;
        const list = itemsByRest.get(item.restaurantId) ?? [];
        list.push(item);
        itemsByRest.set(item.restaurantId, list);
      }

      const placedOrders: RestaurantOrder[] = [];
      let anyNotice: string | undefined;

      for (const [restaurantId, items] of itemsByRest.entries()) {
        const rest = RESTAURANTS_BY_ID[restaurantId];
        const response = await fetch("/api/swiggy/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantId,
            dropPoint: group.dropPoint,
            groupCode: group.code,
            confirmRealOrder: false,
            items: items.map((i) => ({
              menuItemId: i.menuItemId,
              name: i.name,
              qty: i.qty,
              pricePaise: i.pricePaise,
            })),
          }),
        });

        if (!response.ok) {
          throw new Error("Order API returned an error");
        }
        const data = (await response.json()) as {
          swiggyOrderId: string;
          etaMinutes: number;
          step: RestaurantOrder["step"];
          providerMode: "mock" | "mcp";
          notice?: string;
        };
        if (data.notice) anyNotice = data.notice;

        placedOrders.push({
          id: `order-${code}-${restaurantId}`,
          restaurantId,
          restaurantName: rest?.name ?? restaurantId,
          restaurantEmoji: rest?.emoji ?? "🍽️",
          swiggyOrderId: data.swiggyOrderId,
          providerMode: data.providerMode,
          items,
          subtotalPaise: items.reduce((sum, i) => sum + i.pricePaise * i.qty, 0),
          etaMinutes: data.etaMinutes,
          step: data.step,
          updatedAt: Date.now(),
        });
      }

      const placedRes = markOrdersPlaced(group, placedOrders);
      const repo = getRepository();
      await saveEverywhere(placedRes.group);
      await repo.appendNotifications(placedRes.notifications);

      set((s) => ({
        groups: { ...s.groups, [code]: placedRes.group },
        notifications: [...placedRes.notifications, ...s.notifications],
        placingOrdersForCode: null,
      }));

      return { ok: true, notice: anyNotice };
    } catch {
      set({ placingOrdersForCode: null });
      return {
        ok: false,
        error: "Swiggy order service was slow or failed. Tap Retry to place orders.",
      };
    }
  },

  removePendingMembers: async (code) => {
    const user = get().user;
    const group = get().groups[code];
    if (!user || !group) return { ok: false, error: "Group not found." };

    const res = removePendingMembersAndContinue(group, user.id, RESTAURANTS_BY_ID);
    if (res.error) return { ok: false, error: res.error };

    const repo = getRepository();
    await saveEverywhere(res.group);
    await repo.appendNotifications(res.notifications);
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));

    if (res.group.status === "LOCKED") {
      await get().placeAllGroupOrders(code);
    }

    return { ok: true, flaggedRestaurants: res.flaggedRestaurants };
  },

  sendPaymentReminders: async (code) => {
    const group = get().groups[code];
    if (!group) return;
    const pending = group.members.filter((m) => m.paymentStatus === "pending");
    if (pending.length === 0) return;

    const split = computeSplit({
      items: group.items,
      members: group.members,
      restaurantsById: RESTAURANTS_BY_ID,
      mode: group.splitMode,
    });
    const now = Date.now();
    const notifs: AppNotification[] = pending.map((m) => {
      const owed =
        split.memberBreakdowns.find((b) => b.memberId === m.userId)?.totalPaise ?? 0;
      return {
        id: `notif-rem-${code}-${m.userId}-${now}`,
        groupCode: code,
        type: "reminder",
        title: `${m.name}: Your share is ${formatRs(owed)}, pay now`,
        body: `Reminder sent for "${group.name}" at ${group.dropPoint}.`,
        createdAt: now,
        read: false,
      };
    });

    await getRepository().appendNotifications(notifs);
    set((s) => ({ notifications: [...notifs, ...s.notifications] }));
    get().pushToast(
      `Reminded ${pending.map((p) => p.name).join(", ")}`,
      "success",
    );
  },

  advanceDelivery: async (code, orderId) => {
    const group = get().groups[code];
    if (!group) return;

    let current = group;
    if (current.status === "ORDERED") {
      current = startDelivering(current).group;
    }

    const res = advanceDeliveryStep(current, orderId);
    const repo = getRepository();
    await saveEverywhere(res.group);
    if (res.notifications.length > 0) {
      await repo.appendNotifications(res.notifications);
    }
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));
  },

  rateOrder: async (code, rating) => {
    const group = get().groups[code];
    if (!group) return;
    const updated: GroupOrder = { ...group, rating };
    await saveEverywhere(updated);
    set((s) => ({ groups: { ...s.groups, [code]: updated } }));
  },

  saveGroupAsSquad: async (code, name) => {
    const group = get().groups[code];
    if (!group) return { ok: false };
    const squad: Squad = {
      id: `squad-${Date.now()}`,
      name: name.trim(),
      dropPoint: group.dropPoint,
      members: group.members.map((m) => ({
        userId: m.userId,
        name: m.name,
        avatarColor: m.avatarColor,
      })),
      createdAt: Date.now(),
      lastOrderedAt: Date.now(),
    };
    const updatedGroup: GroupOrder = { ...group, squadSavedId: squad.id };
    const repo = getRepository();
    await repo.saveSquad(squad);
    await repo.saveGroup(updatedGroup);
    set((s) => ({
      squads: [squad, ...s.squads],
      groups: { ...s.groups, [code]: updatedGroup },
    }));
    return { ok: true, squadId: squad.id };
  },

  reorderFromSquad: async (squadId) => {
    const squad = get().squads.find((s) => s.id === squadId);
    const user = get().user ?? SEED_USERS[0];
    if (!squad) return null;

    const now = Date.now();
    const code = generateCode();
    const members = squad.members.map((m, idx) => ({
      userId: m.userId,
      name: m.name,
      avatarColor: m.avatarColor,
      role: (m.userId === user.id || idx === 0 ? "organizer" : "member") as
        | "organizer"
        | "member",
      joinedAt: now,
      status: "joined" as const,
      paymentStatus: "none" as const,
    }));
    if (!members.some((m) => m.userId === user.id)) {
      members.unshift({
        userId: user.id,
        name: user.name,
        avatarColor: user.avatarColor,
        role: "organizer",
        joinedAt: now,
        status: "joined",
        paymentStatus: "none",
      });
    }

    const group: GroupOrder = {
      code,
      name: `${squad.name} order`,
      organizerId: user.id,
      dropPoint: squad.dropPoint,
      deadlineAt: now + 20 * 60_000,
      createdAt: now,
      status: "OPEN",
      lateNightMode: false,
      eventConfig: {
        enabled: false,
        eventName: "",
        headcount: members.length,
        perHeadBudgetPaise: rupeesToPaise(200),
      },
      splitMode: "byItems",
      members,
      items: [],
      orders: [],
    };

    await saveEverywhere(group);
    set((s) => ({ groups: { ...s.groups, [code]: group } }));
    return code;
  },

  updateEventConfig: async (code, patch) => {
    const group = get().groups[code];
    if (!group) return;
    const updated: GroupOrder = {
      ...group,
      eventConfig: { ...group.eventConfig, ...patch },
    };
    await saveEverywhere(updated);
    set((s) => ({ groups: { ...s.groups, [code]: updated } }));
  },

  cancelGroupOrder: async (code) => {
    const user = get().user;
    const group = get().groups[code];
    if (!user || !group) return { ok: false, error: "Group not found." };
    const res = cancelGroup(group, user.id);
    if (res.error) return { ok: false, error: res.error };
    const repo = getRepository();
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));
    const synced = await saveEverywhere(res.group);
    await repo.appendNotifications(res.notifications);
    set((s) => ({
      groups: { ...s.groups, [code]: synced },
    }));
    return { ok: true };
  },

  checkExpiry: async (code) => {
    const group = get().groups[code];
    if (!group) return;
    const res = expireGroupIfPastDeadline(group);
    if (res.group.status !== group.status) {
      const repo = getRepository();
      await saveEverywhere(res.group);
      await repo.appendNotifications(res.notifications);
      set((s) => ({
        groups: { ...s.groups, [code]: res.group },
        notifications: [...res.notifications, ...s.notifications],
      }));
    }
  },

  markAllRead: async () => {
    await getRepository().markAllNotificationsRead();
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  // === DEMO CONTROLS (strictly manual, triggered by presenter) ===
  demoAddFriends: async (code) => {
    const group = get().groups[code];
    if (!group || group.status !== "OPEN") return 0;

    let current = group;
    const allNotifs: AppNotification[] = [];
    let added = 0;

    for (const demoUser of SEED_USERS) {
      if (!current.members.some((m) => m.userId === demoUser.id)) {
        const res = joinGroup(current, demoUser);
        if (!res.error) {
          current = res.group;
          allNotifs.push(...res.notifications);
          added++;
        }
      }
    }

    if (added > 0) {
      const repo = getRepository();
      await saveEverywhere(current);
      await repo.appendNotifications(allNotifs);
      set((s) => ({
        groups: { ...s.groups, [code]: current },
        notifications: [...allNotifs, ...s.notifications],
      }));
    }
    return added;
  },

  demoAddRandomItems: async (code) => {
    const group = get().groups[code];
    if (!group || group.status !== "OPEN") return 0;

    // Pick 3 distinct demo dishes from 3 restaurants (meeting minOrder!)
    const picks: Array<{ userId: string; restId: string; itemIdx: number; qty: number }> = [
      { userId: "u-rahul", restId: "burger-point", itemIdx: 0, qty: 1 }, // Classic Burger Rs 149
      { userId: "u-aman", restId: "biryani-house", itemIdx: 0, qty: 1 }, // Chicken Biryani Rs 199
      { userId: "u-sneha", restId: "roll-corner", itemIdx: 0, qty: 1 }, // Paneer Roll Rs 99
      { userId: "u-priya", restId: "chai-maggi-adda", itemIdx: 0, qty: 1 }, // Cheese Maggi Rs 99
    ];

    let current = group;
    let addedCount = 0;

    for (const pick of picks) {
      const memberExists = current.members.some((m) => m.userId === pick.userId);
      if (!memberExists) continue;
      const rest =
        RESTAURANTS_BY_ID[pick.restId] ?? SEED_RESTAURANTS[0];
      const menuItem = rest.menu[pick.itemIdx];
      if (!menuItem) continue;

      const alreadyHas = current.items.some(
        (it) =>
          it.memberId === pick.userId &&
          it.restaurantId === rest.id &&
          it.menuItemId === menuItem.id,
      );
      if (!alreadyHas) {
        const res = updateCartItemQty(
          current,
          pick.userId,
          rest,
          menuItem,
          pick.qty,
        );
        if (!res.error) {
          current = res.group;
          addedCount++;
        }
      }
    }

    if (addedCount > 0) {
      await saveEverywhere(current);
      set((s) => ({ groups: { ...s.groups, [code]: current } }));
    }
    return addedCount;
  },

  demoMarkNextFriendPaid: async (code) => {
    const group = get().groups[code];
    if (!group || group.status !== "PAYING") return false;
    const activeUserId = get().user?.id;
    const pendingOther =
      group.members.find(
        (m) => m.paymentStatus === "pending" && m.userId !== activeUserId,
      ) ?? group.members.find((m) => m.paymentStatus === "pending");

    if (!pendingOther) return false;
    const methods = ["Google Pay", "PhonePe", "Paytm"];
    const method = methods[Math.floor(Math.random() * methods.length)];
    const res = recordPayment(
      group,
      pendingOther.userId,
      method,
      RESTAURANTS_BY_ID,
    );
    const repo = getRepository();
    await saveEverywhere(res.group);
    await repo.appendNotifications(res.notifications);
    set((s) => ({
      groups: { ...s.groups, [code]: res.group },
      notifications: [...res.notifications, ...s.notifications],
    }));

    if (res.group.status === "LOCKED") {
      await get().placeAllGroupOrders(code);
    }
    return true;
  },

  demoMarkAllPaid: async (code) => {
    let group = get().groups[code];
    if (!group || group.status !== "PAYING") return;

    const allNotifs: AppNotification[] = [];
    for (const m of group.members) {
      if (m.paymentStatus === "pending") {
        const res = recordPayment(group, m.userId, "Google Pay", RESTAURANTS_BY_ID);
        group = res.group;
        allNotifs.push(...res.notifications);
      }
    }

    const repo = getRepository();
    await saveEverywhere(group);
    await repo.appendNotifications(allNotifs);
    set((s) => ({
      groups: { ...s.groups, [code]: group },
      notifications: [...allNotifs, ...s.notifications],
    }));

    if (group.status === "LOCKED") {
      await get().placeAllGroupOrders(code);
    }
  },

  demoSetSpeed: (speed) => {
    set({ deliverySpeed: speed });
  },

  demoLoadHostelGroup: async () => {
    const fresh = createDemoGroupHostelA(Date.now());
    await saveEverywhere(fresh);
    set((s) => ({
      groups: { ...s.groups, [fresh.code]: fresh },
    }));
    return fresh.code;
  },

  demoResetAll: async () => {
    const repo = getRepository();
    const fresh = await repo.resetAll();
    set({
      groups: fresh.groups,
      squads: fresh.squads,
      notifications: fresh.notifications,
      customDropPoints: fresh.customDropPoints,
      deliverySpeed: 1,
    });
  },
}));

export function getDemoUserByIndex(idx: number): User {
  return SEED_USERS[idx % SEED_USERS.length];
}

export function getNextAvatarColor(current: AvatarColor): AvatarColor {
  const colors: AvatarColor[] = ["#FC8019", "#2F6FDE", "#1E9E5A", "#8A4FD6"];
  return colors[(colors.indexOf(current) + 1) % colors.length];
}
