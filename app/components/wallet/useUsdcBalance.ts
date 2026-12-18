"use client";

import { useEffect, useState } from "react";
import { inowo, onTransactionConfirmed } from "../../lib/contract";

/**
 * The connected wallet's USDC balance in stroops, or null while it is unknown
 * (no wallet, still loading, or the read failed). Callers treat null as "don't
 * block": the contract still rejects an unaffordable transfer. Re-reads when
 * `refreshKey` changes and after every confirmed transaction.
 */
export function useUsdcBalance(address: string | null, refreshKey?: unknown): bigint | null {
  const [read, setRead] = useState<{ address: string; stroops: bigint } | null>(null);
  const [confirmed, setConfirmed] = useState(0);

  // Any confirmed transaction may have moved this wallet's USDC.
  useEffect(() => onTransactionConfirmed(() => setConfirmed((n) => n + 1)), []);

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    inowo
      .walletBalance(address)
      .then((stroops) => !cancelled && setRead({ address, stroops }))
      .catch(() => !cancelled && setRead(null));
    return () => {
      cancelled = true;
    };
  }, [address, refreshKey, confirmed]);

  return read && read.address === address ? read.stroops : null;
}
