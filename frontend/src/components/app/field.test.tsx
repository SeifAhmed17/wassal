import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useFormik } from "formik";
import { describe, expect, it } from "vitest";
import { Field } from "./field";
import { Input } from "@/components/ui/input";

function TestForm() {
  const form = useFormik({
    initialValues: { name: "" },
    validate: ({ name }) => (name.length < 3 ? { name: "Enter at least 3 characters." } : {}),
    onSubmit: () => undefined,
  });

  return (
    <form onSubmit={form.handleSubmit}>
      <Field form={form} name="name" label="Name">
        <Input id="name" {...form.getFieldProps("name")} />
      </Field>
    </form>
  );
}

describe("form field validation", () => {
  it("waits for the first blur, then shows and clears errors on change", async () => {
    render(<TestForm />);
    const input = screen.getByLabelText("Name");

    fireEvent.change(input, { target: { value: "A" } });
    expect(screen.queryByText("Enter at least 3 characters.")).not.toBeInTheDocument();

    fireEvent.blur(input);
    expect(await screen.findByText("Enter at least 3 characters.")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Alice" } });
    await waitFor(() =>
      expect(screen.queryByText("Enter at least 3 characters.")).not.toBeInTheDocument(),
    );

    fireEvent.change(input, { target: { value: "A" } });
    expect(await screen.findByText("Enter at least 3 characters.")).toBeInTheDocument();
  });

  it("shows errors on blur even before a field changes", async () => {
    render(<TestForm />);
    fireEvent.blur(screen.getByLabelText("Name"));

    expect(await screen.findByText("Enter at least 3 characters.")).toBeInTheDocument();
  });
});
