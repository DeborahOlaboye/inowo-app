// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shortAddress } from "../../lib/format";
import ConnectButton from "./ConnectButton";

const ADDRESS = "GC7ULAOVNNIP5VP5LRMXXOOIP34IK2I7JN55Z6KVCQYWQ753ZKJRQDWE";
const wallet = vi.hoisted(() => ({
  address: null as string | null,
  connectedNotice: false,
  dismissConnectedNotice: vi.fn(),
}));
const balance = vi.hoisted(() => ({ stroops: null as bigint | null }));

vi.mock("./useUsdcBalance", () => ({ useUsdcBalance: () => balance.stroops }));

vi.mock("./WalletProvider", () => ({
  useWallet: () => ({
    address: wallet.address,
    connecting: false,
    error: null,
    connectedNotice: wallet.connectedNotice,
    connect: vi.fn(),
    disconnect: vi.fn(),
    dismissConnectedNotice: wallet.dismissConnectedNotice,
  }),
}));

afterEach(() => {
  cleanup();
  wallet.connectedNotice = false;
  wallet.dismissConnectedNotice.mockClear();
});

describe("ConnectButton", () => {
  it("shows Connect wallet when disconnected", () => {
    wallet.address = null;
    render(<ConnectButton />);
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeTruthy();
    expect(screen.queryByText(shortAddress(ADDRESS))).toBeNull();
  });

  it("shows the short address when connected", () => {
    wallet.address = ADDRESS;
    render(<ConnectButton />);
    expect(screen.getByRole("button", { name: shortAddress(ADDRESS) })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Connect wallet" })).toBeNull();
  });

  it("shows the USDC balance next to the address once it is known", () => {
    wallet.address = ADDRESS;
    balance.stroops = null;
    const { rerender } = render(<ConnectButton />);
    expect(screen.queryByLabelText("USDC balance")).toBeNull();

    balance.stroops = BigInt(125_000_000);
    rerender(<ConnectButton />);
    expect(screen.getByLabelText("USDC balance").textContent).toBe("12.5 USDC");
  });

  it("shows a dismissible confirmation after connecting", () => {
    wallet.address = ADDRESS;
    wallet.connectedNotice = true;
    render(<ConnectButton />);

    expect(screen.getByRole("status").textContent).toContain("Wallet connected");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss connection confirmation" }));
    expect(wallet.dismissConnectedNotice).toHaveBeenCalledTimes(1);
  });
});
