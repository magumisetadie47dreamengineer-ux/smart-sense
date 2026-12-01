export type PaymentMethod = "ecocash" | "innbucks" | "onemoney" | "cash";

export type OrderStatus =
  | "awaiting_payment"
  | "payment_sent"
  | "paid"
  | "ready"
  | "collected"
  | "cancelled";

export type MenuCategory = "boxes" | "handhelds" | "sides" | "drinks";

export type Role = "student" | "kitchen";

export type OrderSource = "online" | "walkin";

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: MenuCategory;
  tag?: string;
  image: string;
  available: boolean;
};

export type PromoKind = "percent" | "amount" | "featured";

export type Promotion = {
  id: string;
  title: string;
  description: string;
  kind: PromoKind;
  value: number;
  itemIds: string[];
  category?: MenuCategory;
  badge: string;
  active: boolean;
};

export type CartLine = {
  id: string;
  name: string;
  unitPrice: number;
  qty: number;
};

export type PublicUser = {
  id: string;
  role: Role;
  name: string;
  phone: string;
};

export type User = PublicUser & {
  passwordHash: string;
  createdAt: string;
};

export type Session = {
  token: string;
  userId: string;
  expiresAt: string;
};

export type Order = {
  code: string;
  userId: string | null;
  source: OrderSource;
  customerName: string;
  phone: string;
  items: CartLine[];
  total: number;
  paymentMethod: PaymentMethod;
  collectionTime: string;
  collectionLabel: string;
  status: OrderStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type PlaceOrderInput = {
  items: { id: string; qty: number }[];
  paymentMethod: PaymentMethod;
  collectionTime: string;
  notes?: string;
};

export type WalkInOrderInput = {
  customerName?: string;
  phone?: string;
  items: { id: string; qty: number }[];
  paymentMethod?: PaymentMethod;
  notes?: string;
};

export type DailySales = {
  day: string;
  orderCount: number;
  cancelledCount: number;
  revenue: number;
  byMethod: Record<PaymentMethod, number>;
  bySource: Record<OrderSource, number>;
  orders: Order[];
};
