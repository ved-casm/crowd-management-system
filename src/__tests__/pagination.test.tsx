import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pagination } from "@/components/pagination";

describe("Pagination", () => {
  it("renders nothing for a single page", () => {
    const { container } = render(<Pagination page={1} totalPages={1} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("collapses long ranges with ellipses and marks the current page", () => {
    render(<Pagination page={5} totalPages={49} onChange={() => {}} />);
    const labels = screen.getAllByRole("button").map((b) => b.textContent);
    expect(labels).toEqual(["", "1", "4", "5", "6", "49", ""]);
    expect(screen.getAllByText("…")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "5" })).toHaveAttribute("aria-current", "page");
  });

  it("navigates and disables edges", async () => {
    const onChange = jest.fn();
    render(<Pagination page={1} totalPages={3} onChange={onChange} />);
    expect(screen.getByRole("button", { name: /previous page/i })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /next page/i }));
    await userEvent.click(screen.getByRole("button", { name: "3" }));
    expect(onChange.mock.calls).toEqual([[2], [3]]);
  });
});
