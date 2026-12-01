export const STORE = {
  name: "Bite Box",
  area: "NUST campus area, Bulawayo",
  window: "Collect at the Bite Box window",
  hours: "Open 08:00–20:00, CAT",
  prepMinutes: 20,
};

export const PAYMENT = {
  ecocashNumber: process.env.NEXT_PUBLIC_ECOCASH_NUMBER ?? "0772 445 221",
  innbucksHandle: process.env.NEXT_PUBLIC_INNBUCKS_HANDLE ?? "BiteBoxNUST",
  onemoneyNumber: process.env.NEXT_PUBLIC_ONEMONEY_NUMBER ?? "0712 445 221",
};

export const PAYMENT_METHODS: {
  id: import("./types").PaymentMethod;
  label: string;
  hint: string;
}[] = [
  { id: "ecocash", label: "EcoCash", hint: "Instant · most used" },
  { id: "innbucks", label: "InnBucks", hint: "BiteBoxNUST handle" },
  { id: "onemoney", label: "OneMoney", hint: "NetOne wallet" },
  { id: "cash", label: "Cash", hint: "Pay at the window" },
];
