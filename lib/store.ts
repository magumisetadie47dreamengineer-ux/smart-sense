import { randomBytes, randomInt } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { DEFAULT_PROMOTIONS, MENU, slugifyName } from "./menu";
import { hashPassword, verifyPassword } from "./password";
import { isZimMobile, normalizePhone } from "./phone";
import { discountedPrice } from "./promos";
import { clockNowLabel, getCollectionSlots, harareDayKey, isValidSlot } from "./slots";
import type {
  DailySales,
  MenuCategory,
  MenuItem,
  Order,
  OrderSource,
  PaymentMethod,
  PlaceOrderInput,
  Promotion,
  PromoKind,
  PublicUser,
  Role,
  Session,
  User,
  WalkInOrderInput,
} from "./types";

const DATA_FILE = path.join(process.cwd(), "data", "app.json");
const LEGACY_ORDERS = path.join(process.cwd(), "data", "orders.json");
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const SESSION_DAYS = 14;
const SALES_STATUSES = new Set(["paid", "ready", "collected"]);

type Database = {
  users: User[];
  sessions: Session[];
  orders: Order[];
  menu: MenuItem[];
  promotions: Promotion[];
};

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(work: () => Promise<T>) {
  const run = queue.then(work, work);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function makeCode() {
  let body = "";
  for (let i = 0; i < 4; i += 1) {
    body += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return `BX-${body}`;
}

function uniqueCode(existing: Set<string>) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = makeCode();
    if (!existing.has(code)) return code;
  }
  throw new Error("Could not allocate an order code");
}

function toPublicUser(user: User): PublicUser {
  return { id: user.id, role: user.role, name: user.name, phone: user.phone };
}

function emptyMethodTotals(): Record<PaymentMethod, number> {
  return { ecocash: 0, innbucks: 0, onemoney: 0, cash: 0 };
}

async function readDb(): Promise<Database> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<Database>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders.map(normalizeOrder) : [],
      menu: seedMenu(parsed.menu),
      promotions: seedPromotions(parsed.promotions),
    };
  } catch {
    try {
      const legacy = JSON.parse(await fs.readFile(LEGACY_ORDERS, "utf8")) as { orders?: Order[] };
      return {
        users: [],
        sessions: [],
        orders: Array.isArray(legacy.orders) ? legacy.orders.map(normalizeOrder) : [],
        menu: seedMenu(undefined),
        promotions: seedPromotions(undefined),
      };
    } catch {
      return {
        users: [],
        sessions: [],
        orders: [],
        menu: seedMenu(undefined),
        promotions: seedPromotions(undefined),
      };
    }
  }
}

function seedMenu(menu: unknown) {
  if (Array.isArray(menu) && menu.length > 0) {
    return menu.map((item) => normalizeMenuItem(item as MenuItem));
  }
  return MENU.map((item) => ({ ...item }));
}

function seedPromotions(promotions: unknown) {
  if (Array.isArray(promotions) && promotions.length > 0) {
    return promotions.map((item) => normalizePromotion(item as Promotion));
  }
  return DEFAULT_PROMOTIONS.map((item) => ({ ...item }));
}

function normalizeMenuItem(item: MenuItem): MenuItem {
  return {
    id: item.id,
    name: item.name,
    description: item.description ?? "",
    price: Number(item.price) || 0,
    category: item.category ?? "boxes",
    tag: item.tag,
    image: item.image || `/food/${item.id}.jpg`,
    available: item.available !== false,
  };
}

function normalizePromotion(promo: Promotion): Promotion {
  return {
    id: promo.id,
    title: promo.title,
    description: promo.description ?? "",
    kind: promo.kind ?? "featured",
    value: Number(promo.value) || 0,
    itemIds: Array.isArray(promo.itemIds) ? promo.itemIds : [],
    category: promo.category,
    badge: promo.badge || "Offer",
    active: promo.active !== false,
  };
}

function normalizeOrder(order: Order): Order {
  return {
    ...order,
    userId: order.userId ?? null,
    source: order.source ?? "online",
  };
}

