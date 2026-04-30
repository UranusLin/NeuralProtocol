#!/usr/bin/env bash
# ── Neural Protocol local dev launcher ────────────────────────────────────────
# Usage: ./dev.sh
# Starts: anvil (local chain) → deploys contracts → server + web (via turbo)
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
CONTRACTS_DIR="$ROOT/apps/contracts"
SERVER_ENV="$ROOT/apps/server/.env"
AGENT_ENV="$ROOT/apps/agent-node/.env"
WEB_ENV="$ROOT/apps/web/.env.local"

ANVIL_PORT=8545
ANVIL_PID_FILE="/tmp/neural-anvil.pid"

# Anvil's default funded account #0
DEPLOYER_KEY="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"

cleanup() {
  echo ""
  echo "Shutting down..."
  if [ -f "$ANVIL_PID_FILE" ]; then
    kill "$(cat "$ANVIL_PID_FILE")" 2>/dev/null || true
    rm -f "$ANVIL_PID_FILE"
  fi
}
trap cleanup EXIT INT TERM

# ── 1. Start anvil ─────────────────────────────────────────────────────────────
echo "▶ Starting local chain (anvil) on port $ANVIL_PORT..."
anvil --port "$ANVIL_PORT" --chain-id 31337 --silent &
echo $! > "$ANVIL_PID_FILE"

# Wait for anvil to be ready
for i in $(seq 1 20); do
  if curl -sf -X POST http://127.0.0.1:$ANVIL_PORT \
    -H "Content-Type: application/json" \
    -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' > /dev/null 2>&1; then
    break
  fi
  sleep 0.3
done
echo "  ✓ Anvil ready"

# ── 2. Deploy contracts ────────────────────────────────────────────────────────
echo "▶ Deploying contracts..."
cd "$CONTRACTS_DIR"

PRIVATE_KEY="$DEPLOYER_KEY" ETHERSCAN_API_KEY="placeholder" \
  forge script script/Deploy.s.sol \
  --rpc-url "http://127.0.0.1:$ANVIL_PORT" \
  --broadcast --silent

# Read contract address from broadcast JSON (written by forge regardless of --silent)
BROADCAST_FILE="$CONTRACTS_DIR/broadcast/Deploy.s.sol/31337/run-latest.json"
CONTRACT_ADDRESS=$(node -e "
  try {
    const d = JSON.parse(require('fs').readFileSync('$BROADCAST_FILE'));
    const tx = d.transactions.find(t => t.contractName === 'NeuralProtocol');
    console.log(tx ? tx.contractAddress : '');
  } catch(e) { console.log(''); }
" 2>/dev/null)

if [ -n "$CONTRACT_ADDRESS" ]; then
  echo "  ✓ NeuralProtocol: $CONTRACT_ADDRESS"

  # Write CONTRACT_ADDRESS into agent .env
  if grep -q "^CONTRACT_ADDRESS=" "$AGENT_ENV" 2>/dev/null; then
    sed -i.bak "s|^CONTRACT_ADDRESS=.*|CONTRACT_ADDRESS=$CONTRACT_ADDRESS|" "$AGENT_ENV" && rm -f "$AGENT_ENV.bak"
  else
    echo "CONTRACT_ADDRESS=$CONTRACT_ADDRESS" >> "$AGENT_ENV"
  fi

  # Write NEXT_PUBLIC_CONTRACT_ADDRESS into web .env.local (for deck registration)
  if grep -q "^NEXT_PUBLIC_CONTRACT_ADDRESS=" "$WEB_ENV" 2>/dev/null; then
    sed -i.bak "s|^NEXT_PUBLIC_CONTRACT_ADDRESS=.*|NEXT_PUBLIC_CONTRACT_ADDRESS=$CONTRACT_ADDRESS|" "$WEB_ENV" && rm -f "$WEB_ENV.bak"
  else
    echo "NEXT_PUBLIC_CONTRACT_ADDRESS=$CONTRACT_ADDRESS" >> "$WEB_ENV"
  fi
else
  echo "  ! Deploy may have failed — CONTRACT_ADDRESS not set"
  echo "    Run manually: cd apps/contracts && forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast"
fi

# ── 3. Start frontend + backend (turbo) ───────────────────────────────────────
echo "▶ Starting server (port 3001) and web (port 3000)..."
echo ""
echo "  Web:    http://localhost:3000"
echo "  API:    http://localhost:3001"
echo "  Chain:  http://127.0.0.1:$ANVIL_PORT  (chainId 31337)"
[ -n "$CONTRACT_ADDRESS" ] && echo "  Contract: $CONTRACT_ADDRESS"
echo ""
echo "  Press Ctrl+C to stop everything"
echo "────────────────────────────────────────────────────────"

cd "$ROOT"
pnpm dev
