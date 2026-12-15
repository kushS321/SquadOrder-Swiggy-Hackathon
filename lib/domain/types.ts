import { z } from "zod";

export const AVATAR_COLORS = ["#FC8019", "#2F6FDE", "#1E9E5A", "#8A4FD6"] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

export type GroupStatus =
  | "OPEN"
  | "CLOSED"
  | "PAYING"
  | "LOCKED"
  | "ORDERED"
  | "DELIVERING"
  | "DONE"
  | "EXPIRED"
  | "CANCELLED";

export type SplitMode = "byItems" | "equal";

export type DeliveryStep = "Preparing" | "Picked up" | "On the way" | "Arrived";

export const DELIVERY_STEPS: DeliveryStep[] = [
  "Preparing",
  "Picked up",
  "On the way",
  "Arrived",
];

export interface User {
  id: string;
  name: string;
  phone: string;
  avatarColor: AvatarColor;
  dietPref?: "veg" | "non-veg" | "both";
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  pricePaise: number;
  veg: boolean;
  category: string;
  emoji: string;
  description?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  emoji: string;
  cuisineTag: string;
  rating: number;
  etaMinutes: number;
  priceRange: string;
  isVeg: boolean;
  opensLate: boolean;
  closingTime: string;
  lat: number;
  lng: number;
  minOrderPaise: number;
  deliveryFeePaise: number;
  platformFeePaise: number;
  categories: string[];
  menu: MenuItem[];
}

export interface CartItem {
  id: string;
  memberId: string;
  restaurantId: string;
  menuItemId: string;
  name: string;
  pricePaise: number;
  qty: number;
  veg: boolean;
  emoji: string;
  addedAt: number;
}

export interface GroupMember {
  userId: string;
  name: string;
  avatarColor: AvatarColor;
  role: "organizer" | "member";
  joinedAt: number;
  status: "joined" | "choosing" | "added";
  paymentStatus: "none" | "pending" | "paid";
  paidAmountPaise?: number;
  paidVia?: string;
  adjustmentPaise?: number;
  adjustmentNote?: string;
}

export interface RestaurantOrder {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantEmoji: string;
  swiggyOrderId: string;
  providerMode: "mock" | "mcp";
  items: CartItem[];
  subtotalPaise: number;
  etaMinutes: number;
  step: DeliveryStep;
  updatedAt: number;
}

export interface EventConfig {
  enabled: boolean;
  eventName: string;
  headcount: number;
  perHeadBudgetPaise: number;
}

export interface GroupOrder {
  code: string;
  name: string;
  organizerId: string;
  dropPoint: string;
  deadlineAt: number;
  createdAt: number;
  status: GroupStatus;
  lateNightMode: boolean;
  eventConfig: EventConfig;
  splitMode: SplitMode;
  members: GroupMember[];
  items: CartItem[];
  orders: RestaurantOrder[];
  rating?: number;
  squadSavedId?: string;
  belowMinWarnings?: string[];
  removedMemberIds?: string[];
  memberItemUpdatedAt?: Record<string, number>;
  splitModeUpdatedAt?: number;
}

export interface Squad {
  id: string;
  name: string;
  dropPoint: string;
  members: {
    userId: string;
    name: string;
    avatarColor: AvatarColor;
  }[];
  createdAt: number;
  lastOrderedAt?: number;
}

export interface AppNotification {
  id: string;
  groupCode: string;
  type: "reminder" | "deadline" | "payment" | "arrival" | "update";
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
}

export const CreateGroupSchema = z.object({
  name: z.string().trim().min(2, "Enter a group name (at least 2 characters)").max(60),
  dropPoint: z.string().trim().min(2, "Choose or enter a drop point").max(80),
  deadlineMinutes: z.number().int().min(2).max(180),
  lateNightMode: z.boolean(),
  eventMode: z.boolean(),
  eventName: z.string().trim().max(60).optional(),
  headcount: z.number().int().min(2).max(500).optional(),
  perHeadBudgetRs: z.number().min(20).max(5000).optional(),
});

export const PhoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const OtpSchema = z
  .string()
  .regex(/^\d{6}$/, "Enter the 6-digit OTP code");

export const SaveSquadSchema = z.object({
  name: z.string().trim().min(2, "Enter a squad name").max(40),
});
