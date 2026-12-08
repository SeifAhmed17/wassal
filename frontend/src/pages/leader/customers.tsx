import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useFormik } from "formik";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, EmptyState, PageHeader, Panel } from "@/components/app/common";
import { DialogButtons, Field, PlaceOptions, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Modal } from "@/components/app/modal";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, get } from "@/lib/api";
import { useMapData } from "@/lib/queries";
import { cleanPhone, customerSchema } from "@/lib/schemas";
import type { CustomerView, Place } from "@/lib/types";

export function CustomersPage() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CustomerView | "new" | null>(null);
  const [deleting, setDeleting] = useState<CustomerView | null>(null);
  const map = useMapData();
  const term = search.trim();
  const customers = useQuery({
    queryKey: ["customers", term],
    queryFn: () => get<CustomerView[]>("/customers", { search: term || undefined }),
    placeholderData: keepPreviousData,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/customers/${id}`),
    onSuccess: () => toast.success("Customer deleted."),
  });

  return (
    <>
      <PageHeader
        title="Customers"
        description="Search by name or mobile. A customer with orders cannot be deleted."
        actions={
          <Button onClick={() => setEditing("new")} disabled={!map.data}>
            <Plus aria-hidden /> Add customer
          </Button>
        }
      />
      <div className="relative mb-4 max-w-md">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          aria-label="Search customers"
          placeholder="Name or mobile"
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Panel>
        <Loading query={customers}>
          {(list) =>
            list.length === 0 ? (
              <EmptyState title={term ? "No customer matches" : "No customers yet"} />
            ) : (
              <>
                <Table
                  head={
                    <>
                      <Th>Name</Th>
                      <Th>Mobile</Th>
                      <Th>Area</Th>
                      <Th>Address</Th>
                      <Th right>Orders</Th>
                      <Th>
                        <span className="sr-only">Actions</span>
                      </Th>
                    </>
                  }
                >
                  {list.map((customer) => (
                    <tr key={customer.id}>
                      <Td className="font-medium">{customer.name}</Td>
                      <Td className="tnum">{customer.phone}</Td>
                      <Td>{customer.placeName}</Td>
                      <Td className="max-w-[18rem]">{customer.address}</Td>
                      <Td right>{customer.orderCount}</Td>
                      <Td>
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => setEditing(customer)}>
                            <Pencil aria-hidden /> Edit
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete ${customer.name}`}
                            title={
                              customer.orderCount > 0
                                ? "Customers with orders cannot be deleted."
                                : "Delete"
                            }
                            disabled={customer.orderCount > 0}
                            onClick={() => setDeleting(customer)}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </Table>
                {list.length === 100 && (
                  <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
                    Showing the first 100. Type more of the name or mobile to narrow it down.
                  </p>
                )}
              </>
            )
          }
        </Loading>
      </Panel>

      {editing && map.data && (
        <CustomerDialog
          customer={editing === "new" ? null : editing}
          places={map.data.places}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={() => setDeleting(null)}
          title={`Delete ${deleting.name}?`}
          description="The customer is removed for good."
          confirmLabel="Delete customer"
          onConfirm={() =>
            remove.mutateAsync(deleting.id).then(
              () => undefined,
              () => undefined,
            )
          }
        />
      )}
    </>
  );
}

function CustomerDialog({
  customer,
  places,
  onClose,
}: {
  customer: CustomerView | null;
  places: Place[];
  onClose: () => void;
}) {
  const save = useMutation({
    mutationFn: (body: { name: string; phone: string; placeId: number; address: string }) =>
      customer ? api.put(`/customers/${customer.id}`, body) : api.post("/customers", body),
    onSuccess: () => {
      toast.success(customer ? "Customer saved." : "Customer added.");
      onClose();
    },
  });
  const form = useFormik({
    initialValues: {
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      placeId: customer ? String(customer.placeId) : "",
      address: customer?.address ?? "",
    },
    validationSchema: customerSchema,
    onSubmit: (v) =>
      save.mutate({
        name: v.name.trim(),
        phone: cleanPhone(v.phone),
        placeId: Number(v.placeId),
        address: v.address.trim(),
      }),
  });

  return (
    <Modal
      open
      onOpenChange={onClose}
      title={customer ? `Edit ${customer.name}` : "Add a customer"}
    >
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field form={form} name="name" label="Name">
          <Input id="name" autoFocus {...form.getFieldProps("name")} />
        </Field>
        <Field form={form} name="phone" label="Mobile">
          <Input id="phone" type="tel" placeholder="01001234567" {...form.getFieldProps("phone")} />
        </Field>
        <Field form={form} name="placeId" label="Area">
          <select id="placeId" className={selectClass} {...form.getFieldProps("placeId")}>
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
        <DialogButtons
          onClose={onClose}
          loading={save.isPending}
          label={customer ? "Save customer" : "Add customer"}
        />
      </form>
    </Modal>
  );
}
