'use client';

import { useState } from 'react';

const API = process.env['NEXT_PUBLIC_SERVER_URL'] ?? 'http://localhost:3001';
const CONTRACT_ADDRESS = process.env['NEXT_PUBLIC_CONTRACT_ADDRESS'] ?? '';

// Minimal ABI for registerDeck
const ABI = [
  'function registerDeck(bytes32 deckHash) external',
  'function getPlayerDeckHashes(address player) external view returns (bytes32[])',
];

export interface DeckPayload {
  name: string;
  leaderId: string;
  cardIds: string[];
  tacticalPrompt: string;
}

export interface RegisterResult {
  deckHash: string;
  txHash: string;
}

// Compute SHA-256 of canonical deck JSON → bytes32 hex string
async function computeDeckHash(payload: DeckPayload): Promise<string> {
  const canonical = JSON.stringify({
    leader: payload.leaderId,
    cards: [...payload.cardIds].sort(),
  });
  const encoded = new TextEncoder().encode(canonical);
  const hashBuf = await crypto.subtle.digest('SHA-256', encoded);
  const hex = Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return '0x' + hex;
}

// Save deck content to server (works with or without on-chain tx)
async function saveDeckToServer(
  deckHash: string,
  walletAddress: string,
  payload: DeckPayload,
  txHash?: string,
): Promise<void> {
  await fetch(`${API}/decks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deck_hash: deckHash,
      wallet_address: walletAddress,
      name: payload.name,
      leader_id: payload.leaderId,
      card_ids: payload.cardIds,
      tactical_prompt: payload.tacticalPrompt,
      tx_hash: txHash,
    }),
  });
}

export function useDeckChain(walletAddress: string | null) {
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function register(payload: DeckPayload): Promise<RegisterResult | null> {
    if (!walletAddress) {
      setError('Wallet not connected');
      return null;
    }
    if (!CONTRACT_ADDRESS) {
      setError('Contract address not configured');
      return null;
    }

    setRegistering(true);
    setError(null);

    try {
      const deckHash = await computeDeckHash(payload);

      // Dynamically import ethers only in browser (avoids SSR issues)
      const { BrowserProvider, Contract } = await import('ethers');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const provider = new BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, ABI, signer);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tx = await (contract as any).registerDeck(deckHash);
      const receipt = await tx.wait();
      const txHash: string = receipt.hash;

      // Persist full deck content on server
      await saveDeckToServer(deckHash, walletAddress, payload, txHash);

      return { deckHash, txHash };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed';
      setError(msg.includes('user rejected') ? 'Transaction rejected' : msg);
      return null;
    } finally {
      setRegistering(false);
    }
  }

  // Save deck content to server only (no on-chain tx) — for offline drafts
  async function saveOffchain(payload: DeckPayload): Promise<string | null> {
    if (!walletAddress) return null;
    try {
      const deckHash = await computeDeckHash(payload);
      await saveDeckToServer(deckHash, walletAddress, payload);
      return deckHash;
    } catch {
      return null;
    }
  }

  return { register, saveOffchain, registering, error };
}
