import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useFormik, type FormikProps } from "formik";
import {
  FiCheck as Check,
  FiDollarSign as DollarSign,
  FiPlus as Plus,
  FiSearch as Search,
  FiUser as User,
} from "react-icons/fi";
import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { InlineAlert, SubmitButton } from "@/components/app/common";
import { DialogButtons, Field, PlaceOptions, selectClass } from "@/components/app/field";
import { Modal } from "@/components/app/modal";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, get } from "@/lib/api";
import { fmtEGP } from "@/lib/format";
import { amountSchema, cleanPhone, editOrderSchema, newOrderSchema } from "@/lib/schemas";
import type { CustomerView, OrderView, Place, Quote } from "@/lib/types";

type OrderFieldValues = {
  placeId: string;
  address: string;
  description: string;
  price: string;
  deliveryFee: string;
  prepaid: boolean;
};

type NewOrderValues = OrderFieldValues & { phone: string; customerId: number | null; name: string };

/** Puts the fee for an area in the form, from GET /orders/quote. It stays editable. */
function useFee(setFee: (fee: string) => void, startKm: number | null) {
  const [km, setKm] = useState<number | null>(startKm);
  const latest = useRef(0);
  const load = async (placeId: string) => {
    const mine = ++latest.current;
    setKm(null);
    setFee(""); // no fee can be submitted while the quote loads
    if (placeId === "") return;
    try {
      const quote = await get<Quote>("/orders/quote", { placeId });
      if (mine !== latest.current) return; // a newer area was chosen meanwhile
      setKm(quote.distanceKm);
      setFee(String(quote.deliveryFee));
    } catch (error) {
      if (mine !== latest.current) return;
      setFee(""); // never leave the previous area's fee in place
      toast.error(errorMessage(error));
    }
  };
  return { km, load };
}

/** Area, address, description, price, fee and prepaid: shared by the new and edit forms. */
function OrderFields<T extends OrderFieldValues>({
  form,
  places,
  km,
  onArea,
}: {
  form: FormikProps<T>;
  places: Place[];
  km: number | null;
  onArea: (placeId: string) => void;
}) {
  const total = (Number(form.values.price) || 0) + (Number(form.values.deliveryFee) || 0);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field form={form} name="placeId" label="Area">
          <select
            id="placeId"
            className={selectClass}
            {...form.getFieldProps("placeId")}
            onChange={(e) => {
              form.handleChange(e);
              onArea(e.target.value);
            }}
          >
            <option value="">Choose an area</option>
            <PlaceOptions places={places} />
          </select>
        </Field>
        <Field form={form} name="address" label="Address">
          <Input
            id="address"
            placeholder="Street, building, floor"
            {...form.getFieldProps("address")}
          />
        </Field>
      </div>
      <Field form={form} name="description" label="What to deliver">
        <Input
          id="description"
          placeholder="For example: 2 large pizzas and a cola"
          {...form.getFieldProps("description")}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field form={form} name="price" label="Price (EGP)">
          <Input
            id="price"
            inputMode="numeric"
            placeholder="e.g. 250"
            {...form.getFieldProps("price")}
          />
        </Field>
        <Field
          form={form}
          name="deliveryFee"
          label={km === null ? "Delivery fee (EGP)" : `Delivery fee (EGP) · ${km} km from the shop`}
        >
          <Input
            id="deliveryFee"
            inputMode="numeric"
            placeholder="e.g. 20"
            {...form.getFieldProps("deliveryFee")}
          />
        </Field>
      </div>
      <label className="flex items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          {...form.getFieldProps({ name: "prepaid", type: "checkbox" })}
        />
        Prepaid: the rider collects nothing
      </label>
      <p className="rounded-xl bg-muted px-4 py-3 text-sm">
        Total <span className="font-semibold tnum">{fmtEGP(total)}</span>
        {form.values.prepaid && " · already paid"}
      </p>
    </>
  );
}

