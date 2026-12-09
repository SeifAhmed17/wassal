import { useMutation } from "@tanstack/react-query";
import { useFormik } from "formik";
import { FiCheck as Check, FiCornerUpLeft as CornerUpLeft } from "react-icons/fi";
import { toast } from "react-toastify";
import { DialogButtons, Field } from "@/components/app/field";
import { Modal } from "@/components/app/modal";
import { Input, Textarea } from "@/components/ui/input";
import { api } from "@/lib/api";
import { fmtEGP } from "@/lib/format";
import { amountSchema, notDeliveredSchema } from "@/lib/schemas";
import type { OrderView } from "@/lib/types";

export function DeliverDialog({ order, onClose }: { order: OrderView; onClose: () => void }) {
  const deliver = useMutation({
    mutationFn: (collectedAmount: number) =>
      api.post(`/my/orders/${order.id}/deliver`, { collectedAmount }),
    onSuccess: () => {
      toast.success(`Delivered to ${order.customer.name}.`);
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { collectedAmount: String(order.total) },
    validationSchema: amountSchema,
    onSubmit: ({ collectedAmount }) => deliver.mutate(Number(collectedAmount)),
  });

  return (
    <Modal onClose={onClose} title={`Delivered to ${order.customer.name}`}>
      {order.prepaid ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            deliver.mutate(0);
          }}
        >
          <p className="text-xl font-semibold">Prepaid: collect nothing.</p>
          <p className="mt-1 text-sm text-muted-foreground">{order.description}</p>
          <div className="mt-4">
            <DialogButtons
              onClose={onClose}
              loading={deliver.isPending}
              label="Confirm delivered"
              icon={<Check aria-hidden />}
            />
          </div>
        </form>
      ) : (
        <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {order.description} · price {fmtEGP(order.price)} + delivery {fmtEGP(order.deliveryFee)}
          </p>
          <Field form={form} name="collectedAmount" label="Money collected (EGP)">
            <Input
              id="collectedAmount"
              inputMode="numeric"
              autoFocus
              className="h-14 text-2xl font-semibold tnum"
              placeholder="Amount in EGP"
              {...form.getFieldProps("collectedAmount")}
            />
          </Field>
          <DialogButtons
            onClose={onClose}
            loading={deliver.isPending}
            label="Confirm delivered"
            icon={<Check aria-hidden />}
          />
        </form>
      )}
    </Modal>
  );
}

export function NotDeliveredDialog({ order, onClose }: { order: OrderView; onClose: () => void }) {
  const sendBack = useMutation({
    mutationFn: (reason: string) => api.post(`/my/orders/${order.id}/not-delivered`, { reason }),
    onSuccess: () => {
      toast.success("Sent back to your leader.");
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { reason: "" },
    validationSchema: notDeliveredSchema,
    onSubmit: ({ reason }) => sendBack.mutate(reason.trim()),
  });

  return (
    <Modal onClose={onClose} title={`Not delivered to ${order.customer.name}`}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-muted-foreground">
          The order goes back to your leader with your reason.
        </p>
        <Field form={form} name="reason" label="Why?">
          <Textarea
            id="reason"
            rows={3}
            autoFocus
            placeholder="For example: nobody answered the door or the phone."
            {...form.getFieldProps("reason")}
          />
        </Field>
        <DialogButtons
          onClose={onClose}
          loading={sendBack.isPending}
          label="Send back"
          icon={<CornerUpLeft aria-hidden />}
        />
      </form>
    </Modal>
  );
}