async function writeDb(db: Database) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, `${JSON.stringify(db, null, 2)}\n`, "utf8");
}

function buildLines(items: { id: string; qty: number }[], menu: MenuItem[], promotions: Promotion[]) {
  if (!items.length) throw new Error("Add at least one item.");
  const active = promotions.filter((promo) => promo.active);
  return items.map((item) => {
    const menuItem = menu.find((entry) => entry.id === item.id);
    if (!menuItem || !menuItem.available) {
      throw new Error("One of the items is no longer on the menu.");
    }
    if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 9) {
      throw new Error("Keep each item between 1 and 9.");
    }
    return {
      id: menuItem.id,
      name: menuItem.name,
      unitPrice: discountedPrice(menuItem, active),
      qty: item.qty,
    };
  });
}

export async function createUser(input: {
  name: string;
  phone: string;
  password: string;
  role: Role;
}) {
  return enqueue(async () => {
    const db = await readDb();
    const name = input.name.trim();
    const phone = normalizePhone(input.phone);
    if (name.length < 2) throw new Error("Enter your name.");
    if (!isZimMobile(phone)) {
      throw new Error("Enter a valid Zimbabwe mobile number, like 0772 123 456.");
    }
    if (input.password.length < 6) throw new Error("Password must be at least 6 characters.");
    if (db.users.some((user) => user.phone === phone)) {
      throw new Error("An account already uses that number. Log in instead.");
    }

    const user: User = {
      id: randomBytes(12).toString("hex"),
      role: input.role,
      name,
      phone,
      passwordHash: await hashPassword(input.password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    await writeDb(db);
    return toPublicUser(user);
  });
}

export async function authenticateUser(phone: string, password: string) {
  return enqueue(async () => {
    const db = await readDb();
    const user = db.users.find((entry) => entry.phone === normalizePhone(phone));
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new Error("Wrong number or password.");
    }
    return toPublicUser(user);
  });
}

export async function createSession(userId: string) {
  return enqueue(async () => {
    const db = await readDb();
    const token = randomBytes(24).toString("hex");
    const expires = new Date();
    expires.setDate(expires.getDate() + SESSION_DAYS);
    db.sessions = db.sessions.filter(
      (session) => session.userId !== userId && new Date(session.expiresAt) > new Date(),
    );
    db.sessions.push({
      token,
      userId,
      expiresAt: expires.toISOString(),
    });
    await writeDb(db);
    return token;
  });
}

export async function deleteSession(token: string) {
  return enqueue(async () => {
    const db = await readDb();
    db.sessions = db.sessions.filter((session) => session.token !== token);
    await writeDb(db);
  });
}

export async function getUserBySession(token: string | undefined | null) {
  if (!token) return null;
  return enqueue(async () => {
    const db = await readDb();
    const session = db.sessions.find((entry) => entry.token === token);
    if (!session || new Date(session.expiresAt) <= new Date()) return null;
    const user = db.users.find((entry) => entry.id === session.userId);
    return user ? toPublicUser(user) : null;
  });
}

export async function listOrders() {
  return enqueue(async () => {
    const db = await readDb();
    return [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
}

export async function listOrdersForUser(userId: string) {
  const orders = await listOrders();
  return orders.filter((order) => order.userId === userId);
}

export async function getOrder(code: string) {
  const orders = await listOrders();
  return orders.find((order) => order.code === code.toUpperCase()) ?? null;
}

export async function createOnlineOrder(input: PlaceOrderInput, student: PublicUser) {
  return enqueue(async () => {
    const db = await readDb();
    if (!isValidSlot(input.collectionTime)) {
      throw new Error("That collection time is no longer available. Pick another slot.");
    }
    if (!["ecocash", "innbucks", "onemoney", "cash"].includes(input.paymentMethod)) {
      throw new Error("Choose a payment method.");
    }

    const lines = buildLines(input.items, db.menu, db.promotions);
    const slot = getCollectionSlots().find((entry) => entry.iso === input.collectionTime);
    const now = new Date().toISOString();
    const order: Order = {
      code: uniqueCode(new Set(db.orders.map((entry) => entry.code))),
      userId: student.id,
      source: "online",
      customerName: student.name,
      phone: student.phone,
      items: lines,
      total: Number(lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0).toFixed(2)),
      paymentMethod: input.paymentMethod,
      collectionTime: input.collectionTime,
      collectionLabel: slot?.label ?? input.collectionTime,
      status: input.paymentMethod === "cash" ? "paid" : "awaiting_payment",
      notes: input.notes?.trim() ?? "",
      createdAt: now,
      updatedAt: now,
    };
    db.orders.push(order);
    await writeDb(db);
    return order;
  });
}

export async function createWalkInOrder(input: WalkInOrderInput, _staff: PublicUser) {
  return enqueue(async () => {
    const db = await readDb();
    const method = input.paymentMethod ?? "cash";
    const name = input.customerName?.trim() || "Walk-in";
    const phone = input.phone ? normalizePhone(input.phone) : "walk-in";
    if (phone !== "walk-in" && !isZimMobile(phone)) {
      throw new Error("Enter a valid Zimbabwe mobile, or leave it blank for walk-in.");
    }

    const lines = buildLines(input.items, db.menu, db.promotions);
    const nowDate = new Date();
    const now = nowDate.toISOString();
    const order: Order = {
      code: uniqueCode(new Set(db.orders.map((entry) => entry.code))),
      userId: null,
      source: "walkin",
      customerName: name,
      phone,
      items: lines,
      total: Number(lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0).toFixed(2)),
      paymentMethod: method,
      collectionTime: now,
      collectionLabel: `Walk-in · ${clockNowLabel(nowDate)}`,
      status: "paid",
      notes: input.notes?.trim() ?? "",
      createdAt: now,
      updatedAt: now,
    };
    db.orders.push(order);
    await writeDb(db);
    return order;
  });
}

const STUDENT_ACTIONS = { payment_sent: "payment_sent" } as const;
const KITCHEN_ACTIONS = {
  paid: "paid",
  ready: "ready",
  collected: "collected",
  cancelled: "cancelled",
} as const;

export async function updateOrder(
  code: string,
  action: string,
  actor: PublicUser,
) {
  return enqueue(async () => {
    const db = await readDb();
    const order = db.orders.find((entry) => entry.code === code.toUpperCase());
    if (!order) throw new Error("No order found for that code.");
    if (order.status === "cancelled" || order.status === "collected") {
      throw new Error("This order is already closed.");
    }

    if (actor.role === "kitchen") {
      const next = KITCHEN_ACTIONS[action as keyof typeof KITCHEN_ACTIONS];
      if (!next) throw new Error("That update is not allowed.");
      order.status = next;
    } else {
      if (order.userId !== actor.id) throw new Error("That ticket is not on your account.");
      const next = STUDENT_ACTIONS[action as keyof typeof STUDENT_ACTIONS];
      if (!next) throw new Error("That update is not allowed.");
      if (order.status !== "awaiting_payment") {
        throw new Error("Payment is already with the kitchen.");
      }
      order.status = next;
    }

    order.updatedAt = new Date().toISOString();
    await writeDb(db);
    return order;
  });
}

export async function getDailySales(day = harareDayKey()): Promise<DailySales> {
  const orders = await listOrders();
  const dayOrders = orders.filter((order) => harareDayKey(new Date(order.createdAt)) === day);
  const counted = dayOrders.filter((order) => SALES_STATUSES.has(order.status));
  const byMethod = emptyMethodTotals();
  const bySource: Record<OrderSource, number> = { online: 0, walkin: 0 };

  for (const order of counted) {
    byMethod[order.paymentMethod] += order.total;
    bySource[order.source] += order.total;
  }

  return {
    day,
    orderCount: counted.length,
    cancelledCount: dayOrders.filter((order) => order.status === "cancelled").length,
    revenue: Number(counted.reduce((sum, order) => sum + order.total, 0).toFixed(2)),
    byMethod: {
      ecocash: Number(byMethod.ecocash.toFixed(2)),
      innbucks: Number(byMethod.innbucks.toFixed(2)),
      onemoney: Number(byMethod.onemoney.toFixed(2)),
      cash: Number(byMethod.cash.toFixed(2)),
    },
    bySource: {
      online: Number(bySource.online.toFixed(2)),
      walkin: Number(bySource.walkin.toFixed(2)),
    },
    orders: counted,
  };
}

export async function getCatalogue(opts?: { includeHidden?: boolean }) {
  return enqueue(async () => {
    const db = await readDb();
    const menu = opts?.includeHidden ? db.menu : db.menu.filter((item) => item.available);
    const promotions = opts?.includeHidden
      ? db.promotions
      : db.promotions.filter((promo) => promo.active);
    return { menu, promotions };
  });
}

export async function saveMenuItem(input: Partial<MenuItem> & { name?: string }) {
  return enqueue(async () => {
    const db = await readDb();
    const name = input.name?.trim() ?? "";
    if (name.length < 2) throw new Error("Enter a dish name.");
    const price = Number(input.price);
    if (!Number.isFinite(price) || price < 0) throw new Error("Enter a valid price.");
    const category = (input.category ?? "boxes") as MenuCategory;
    if (!["boxes", "handhelds", "sides", "drinks"].includes(category)) {
      throw new Error("Pick a category.");
    }

    const id = input.id?.trim() || uniqueMenuId(db.menu, name);
    const existing = db.menu.find((item) => item.id === id);
    const item: MenuItem = {
      id,
      name,
      description: input.description?.trim() ?? existing?.description ?? "",
      price: Number(price.toFixed(2)),
      category,
      tag: input.tag?.trim() || undefined,
      image: input.image?.trim() || existing?.image || `/food/${id}.jpg`,
      available: input.available ?? existing?.available ?? true,
    };
    if (existing) {
      Object.assign(existing, item);
    } else {
      db.menu.push(item);
    }
    await writeDb(db);
    return item;
  });
}

export async function removeMenuItem(id: string) {
  return enqueue(async () => {
    const db = await readDb();
    const next = db.menu.filter((item) => item.id !== id);
    if (next.length === db.menu.length) throw new Error("That dish is not on the catalogue.");
    db.menu = next;
    db.promotions = db.promotions.map((promo) => ({
      ...promo,
      itemIds: promo.itemIds.filter((itemId) => itemId !== id),
    }));
    await writeDb(db);
  });
}

export async function savePromotion(input: Partial<Promotion> & { title?: string }) {
  return enqueue(async () => {
    const db = await readDb();
    const title = input.title?.trim() ?? "";
    if (title.length < 2) throw new Error("Enter an offer title.");
    const kind = (input.kind ?? "featured") as PromoKind;
    if (!["percent", "amount", "featured"].includes(kind)) {
      throw new Error("Pick percent, amount or featured.");
    }
    const id = input.id?.trim() || `promo-${randomBytes(4).toString("hex")}`;
    const existing = db.promotions.find((promo) => promo.id === id);
    const promo: Promotion = {
      id,
      title,
      description: input.description?.trim() ?? existing?.description ?? "",
      kind,
      value: Number(input.value) || 0,
      itemIds: Array.isArray(input.itemIds) ? input.itemIds : existing?.itemIds ?? [],
      category: input.category || undefined,
      badge: input.badge?.trim() || existing?.badge || "Offer",
      active: input.active ?? existing?.active ?? true,
    };
    if (existing) Object.assign(existing, promo);
    else db.promotions.push(promo);
    await writeDb(db);
    return promo;
  });
}

export async function removePromotion(id: string) {
  return enqueue(async () => {
    const db = await readDb();
    const next = db.promotions.filter((promo) => promo.id !== id);
    if (next.length === db.promotions.length) throw new Error("That offer is not on the board.");
    db.promotions = next;
    await writeDb(db);
  });
}

function uniqueMenuId(menu: MenuItem[], name: string) {
  const base = slugifyName(name);
  if (!menu.some((item) => item.id === base)) return base;
  return `${base}-${randomBytes(2).toString("hex")}`;
}
