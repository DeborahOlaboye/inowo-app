// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import OrganizerPage from "./page";

const apiMocks = vi.hoisted(() => ({
  organizerStats: vi.fn(),
  organizerEvents: vi.fn(),
  event: vi.fn(),
}));
const notFoundMock = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  })
);

vi.mock("next/navigation", () => ({ notFound: notFoundMock }));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("../../lib/api", () => ({ api: apiMocks }));
vi.mock("../../components/Nav", () => ({ default: () => null }));
vi.mock("../../components/Breadcrumbs", () => ({ default: () => null }));
vi.mock("../../components/BackButton", () => ({ default: () => null }));
vi.mock("../../components/EventCard", () => ({ default: () => null }));

afterEach(cleanup);

const OWNER = "GC7ULAOVNNIP5VP5LRMXXOOIP34IK2I7JN55Z6KVCQYWQ753ZKJRQDWE";

describe("OrganizerPage", () => {
  it("shows the empty state instead of a 404 for a valid address with no events", async () => {
    apiMocks.organizerStats.mockResolvedValue({
      events_created: 0,
      events_ended: 0,
      events_cancelled: 0,
      total_raised: "0",
      total_released: "0",
      total_refunded: "0",
    });
    apiMocks.organizerEvents.mockResolvedValue({ data: [], total: 0 });

    const ui = await OrganizerPage({ params: Promise.resolve({ address: OWNER }) });
    render(ui);

    expect(screen.getByText("Nothing organized yet")).toBeTruthy();
    expect(notFoundMock).not.toHaveBeenCalled();
  });
});
