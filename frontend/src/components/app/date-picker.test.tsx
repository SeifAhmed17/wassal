import { fireEvent, render, screen } from "@testing-library/react";
import { DatePicker } from "./date-picker";

describe("DatePicker", () => {
  it("offers only the days from min to max, and gives back the one picked", () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        id="day"
        value="2026-12-08"
        min="2026-12-05"
        max="2026-12-08"
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /08 Dec 2026/ }));
    expect(screen.getByRole("dialog", { name: "Choose a day" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /04 Dec 2026/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /09 Dec 2026/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous month" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /07 Dec 2026/ }));
    expect(onChange).toHaveBeenCalledWith("2026-12-07");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