/** New order: the mobile first. A known customer fills in; a new one is completed here. */
export function NewOrderDialog({ places, onClose }: { places: Place[]; onClose: () => void }) {
  const [lookup, setLookup] = useState<"idle" | "looking" | "found" | "new">("idle");
  const [orderCount, setOrderCount] = useState(0);
  const create = useMutation({
    mutationFn: (body: object) => api.post<OrderView>("/orders", body),
    onSuccess: () => {
      toast.success("Order added.");
      onClose();
    },
  });
  const form = useFormik<NewOrderValues>({
    initialValues: {
      phone: "",
      customerId: null,
      name: "",
      placeId: "",
      address: "",
      description: "",
      price: "",
      deliveryFee: "",
      prepaid: false,
    },
    validationSchema: newOrderSchema,
    onSubmit: (v) => {
      const placeId = Number(v.placeId);
      const address = v.address.trim();
      const order = {
        description: v.description.trim(),
        price: Number(v.price),
        deliveryFee: Number(v.deliveryFee),
        prepaid: v.prepaid,
      };
      create.mutate(
        v.customerId === null
          ? {
              newCustomer: { name: v.name.trim(), phone: cleanPhone(v.phone), placeId, address },
              ...order,
            }
          : { customerId: v.customerId, placeId, address, ...order },
      );
    },
  });
  const fee = useFee((value) => void form.setFieldValue("deliveryFee", value), null);

  // Customers whose mobile starts with what is typed so far (or whose name contains it).
  const typed = form.values.phone.trim();
  const matches = useQuery({
    queryKey: ["customers", typed],
    queryFn: () => get<CustomerView[]>("/customers", { search: typed }),
    enabled: lookup === "idle" && typed !== "",
    placeholderData: keepPreviousData,
  });

  const choose = async (customer: CustomerView) => {
    setOrderCount(customer.orderCount);
    await form.setValues({
      ...form.values,
      phone: customer.phone,
      customerId: customer.id,
      name: customer.name,
      placeId: String(customer.placeId),
      address: customer.address,
    });
    setLookup("found");
    void fee.load(String(customer.placeId));
  };

  const findCustomer = async () => {
    const phone = cleanPhone(form.values.phone);
    if (!/^\d{7,15}$/.test(phone)) {
      void form.setFieldTouched("phone", true);
      return;
    }
    setLookup("looking");
    try {
      await choose(await get<CustomerView>("/customers/by-phone", { phone }));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await form.setValues({
          ...form.values,
          customerId: null,
          name: "",
          placeId: "",
          address: "",
          deliveryFee: "",
        });
        setLookup("new");
        void fee.load("");
      } else {
        toast.error(errorMessage(error));
        setLookup("idle");
      }
    }
  };

  return (
    <Modal open onOpenChange={onClose} title="New order" className="max-w-2xl">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field form={form} name="phone" label="Customer's mobile">
          <div className="flex gap-2">
            <Input
              id="phone"
              type="tel"
              autoFocus
              placeholder="01001234567"
              {...form.getFieldProps("phone")}
              onChange={(e) => {
                form.handleChange(e);
                setLookup("idle");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void findCustomer();
                }
              }}
            />
            <SubmitButton
              type="button"
              variant="outline"
              loading={lookup === "looking"}
              onClick={() => void findCustomer()}
            >
              <Search aria-hidden /> Find
            </SubmitButton>
          </div>
        </Field>

        {lookup === "idle" &&
          typed !== "" &&
          matches.data &&
          (matches.data.length > 0 ? (
            <ul
              aria-label="Matching customers"
              className="divide-y divide-border overflow-hidden rounded-xl border border-border"
            >
              {matches.data.slice(0, 6).map((customer) => (
                <li key={customer.id}>
                  <button
                    type="button"
                    onClick={() => void choose(customer)}
                    className="flex w-full flex-wrap items-baseline justify-between gap-x-3 px-4 py-2.5 text-left text-sm outline-none hover:bg-primary-tint focus-visible:bg-primary-tint focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
                  >
                    <span className="inline-flex items-center gap-2 font-medium">
                      <User className="size-4 text-muted-foreground" aria-hidden />
                      {customer.name}
                    </span>
                    <span className="text-muted-foreground tnum">
                      {customer.phone} · {customer.placeName}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No customer with this number yet. Type it in full and press Find to add one.
            </p>
          ))}

        {lookup === "found" && (
          <InlineAlert
            title={`${form.values.name} · ${orderCount} earlier order${orderCount === 1 ? "" : "s"}`}
          >
            The area and address come from the customer's record. Change them here for this order
            only.
          </InlineAlert>
        )}
        {lookup === "new" && (
          <>
            <InlineAlert tone="warning" title="New customer">
              No customer has this mobile yet. Add a name: the customer is saved together with the
              order.
            </InlineAlert>
            <Field form={form} name="name" label="Customer's name">
              <Input id="name" placeholder="Customer name" {...form.getFieldProps("name")} />
            </Field>
          </>
        )}
        {(lookup === "found" || lookup === "new") && (
          <>
            <OrderFields
              form={form}
              places={places}
              km={fee.km}
              onArea={(id) => void fee.load(id)}
            />
            <DialogButtons
              onClose={onClose}
              loading={create.isPending}
              label="Add order"
              icon={<Plus aria-hidden />}
            />
          </>
        )}
      </form>
    </Modal>
  );
}

export function EditOrderDialog({
  order,
  places,
  onClose,
}: {
  order: OrderView;
  places: Place[];
  onClose: () => void;
}) {
  const save = useMutation({
    mutationFn: (body: object) => api.put<OrderView>(`/orders/${order.id}`, body),
    onSuccess: () => {
      toast.success("Order saved.");
      onClose();
    },
  });
  const form = useFormik<OrderFieldValues>({
    initialValues: {
      placeId: String(order.placeId),
      address: order.address,
      description: order.description,
      price: String(order.price),
      deliveryFee: String(order.deliveryFee),
      prepaid: order.prepaid,
    },
    validationSchema: editOrderSchema,
    onSubmit: (v) =>
      save.mutate({
        placeId: Number(v.placeId),
        address: v.address.trim(),
        description: v.description.trim(),
        price: Number(v.price),
        deliveryFee: Number(v.deliveryFee),
        prepaid: v.prepaid,
      }),
  });
  const fee = useFee((value) => void form.setFieldValue("deliveryFee", value), order.distanceKm);
  const leavesTrip = order.rider !== null && form.values.placeId !== String(order.placeId);

  return (
    <Modal
      open
      onOpenChange={onClose}
      title={`Edit the order for ${order.customer.name}`}
      className="max-w-2xl"
    >
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <OrderFields form={form} places={places} km={fee.km} onArea={(id) => void fee.load(id)} />
        {leavesTrip && (
          <InlineAlert
            tone="warning"
            title="A new area takes the order out of the rider's current trip."
          />
        )}
        <DialogButtons
          onClose={onClose}
          loading={save.isPending}
          label="Save order"
          icon={<Check aria-hidden />}
        />
      </form>
    </Modal>
  );
}

/** The leader's fix when a rider typed the wrong amount. */
export function FixAmountDialog({ order, onClose }: { order: OrderView; onClose: () => void }) {
  const fix = useMutation({
    mutationFn: (collectedAmount: number) =>
      api.put<OrderView>(`/orders/${order.id}/amount`, { collectedAmount }),
    onSuccess: () => {
      toast.success("Amount fixed.");
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { collectedAmount: String(order.collectedAmount ?? 0) },
    validationSchema: amountSchema,
    onSubmit: ({ collectedAmount }) => fix.mutate(Number(collectedAmount)),
  });

  return (
    <Modal open onOpenChange={onClose} title={`Fix the amount for ${order.customer.name}`}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          {order.rider?.name ?? "The rider"} recorded {fmtEGP(order.collectedAmount ?? 0)}. The
          order's total is {fmtEGP(order.total)}
          {order.prepaid ? " (prepaid)" : ""}.
        </p>
        <Field form={form} name="collectedAmount" label="Money collected (EGP)">
          <Input
            id="collectedAmount"
            inputMode="numeric"
            autoFocus
            placeholder="Amount in EGP"
            {...form.getFieldProps("collectedAmount")}
          />
        </Field>
        <DialogButtons
          onClose={onClose}
          loading={fix.isPending}
          label="Save amount"
          icon={<DollarSign aria-hidden />}
        />
      </form>
    </Modal>
  );
}
