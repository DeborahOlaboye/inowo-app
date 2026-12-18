"use client";

import { useEffect } from "react";
import { formatUsdc, shortAddress } from "../../lib/format";
import { useUsdcBalance } from "./useUsdcBalance";
import { useWallet } from "./WalletProvider";

export default function ConnectButton() {
  const {
    address,
    connecting,
    error,
    connect,
    disconnect,
    connectedNotice,
    dismissConnectedNotice,
  } = useWallet();
  const balance = useUsdcBalance(address);

  useEffect(() => {
    if (!connectedNotice) return;
    const timeout = setTimeout(dismissConnectedNotice, 5000);
    return () => clearTimeout(timeout);
  }, [connectedNotice, dismissConnectedNotice]);

  if (address) {
    return (
      <>
        <div className="flex items-center gap-3">
          {balance !== null && (
            <span aria-label="USDC balance" className="text-sm font-mono text-slate-300">
              {formatUsdc(balance)}
            </span>
          )}
          <button
            onClick={disconnect}
            title={`${address} — click to disconnect`}
            className="text-sm font-mono border border-white/15 hover:border-white/30 rounded-lg px-3 py-1.5 transition-colors"
          >
            {shortAddress(address)}
          </button>
        </div>
        {connectedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-emerald-400/30 bg-slate-900 px-4 py-2.5 text-sm text-emerald-200 shadow-lg"
          >
            <span>
              Wallet connected: <span className="font-mono">{shortAddress(address)}</span>
            </span>
            <button
              type="button"
              onClick={dismissConnectedNotice}
              aria-label="Dismiss connection confirmation"
              className="text-slate-400 hover:text-white"
            >
              ×
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {error && (
        <span role="alert" className="hidden md:inline text-xs text-red-400 max-w-xs">
          {error}
        </span>
      )}
      <button
        onClick={connect}
        disabled={connecting}
        className="text-sm bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white font-medium rounded-lg px-3 py-1.5 transition-colors"
      >
        {connecting ? "Connecting…" : "Connect wallet"}
      </button>
    </div>
  );
}
