import { useMutation, useQuery } from "@tanstack/react-query";
import { useFormik } from "formik";
import {
  FiCheck as Check,
  FiKey as KeyRound,
  FiPlus as Plus,
  FiSlash as Slash,
} from "react-icons/fi";
import { useState } from "react";
import { toast } from "react-toastify";
import { ConfirmDialog, PageHeader, Panel } from "@/components/app/common";
import { DialogButtons, Field, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Modal } from "@/components/app/modal";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usersQuery } from "@/lib/queries";
import { NEW_PASSWORD_HINT, resetPasswordSchema, userSchema } from "@/lib/schemas";
import type { UserView } from "@/lib/types";
import { cn } from "@/lib/utils";

const PASSWORD_HINT = `${NEW_PASSWORD_HINT} The account's owner chooses a new one at the first login.`;

export function AccountsPage() {
  const { user } = useAuth();
  const users = useQuery(usersQuery);
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<UserView | null>(null);
  const [disabling, setDisabling] = useState<UserView | null>(null);
  const setActive = useMutation({
    mutationFn: ({ account, active }: { account: UserView; active: boolean }) =>
      api.post(`/users/${account.id}/${active ? "enable" : "disable"}`),
    onSuccess: (_data, { account, active }) =>
      toast.success(
        active ? `${account.name} can log in again.` : `${account.name} can no longer log in.`,
      ),
  });

  return (
    <>
      <PageHeader
        title="Accounts"
        description="Create and manage leader and driver accounts, reset passwords, and enable or disable access."
        actions={
          <Button animatedLabel="Add account" onClick={() => setAdding(true)}>
            <Plus aria-hidden />
          </Button>
        }
      />
      <Panel>
        <Loading query={users}>
          {(list) => (
            <Table
              head={
                <>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th>
                    <span className="sr-only">Actions</span>
                  </Th>
                </>
              }
            >
              {list.map((account) => (
                <tr key={account.id}>
                  <Td className="font-medium">
                    {account.name}
                    {account.id === user?.id && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>
                    )}
                  </Td>
                  <Td>{account.email}</Td>
                  <Td>{account.role}</Td>
                  <Td>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        account.active
                          ? "bg-success-tint text-success"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {account.active ? "Active" : "Disabled"}
                    </span>
                  </Td>
                  <Td>
                    {account.id !== user?.id && (
                      <div className="flex flex-wrap justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          animatedLabel="New password"
                          onClick={() => setResetting(account)}
                        >
                          <KeyRound aria-hidden />
                        </Button>
                        {account.active ? (
                          <Button
                            size="sm"
                            variant="outline"
                            animatedLabel="Disable"
                            onClick={() => setDisabling(account)}
                          >
                            <Slash aria-hidden />
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            animatedLabel="Enable"
                            onClick={() => setActive.mutate({ account, active: true })}
                          >
                            <Check aria-hidden />
                          </Button>
                        )}
                      </div>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Loading>
      </Panel>

      {adding && <AddAccountDialog onClose={() => setAdding(false)} />}
      {resetting && <NewPasswordDialog account={resetting} onClose={() => setResetting(null)} />}
      {disabling && (
        <ConfirmDialog
          open
          onOpenChange={() => setDisabling(null)}
          title={`Disable ${disabling.name}?`}
          description="The account is logged out within 15 minutes and cannot log in until you enable it again. Its orders stay with it: move them on the Assign page."
          confirmLabel="Disable account"
          confirmIcon={<Slash aria-hidden />}
          onConfirm={() =>
            setActive.mutateAsync({ account: disabling, active: false }).then(
              () => undefined,
              () => undefined,
            )
          }
        />
      )}
    </>
  );
}

function AddAccountDialog({ onClose }: { onClose: () => void }) {
  const add = useMutation({
    gcTime: 0, // the typed password must not outlive the dialog
    mutationFn: (body: { name: string; email: string; role: string; password: string }) =>
      api.post<UserView>("/users", body),
    onSuccess: (_data, body) => {
      toast.success(`${body.name} added. Hand over the email and the first password.`);
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { name: "", email: "", role: "Rider", password: "" },
    validationSchema: userSchema,
    onSubmit: (v) =>
      add.mutate({
        name: v.name.trim(),
        email: v.email.trim(),
        role: v.role,
        password: v.password,
      }),
  });

  return (
    <Modal open onOpenChange={onClose} title="Add an account">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field form={form} name="name" label="Full name">
          <Input id="name" autoFocus placeholder="Full name" {...form.getFieldProps("name")} />
        </Field>
        <Field form={form} name="email" label="Email (the login name; Wassal never sends mail)">
          <Input
            id="email"
            type="email"
            autoComplete="off"
            placeholder="name@example.com"
            {...form.getFieldProps("email")}
          />
        </Field>
        <Field form={form} name="role" label="Role">
          <select id="role" className={selectClass} {...form.getFieldProps("role")}>
            <option value="Rider">Rider</option>
            <option value="Leader">Leader</option>
          </select>
        </Field>
        <Field form={form} name="password" label="First password">
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Temporary password"
            {...form.getFieldProps("password")}
          />
        </Field>
        <p className="-mt-2 text-xs text-muted-foreground">{PASSWORD_HINT}</p>
        <DialogButtons
          onClose={onClose}
          loading={add.isPending}
          label="Add account"
          icon={<Plus aria-hidden />}
        />
      </form>
    </Modal>
  );
}

function NewPasswordDialog({ account, onClose }: { account: UserView; onClose: () => void }) {
  const reset = useMutation({
    gcTime: 0,
    mutationFn: (password: string) => api.post(`/users/${account.id}/reset-password`, { password }),
    onSuccess: () => {
      toast.success(`New password set for ${account.name}.`);
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { password: "" },
    validationSchema: resetPasswordSchema,
    onSubmit: ({ password }) => reset.mutate(password),
  });

  return (
    <Modal open onOpenChange={onClose} title={`New password for ${account.name}`}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          The account is logged out on every device and must choose its own password at the next
          login.
        </p>
        <Field form={form} name="password" label="New password">
          <PasswordInput
            id="password"
            autoFocus
            autoComplete="new-password"
            placeholder="Enter a new password"
            {...form.getFieldProps("password")}
          />
        </Field>
        <p className="-mt-2 text-xs text-muted-foreground">{PASSWORD_HINT}</p>
        <DialogButtons
          onClose={onClose}
          loading={reset.isPending}
          label="Set password"
          icon={<KeyRound aria-hidden />}
        />
      </form>
    </Modal>
  );
}
