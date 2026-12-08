import { describe, expect, it } from "vitest";
import {
  amountSchema,
  assignSchema,
  changePasswordSchema,
  cleanPhone,
  customerMatches,
  customerSchema,
  editOrderSchema,
  firstError,
  loginSchema,
  newOrderSchema,
  notDeliveredSchema,
  resetPasswordSchema,
  salesRangeSchema,
  userSchema,
} from "./schemas";

const order = {
  placeId: "2",
  address: "Street 9, building 4",
  description: "2 pizzas",
  price: "250",
  deliveryFee: "23",
  prepaid: false,
};

describe("form rules (the server's limits)", () => {
  it("cleans a phone the way the server stores it", () => {
    expect(cleanPhone(" +20 100-123 4567 ")).toBe("201001234567");
  });

  it("login needs an email and a password", () => {
    expect(loginSchema.isValidSync({ email: "leader@wassal.test", password: "x" })).toBe(true);
    expect(loginSchema.isValidSync({ email: "leader", password: "x" })).toBe(false);
    expect(loginSchema.isValidSync({ email: "leader@wassal.test", password: "" })).toBe(false);
  });

  it("a new password follows Identity's rules, differs from the old one and is typed twice", () => {
    const ok = {
      currentPassword: "Start123",
      newPassword: "Better456",
      confirmPassword: "Better456",
    };
    expect(changePasswordSchema.isValidSync(ok)).toBe(true);
    expect(
      changePasswordSchema.isValidSync({
        ...ok,
        newPassword: "better456",
        confirmPassword: "better456",
      }),
    ).toBe(false);
    expect(changePasswordSchema.isValidSync({ ...ok, confirmPassword: "Better457" })).toBe(false);
    expect(
      changePasswordSchema.isValidSync({
        ...ok,
        newPassword: "Start123",
        confirmPassword: "Start123",
      }),
    ).toBe(false);
    expect(resetPasswordSchema.isValidSync({ password: "Reset123" })).toBe(true);
    expect(resetPasswordSchema.isValidSync({ password: "Short1A" })).toBe(false);
    expect(resetPasswordSchema.isValidSync({ password: "NODIGITSHERE" })).toBe(false);
  });

  it("applies the same uppercase, lowercase, number and length rules to every new password", () => {
    const valid = "Better456";
    const invalid = ["Short1A", "lowercase9", "UPPERCASE9", "NoNumberA"];
    const account = {
      name: "Rider Two",
      email: "rider2@wassal.test",
      role: "Rider",
      password: valid,
    };

    expect(resetPasswordSchema.isValidSync({ password: valid })).toBe(true);
    expect(userSchema.isValidSync(account)).toBe(true);
    expect(
      changePasswordSchema.isValidSync({
        currentPassword: "Given123",
        newPassword: valid,
        confirmPassword: valid,
      }),
    ).toBe(true);

    for (const password of invalid) {
      expect(resetPasswordSchema.isValidSync({ password })).toBe(false);
      expect(userSchema.isValidSync({ ...account, password })).toBe(false);
      expect(
        changePasswordSchema.isValidSync({
          currentPassword: "Given123",
          newPassword: password,
          confirmPassword: password,
        }),
      ).toBe(false);
    }
  });

  it("an amount is whole pounds from 0 to 200,000", () => {
    for (const good of ["0", "150", "200000"])
      expect(amountSchema.isValidSync({ collectedAmount: good })).toBe(true);
    for (const bad of ["-1", "12.5", "200001", "abc"])
      expect(amountSchema.isValidSync({ collectedAmount: bad })).toBe(false);
  });

  it("a not-delivered reason has 3 to 200 characters after trimming", () => {
    expect(notDeliveredSchema.isValidSync({ reason: "Nobody answered" })).toBe(true);
    expect(notDeliveredSchema.isValidSync({ reason: "  ok  " })).toBe(false);
    expect(notDeliveredSchema.isValidSync({ reason: "x".repeat(201) })).toBe(false);
  });

  it("a customer has a name, a mobile, an area and an address", () => {
    const ok = {
      name: "Mona Ali",
      phone: "0100 123 4567",
      placeId: "3",
      address: "Street 5, building 2",
    };
    expect(customerSchema.isValidSync(ok)).toBe(true);
    expect(customerSchema.isValidSync({ ...ok, name: "M" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, phone: "12345" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, phone: "+20 100-123-4567-8888" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, placeId: "" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, placeId: "15" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, address: "ab" })).toBe(false);
  });

  it("a new order needs the customer's name only when the mobile is new", () => {
    const known = { phone: "01001234567", customerId: 4, name: "", ...order };
    expect(newOrderSchema.isValidSync(known)).toBe(true);
    expect(newOrderSchema.isValidSync({ ...known, customerId: null })).toBe(false);
    expect(newOrderSchema.isValidSync({ ...known, customerId: null, name: "Omar Said" })).toBe(
      true,
    );
  });

  it("an order's description, price and fee stay within the limits", () => {
    expect(editOrderSchema.isValidSync(order)).toBe(true);
    expect(editOrderSchema.isValidSync({ ...order, description: "   " })).toBe(false);
    expect(editOrderSchema.isValidSync({ ...order, price: "100001" })).toBe(false);
    expect(editOrderSchema.isValidSync({ ...order, deliveryFee: "10001" })).toBe(false);
    expect(editOrderSchema.isValidSync({ ...order, price: "0", prepaid: true })).toBe(true);
  });

  it("a new account has a name, an email, a role and a strong first password", () => {
    const ok = {
      name: "Rider Two",
      email: "rider2@wassal.test",
      role: "Rider",
      password: "Start123",
    };
    expect(userSchema.isValidSync(ok)).toBe(true);
    expect(userSchema.isValidSync({ ...ok, role: "Admin" })).toBe(false);
    expect(userSchema.isValidSync({ ...ok, password: "start123" })).toBe(false);
    expect(userSchema.isValidSync({ ...ok, email: `${"a".repeat(92)}@test.com` })).toBe(false);
  });

  it("assigning takes 1 to 50 orders and a rider", () => {
    const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    expect(assignSchema.isValidSync({ orderIds: ids(50), riderId: "r1" })).toBe(true);
    expect(firstError(assignSchema, { orderIds: [], riderId: "r1" })).toBe(
      "Tick at least one order.",
    );
    expect(firstError(assignSchema, { orderIds: ids(51), riderId: "r1" })).toBe(
      "Assign at most 50 orders at once.",
    );
    expect(firstError(assignSchema, { orderIds: ids(2), riderId: "" })).toBe("Choose a rider.");
    expect(firstError(assignSchema, { orderIds: ids(2), riderId: "r1" })).toBeNull();
  });

  it("a sales range runs forwards and covers at most 366 days", () => {
    expect(salesRangeSchema.isValidSync({ from: "2026-11-08", to: "2026-12-07" })).toBe(true);
    expect(salesRangeSchema.isValidSync({ from: "2025-12-07", to: "2026-12-07" })).toBe(true);
    expect(firstError(salesRangeSchema, { from: "2025-12-06", to: "2026-12-07" })).toBe(
      "Pick at most 366 days.",
    );
    expect(firstError(salesRangeSchema, { from: "2026-12-07", to: "2026-12-01" })).toBe(
      "The last day must be on or after the first.",
    );
  });
});

describe("customerMatches", () => {
  const customer = { name: "Seif Ahmed", phone: "01119470160" };
  it("fits part of the name, in any case, or part of the mobile", () => {
    expect(customerMatches(customer, "")).toBe(true);
    expect(customerMatches(customer, "  seif ")).toBe(true);
    expect(customerMatches(customer, "AHMED")).toBe(true);
    expect(customerMatches(customer, "0111 947")).toBe(true);
    expect(customerMatches(customer, "Marwan")).toBe(false);
    expect(customerMatches(customer, "0100")).toBe(false);
  });
});
