'use client';

import { motion } from 'framer-motion';
import { useWallet } from '@/hooks/useWallet';

const C = {
  bg:     '#f0ebe0',
  panel:  '#faf7f0',
  border: '#ddd5c8',
  text:   '#1e1a14',
  muted:  '#9a8f80',
  dim:    '#b5a898',
};

export default function WalletButton() {
  const { address, shortAddress, connecting, connect, disconnect } = useWallet();

  if (address) {
    return (
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-display"
          style={{ backgroundColor: C.panel, border: `1px solid ${C.border}` }}
        >
          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#22c55e' }} />
          <span style={{ color: C.text }}>{shortAddress}</span>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={disconnect}
          className="px-3 py-1.5 rounded text-xs font-display transition-opacity hover:opacity-70"
          style={{ color: C.muted, border: `1px solid ${C.border}` }}
        >
          Disconnect
        </motion.button>
      </div>
    );
  }

  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={connect}
      disabled={connecting}
      className="px-4 py-1.5 rounded text-xs font-display font-bold tracking-widest uppercase"
      style={{
        backgroundColor: connecting ? C.panel : C.text,
        color: connecting ? C.muted : C.bg,
        border: `1px solid ${connecting ? C.border : C.text}`,
      }}
    >
      {connecting ? 'Connecting…' : 'Connect Wallet'}
    </motion.button>
  );
}
