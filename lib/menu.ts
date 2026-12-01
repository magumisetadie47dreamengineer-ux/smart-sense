import type { MenuCategory, MenuItem, Promotion } from "./types";

export const CATEGORIES: { id: MenuCategory; label: string }[] = [
  { id: "boxes", label: "Boxes" },
  { id: "handhelds", label: "Handhelds" },
  { id: "sides", label: "Sides" },
  { id: "drinks", label: "Drinks" },
];

export const MENU: MenuItem[] = [
  {
    id: "chicken-chips",
    name: "Chicken & Chips Box",
    description: "Crispy quarter chicken, salted chips, peri dip.",
    price: 4.5,
    category: "boxes",
    tag: "Popular",
    image: "/food/chicken-chips.jpg",
    available: true,
  },
  {
    id: "beef-sadza",
    name: "Beef Stew & Sadza",
    description: "Slow beef stew, sadza, mixed greens.",
    price: 3.5,
    category: "boxes",
    image: "/food/beef-sadza.jpg",
    available: true,
  },
  {
    id: "chicken-rice",
    name: "Grilled Chicken Rice",
    description: "Char-grilled chicken, savoury rice, coleslaw.",
    price: 4,
    category: "boxes",
    image: "/food/chicken-rice.jpg",
    available: true,
  },
  {
    id: "veg-rice",
    name: "Veggie Rice Box",
    description: "Seasoned veg, rice, tomato relish.",
    price: 3,
    category: "boxes",
    image: "/food/veg-rice.jpg",
    available: true,
  },
  {
    id: "russian-chips",
    name: "Russian & Chips",
    description: "Grilled russian, chips, mustard.",
    price: 3,
    category: "boxes",
    image: "/food/russian-chips.jpg",
    available: true,
  },
  {
    id: "smash-burger",
    name: "Campus Smash Burger",
    description: "Beef patty, cheese, pickles, toasted bun.",
    price: 3.5,
    category: "handhelds",
    tag: "New",
    image: "/food/smash-burger.jpg",
    available: true,
  },
  {
    id: "chicken-burger",
    name: "Crispy Chicken Burger",
    description: "Fried chicken, slaw, chilli mayo.",
    price: 3.5,
    category: "handhelds",
    image: "/food/chicken-burger.jpg",
    available: true,
  },
  {
    id: "boerewors",
    name: "Boerewors Roll",
    description: "Grilled wors, fried onion, tomato sauce.",
    price: 2.5,
    category: "handhelds",
    image: "/food/boerewors.jpg",
    available: true,
  },
  {
    id: "extra-sadza",
    name: "Extra Sadza",
    description: "One extra round.",
    price: 0.5,
    category: "sides",
    image: "/food/extra-sadza.jpg",
    available: true,
  },
  {
    id: "extra-chips",
    name: "Extra Chips",
    description: "Portion of salted chips.",
    price: 1,
    category: "sides",
    image: "/food/extra-chips.jpg",
    available: true,
  },
  {
    id: "coleslaw",
    name: "Coleslaw",
    description: "Cabbage slaw, creamy dressing.",
    price: 0.8,
    category: "sides",
    image: "/food/coleslaw.jpg",
    available: true,
  },
  {
    id: "coke",
    name: "Coke 500ml",
    description: "Ice-cold bottle.",
    price: 1,
    category: "drinks",
    image: "/food/coke.jpg",
    available: true,
  },
  {
    id: "mazoe",
    name: "Mazoe 500ml",
    description: "Orange crush, campus classic.",
    price: 1,
    category: "drinks",
    image: "/food/mazoe.jpg",
    available: true,
  },
  {
    id: "cream-soda",
    name: "Cream Soda 500ml",
    description: "Sparletta bottle.",
    price: 1,
    category: "drinks",
    image: "/food/cream-soda.jpg",
    available: true,
  },
  {
    id: "water",
    name: "Still Water",
    description: "500ml bottled water.",
    price: 0.5,
    category: "drinks",
    image: "/food/water.jpg",
    available: true,
  },
];

export const DEFAULT_PROMOTIONS: Promotion[] = [
  {
    id: "box-lunch",
    title: "Campus lunch cut",
    description: "10% off every box. Grab chips, sadza or rice and keep the change for a drink.",
    kind: "percent",
    value: 10,
    itemIds: [],
    category: "boxes",
    badge: "10% off boxes",
    active: true,
  },
  {
    id: "smash-hour",
    title: "Smash hour",
    description: "Campus Smash Burger for $3.00 — fifty cents off while the grill is hot.",
    kind: "amount",
    value: 0.5,
    itemIds: ["smash-burger"],
    badge: "Save $0.50",
    active: true,
  },
  {
    id: "weekend-featured",
    title: "Kitchen pick",
    description: "Chicken & Chips is on the window board today. Same price, extra crunch.",
    kind: "featured",
    value: 0,
    itemIds: ["chicken-chips"],
    badge: "Featured",
    active: true,
  },
];

export function getMenuItem(id: string) {
  return MENU.find((item) => item.id === id);
}

export function slugifyName(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 32);
  return slug || `item-${Date.now().toString(36)}`;
}
