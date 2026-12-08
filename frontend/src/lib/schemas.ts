import * as yup from "yup";

// The same limits as the server (design section 4.9), so most mistakes never leave the phone.

/** Digits only: spaces, dashes and a leading + removed, as the server stores phones. */
export const cleanPhone = (raw: string) => raw.trim().replace(/[\s-]/g, "").replace(/^\+/, "");

/** Whether a search (part of the name or of the mobile) fits a customer; an empty search fits all. */
export function customerMatches(customer: { name: string; phone: string }, search: string) {
  const term = search.trim().toLowerCase();
  if (!term) return true;
  const digits = cleanPhone(search);
  return (
    customer.name.toLowerCase().includes(term) || (digits !== "" && customer.phone.includes(digits))
  );
}

/** The first broken rule's message, or null when the value passes. */
export function firstError(schema: { validateSync: (value: unknown) => unknown }, value: unknown) {
  try {
    schema.validateSync(value);
    return null;
  } catch (error) {
    return error instanceof yup.ValidationError ? error.message : String(error);
  }
}

const personName = yup
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(60, "Use at most 60 characters.")
  .required("Name is required.");

const email = yup
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(100, "Use at most 100 characters.")
  .required("Email is required.");

export const NEW_PASSWORD_HINT =
  "At least 8 characters, including an uppercase letter, a lowercase letter, and a number.";

/** Identity's rules on the server: at least 8 characters, uppercase, lowercase and a number. */
const newPassword = yup
  .string()
  .min(8, "Use at least 8 characters.")
  .matches(/[A-Z]/, "Include an uppercase letter.")
  .matches(/[a-z]/, "Include a lowercase letter.")
  .matches(/\d/, "Include a number.")
  .required("Password is required.");

const phone = yup
  .string()
  .required("Mobile is required.")
  .test("phone", "Enter a mobile number of 7 to 15 digits.", (value) =>
    /^\d{7,15}$/.test(cleanPhone(value ?? "")),
  );

const address = yup
  .string()
  .trim()
  .min(3, "Use at least 3 characters.")
  .max(200, "Use at most 200 characters.")
  .required("Address is required.");

const place = yup
  .number()
  .typeError("Choose an area.")
  .integer("Choose an area.")
  .min(0, "Choose an area.")
  .max(14, "Choose an area.")
  .required("Choose an area.");

const wholeEGP = (label: string, max: number) =>
  yup
    .number()
    .typeError(`${label} must be a number.`)
    .integer("Use whole pounds.")
    .min(0, `${label} cannot be negative.`)
    .max(max, `${label} can be at most ${max.toLocaleString("en-US")}.`)
    .required(`${label} is required.`);

export const loginSchema = yup.object({
  email: yup.string().trim().email("Enter a valid email address.").required("Email is required."),
  password: yup.string().required("Password is required."),
});

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required("Enter your current password."),
  newPassword: newPassword.notOneOf(
    [yup.ref("currentPassword")],
    "Choose a password different from the current one.",
  ),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("newPassword")], "The two passwords differ.")
    .required("Type the new password again."),
});

export const resetPasswordSchema = yup.object({ password: newPassword });

export const userSchema = yup.object({
  name: personName,
  email,
  role: yup.string().oneOf(["Leader", "Rider"], "Choose a role.").required("Choose a role."),
  password: newPassword,
});

export const customerSchema = yup.object({ name: personName, phone, placeId: place, address });

const orderFields = {
  placeId: place,
  address,
  description: yup
    .string()
    .trim()
    .max(200, "Use at most 200 characters.")
    .required("Say what to deliver."),
  price: wholeEGP("The price", 100_000),
  deliveryFee: wholeEGP("The fee", 10_000),
  prepaid: yup.boolean().required(),
};

export const editOrderSchema = yup.object(orderFields);

/** customerId is set once the mobile was found; a new customer needs a name instead. */
export const newOrderSchema = yup.object({
  phone,
  customerId: yup.number().nullable().defined(),
  name: yup.string().when("customerId", {
    is: (id: number | null) => id === null,
    then: () => personName,
    otherwise: (schema) => schema.notRequired(),
  }),
  ...orderFields,
});

/** The money a rider collected: "Delivered" and the leader's "Fix amount". */
export const amountSchema = yup.object({ collectedAmount: wholeEGP("The amount", 200_000) });

export const notDeliveredSchema = yup.object({
  reason: yup
    .string()
    .trim()
    .min(3, "Write at least 3 characters.")
    .max(200, "Use at most 200 characters.")
    .required("Write why it was not delivered."),
});

export const assignSchema = yup.object({
  orderIds: yup
    .array(yup.number().required())
    .min(1, "Tick at least one order.")
    .max(50, "Assign at most 50 orders at once.")
    .required(),
  riderId: yup.string().required("Choose a rider."),
});

const DAY_MS = 86_400_000;

/** The server allows from ≤ to and at most 366 days counting both ends. */
export const salesRangeSchema = yup.object({
  from: yup.string().required("Pick the first day."),
  to: yup
    .string()
    .required("Pick the last day.")
    .test(
      "forwards",
      "The last day must be on or after the first.",
      (to, context) => !to || !context.parent.from || to >= context.parent.from,
    )
    .test(
      "length",
      "Pick at most 366 days.",
      (to, context) =>
        !to ||
        !context.parent.from ||
        (Date.parse(to) - Date.parse(context.parent.from)) / DAY_MS <= 365,
    ),
});
