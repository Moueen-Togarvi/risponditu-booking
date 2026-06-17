/**
 * src/lib/types.ts — shared frontend types (mirror of db_service DTOs).
 */

export interface WeeklyHoursEntry {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export interface ShopPublic {
  id: string;
  slug: string;
  businessName: string;
  shortDescription: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentTextColor: string;
  whatsappPhone: string;
  ownerName: string;
  ownerEmail: string;
  address: string;
  city: string;
  enableMultiService: boolean;
  showOperator: boolean;
  slotDurationMinutes: number;
  timezone: string;
  weeklyHours: WeeklyHoursEntry[];
}

export interface ServicePublic {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  priceFormatted: string;
  category: string | null;
}

export interface OperatorPublic {
  id: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  serviceIds: string[];
}

export interface TimeSlot {
  iso: string;
  label: string;
  available: boolean;
  reason?: string;
}

export interface BookingPublic {
  id: string;
  serviceId: string;
  serviceName: string;
  operatorId: string | null;
  operatorName: string | null;
  customerName: string;
  customerPhone: string;
  date: string;
  durationMinutes: number;
  priceCents: number;
  priceFormatted: string;
  status: string;
}

export interface WhatsappButton {
  type: "reply";
  id: string;
  title: string;
}

export interface WhatsappPreview {
  to: string;
  template: string;
  body: string;
  buttons: WhatsappButton[];
}

export type View = "landing" | "booking" | "manage" | "dashboard" | "reviews";

export interface PreselectSlot {
  serviceId: string;
  slotIso: string;
}

export interface ReviewPublic {
  id: string;
  customerName: string;
  rating: number;
  comment: string | null;
  serviceName: string | null;
  createdAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  distribution: { 5: number; 4: number; 3: number; 2: number; 1: number };
  recent: ReviewPublic[];
}
