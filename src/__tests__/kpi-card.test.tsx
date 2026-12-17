import { render, screen } from "@testing-library/react";
import { KpiCard } from "@/components/dashboard/kpi-card";

const base = { label: "Today's Footfall", icon: <span />, value: "2,436", compareLabel: "vs yesterday" };

describe("KpiCard", () => {
  it("shows value and positive comparison", () => {
    render(<KpiCard {...base} change={10} />);
    expect(screen.getByText("2,436")).toBeInTheDocument();
    expect(screen.getByText("10.0%")).toBeInTheDocument();
    expect(screen.getByText(/more than yesterday/)).toBeInTheDocument();
  });

  it("shows negative and flat comparisons", () => {
    const { rerender } = render(<KpiCard {...base} change={-4.24} />);
    expect(screen.getByText("4.2%")).toBeInTheDocument();
    expect(screen.getByText(/less than yesterday/)).toBeInTheDocument();
    rerender(<KpiCard {...base} change={0} />);
    expect(screen.getByText(/no change vs yesterday/)).toBeInTheDocument();
  });

  it("handles missing comparison, loading, error and live states", () => {
    const { rerender } = render(<KpiCard {...base} change={null} />);
    expect(screen.getByText(/no comparison data/i)).toBeInTheDocument();
    rerender(<KpiCard {...base} change={null} loading />);
    expect(screen.queryByText("2,436")).not.toBeInTheDocument();
    rerender(<KpiCard {...base} change={null} error />);
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    rerender(<KpiCard {...base} change={1} live />);
    expect(screen.getByText("Live")).toBeInTheDocument();
  });
});
