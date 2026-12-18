// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  walletBalance: vi.fn(),
  listener: null as null | (() => void),
}));

vi.mock("../../lib/contract", () => ({
  inowo: { walletBalance: mocks.walletBalance },
  onTransactionConfirmed: (fn: () => void) => {
    mocks.listener = fn;
    return () => (mocks.listener = null);
  },
}));

import { useUsdcBalance } from "./useUsdcBalance";

afterEach(() => mocks.walletBalance.mockReset());

describe("useUsdcBalance", () => {
  it("re-reads the balance after a transaction is confirmed", async () => {
    mocks.walletBalance.mockResolvedValueOnce(BigInt(5)).mockResolvedValueOnce(BigInt(3));
    const { result } = renderHook(() => useUsdcBalance("GABC"));
    await act(async () => {});
    expect(result.current).toBe(BigInt(5));

    await act(async () => mocks.listener?.());

    expect(mocks.walletBalance).toHaveBeenCalledTimes(2);
    expect(result.current).toBe(BigInt(3));
  });

  it("is null with no wallet and reads nothing", () => {
    const { result } = renderHook(() => useUsdcBalance(null));
    expect(result.current).toBeNull();
    expect(mocks.walletBalance).not.toHaveBeenCalled();
  });
});
