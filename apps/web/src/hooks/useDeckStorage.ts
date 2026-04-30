'use client';

import { useCallback } from 'react';

export interface SavedDeck {
  id: string;
  name: string;
  leaderId: string;
  leaderName: string;
  factionId: string;
  cardIds: string[];
  tacticalPrompt: string;
  savedAt: number;
}

function storageKey(address: string) {
  return `np:decks:${address.toLowerCase()}`;
}

export function useDeckStorage(walletAddress: string | null) {
  const list = useCallback((): SavedDeck[] => {
    if (!walletAddress || typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem(storageKey(walletAddress)) ?? '[]');
    } catch {
      return [];
    }
  }, [walletAddress]);

  const save = useCallback(
    (deck: Omit<SavedDeck, 'id' | 'savedAt'>) => {
      if (!walletAddress) return;
      const decks = list();
      const existing = decks.findIndex((d) => d.name === deck.name);
      const entry: SavedDeck = {
        ...deck,
        id: crypto.randomUUID(),
        savedAt: Date.now(),
      };
      if (existing >= 0) decks[existing] = entry;
      else decks.push(entry);
      localStorage.setItem(storageKey(walletAddress), JSON.stringify(decks));
    },
    [walletAddress, list],
  );

  const remove = useCallback(
    (id: string) => {
      if (!walletAddress) return;
      const decks = list().filter((d) => d.id !== id);
      localStorage.setItem(storageKey(walletAddress), JSON.stringify(decks));
    },
    [walletAddress, list],
  );

  return { list, save, remove };
}
