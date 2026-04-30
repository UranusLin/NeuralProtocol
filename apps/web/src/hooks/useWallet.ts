'use client';

import { useState, useEffect, useCallback } from 'react';

export interface WalletState {
  address: string | null;
  shortAddress: string | null;
  connecting: boolean;
  hasMetaMask: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
}

type Ethereum = {
  request: (args: { method: string; params?: unknown[] }) => Promise<string[]>;
  on: (event: string, handler: (accounts: string[]) => void) => void;
  removeListener: (event: string, handler: (accounts: string[]) => void) => void;
};

function getEthereum(): Ethereum | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { ethereum?: Ethereum }).ethereum ?? null;
}

export function useWallet(): WalletState {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [hasMetaMask, setHasMetaMask] = useState(false);

  useEffect(() => {
    const eth = getEthereum();
    setHasMetaMask(!!eth);
    if (!eth) return;

    eth.request({ method: 'eth_accounts' })
      .then((accounts) => {
        if (accounts[0]) setAddress(accounts[0].toLowerCase());
      })
      .catch(() => {});

    const onChange = (accounts: string[]) =>
      setAddress(accounts[0]?.toLowerCase() ?? null);
    eth.on('accountsChanged', onChange);
    return () => eth.removeListener('accountsChanged', onChange);
  }, []);

  const connect = useCallback(async () => {
    const eth = getEthereum();
    if (!eth) {
      alert('Please install MetaMask to connect your wallet.');
      return;
    }
    setConnecting(true);
    try {
      const accounts = await eth.request({ method: 'eth_requestAccounts' });
      setAddress(accounts[0]?.toLowerCase() ?? null);
    } catch {
      // user rejected
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => setAddress(null), []);

  return {
    address,
    shortAddress: address
      ? `${address.slice(0, 6)}…${address.slice(-4)}`
      : null,
    connecting,
    hasMetaMask,
    connect,
    disconnect,
  };
}
