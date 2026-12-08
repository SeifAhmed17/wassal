import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Table, Th } from "./table";

describe("table pagination", () => {
  it("limits the visible rows and lets the user change the page size", () => {
    const rows = Array.from({ length: 12 }, (_, index) => (
      <tr key={index}>
        <td>Order {index + 1}</td>
      </tr>
    ));

    render(<Table head={<Th>Order</Th>}>{rows}</Table>);

    expect(screen.getByText("Order 10")).toBeInTheDocument();
    expect(screen.queryByText("Order 11")).not.toBeInTheDocument();
    expect(screen.getByText("Showing 1–10 of 12")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText("Order 11")).toBeInTheDocument();
    expect(screen.getByText("Showing 11–12 of 12")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Rows per page"), { target: { value: "25" } });
    expect(screen.getByText("Order 1")).toBeInTheDocument();
    expect(screen.getByText("Order 12")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  });
});
