// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { inowo } from "../../lib/contract";
import type { EventTicket } from "../../lib/types";

const apiMocks = vi.hoisted(() => ({
  owner: "GC7ULAOVNNIP5VP5LRMXXOOIP34IK2I7JN55Z6KVCQYWQ753ZKJRQDWE",
  events: vi.fn(),
  ticketsByOwner: vi.fn(),
  tiers: vi.fn(),
}));

vi.mock("../../lib/api", () => ({ api: apiMocks }));
vi.mock("./WalletProvider", () => ({
  useWallet: () => ({ address: apiMocks.owner, sign: vi.fn() }),
}));

import MyTickets, { StatusPill, TransferForm } from "./MyTickets";

afterEach(cleanup);

const OWNER = "GC7ULAOVNNIP5VP5LRMXXOOIP34IK2I7JN55Z6KVCQYWQ753ZKJRQDWE";
const RECIPIENT = "GD3SEIZSVZ5BDIRQEVYBZXT62CTADHCWRWKPIWE5I2U6VH44UDNOVOZM";

function makeTicket(overrides: Partial<EventTicket> = {}): EventTicket {
  return {
    id: 1,
    event_id: 1,
    tier_index: 0,
    owner: OWNER,
    redeemed: false,
    price_paid: "10000000",
    refunded: false,
    ...overrides,
  };
}

describe("StatusPill", () => {
  it("shows Refunded instead of Refund available for a refunded ticket on a cancelled event", () => {
    render(<StatusPill ticket={makeTicket({ refunded: true })} eventStatus="Cancelled" />);
    expect(screen.getByText("Refunded")).toBeTruthy();
    expect(screen.queryByText("Refund available")).toBeNull();
  });
});

describe("TransferForm", () => {
  it("keeps submit disabled for an invalid recipient and enables it for a valid one", () => {
    const onSubmit = vi.fn();
    render(
      <TransferForm busy={false} currentAddress={OWNER} onCancel={vi.fn()} onSubmit={onSubmit} />
    );
    const input = screen.getByPlaceholderText(/Recipient address/i);
    const submit = screen.getByRole("button", { name: "Review transfer" }) as HTMLButtonElement;
    const form = submit.closest("form") as HTMLFormElement;

    expect(submit.disabled).toBe(true);
    fireEvent.change(input, { target: { value: "not-a-stellar-address" } });
    expect(submit.disabled).toBe(true);
    fireEvent.submit(form);
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: RECIPIENT } });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    expect(screen.getByRole("button", { name: "Confirm transfer" })).toBeTruthy();
  });
});

describe("MyTickets scan progress", () => {
  it("updates the checked event count while later events are still scanning", async () => {
    let finishFirstEvent!: (value: EventTicket[]) => void;
    let finishSecondEvent!: (value: EventTicket[]) => void;
    const firstEventTickets = new Promise<EventTicket[]>((resolve) => {
      finishFirstEvent = resolve;
    });
    const secondEventTickets = new Promise<EventTicket[]>((resolve) => {
      finishSecondEvent = resolve;
    });
    apiMocks.events.mockResolvedValue([
      { id: 1, name: "One", status: "Active" },
      { id: 2, name: "Two", status: "Active" },
      { id: 3, name: "Three", status: "Active" },
    ]);
    apiMocks.ticketsByOwner
      .mockReturnValueOnce(firstEventTickets)
      .mockReturnValueOnce(secondEventTickets)
      .mockResolvedValue([]);
    apiMocks.tiers.mockResolvedValue([]);

    render(<MyTickets />);

    expect(await screen.findByText("Checked 0 of 3 events…")).toBeTruthy();
    finishFirstEvent([]);
    expect(await screen.findByText("Checked 1 of 3 events…")).toBeTruthy();
    finishSecondEvent([]);
    await waitFor(() => expect(apiMocks.ticketsByOwner).toHaveBeenCalledTimes(3));
  });
});

describe("MyTickets refund", () => {
  it("marks only the refunded ticket without re-scanning", async () => {
    apiMocks.events.mockResolvedValue([{ id: 1, name: "Gala", status: "Cancelled" }]);
    apiMocks.tiers.mockResolvedValue([{ name: "General" }]);
    apiMocks.ticketsByOwner.mockResolvedValue([makeTicket({ id: 1 }), makeTicket({ id: 2 })]);
    vi.spyOn(inowo, "refundTicket").mockResolvedValue({ hash: "h", value: undefined });

    render(<MyTickets />);
    const claims = await screen.findAllByRole("button", { name: "Claim refund" });
    expect(claims).toHaveLength(2);

    fireEvent.click(claims[0]);

    await waitFor(() => expect(screen.getAllByText("Refunded")).toHaveLength(1));
    expect(screen.getAllByRole("button", { name: "Claim refund" })).toHaveLength(1);
    expect(apiMocks.events).toHaveBeenCalledTimes(1);
    expect(apiMocks.ticketsByOwner).toHaveBeenCalledTimes(1);
  });
});

describe("MyTickets scan errors", () => {
  it("shows a clear, actionable message when the API is unreachable", async () => {
    apiMocks.events.mockRejectedValue(new TypeError("Failed to fetch"));

    render(<MyTickets />);

    expect(
      await screen.findByText(/Couldn't reach the Inowo API to scan for tickets/i)
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
