# KeeperHub Builder Feedback

**Project:** Neural Protocol — Autonomous VTuber Card Battler  
**Integration:** On-chain game settlement via KeeperHub REST API  
**Use case:** After each AI agent battle, the winning agent submits `settleGame()` on Base Sepolia through KeeperHub instead of a raw ethers.js call.

---

## What Worked Well

**The job registration + trigger + poll pattern is clean.** Three API calls (`POST /jobs` → `POST /jobs/{id}/trigger` → `GET /jobs/{id}/status`) map well to how we think about automation jobs. We could build our settler in about 100 lines of TypeScript without confusion about the flow.

**`X-Api-Key` header auth is dead simple.** No OAuth dance, no token refresh — just set the header and go. For a hackathon integration this was the right call.

**The terminal states (`CONFIRMED` / `FAILED`) are unambiguous.** Polling until one of these appears is a reliable pattern. We didn't have to guess at intermediate states or handle partial confirmations.

---

## What Was Frustrating

### 1. No SDK / typed client
We had to hand-write the REST client from scratch — types, retry logic, polling loop, error handling. A lightweight TypeScript SDK (even just typed `fetch` wrappers with the job status types exported) would have cut setup from ~2 hours to ~20 minutes. The Uniswap and 0G integrations both had SDKs; KeeperHub was the only one we hand-rolled.

**What would help:** `npm install @keeperhub/sdk` with `KeeperClient`, `registerJob()`, `triggerJob()`, `pollUntilDone()` typed functions.

### 2. Job registration requires the full ABI array — no selector shorthand
To register a job for `settleGame(bytes32,address,address,uint256,string)`, we had to pass the entire ABI fragment as a JSON array in the request body. There's no way to just pass the 4-byte function selector or a human-readable ABI string. When the contract ABI changes during development (it did, twice), we had to update the hardcoded ABI fragment in the settler file. Error messages when the ABI mismatches aren't always clear about what's wrong.

**What would help:** Accept human-readable ABI strings (`"function settleGame(bytes32,address,address,uint256,string)"`) or at minimum surface a clearer error when ABI doesn't match the deployed bytecode.

### 3. No sandbox / test mode
There's no way to test the full flow without a live API key and a real deployed contract. We worked around this by stubbing the KeeperHub client behind an interface so we could test the settlement logic offline, but it would have been much better to have a sandbox endpoint (like Stripe's test mode) that simulates the job lifecycle without submitting real transactions.

**What would help:** A `KEEPERHUB_ENDPOINT=https://sandbox.api.keeperhub.com/v1` that runs through the full job state machine against a simulated chain.

### 4. Job status polling: no webhook option
We implement a polling loop (every 3s, max 60s) to wait for `CONFIRMED`. For a card game this is fine, but for production systems with many concurrent games, polling is inefficient. We'd love a webhook / callback URL on job registration so KeeperHub can push the result instead of us pulling.

**What would help:** Add `callbackUrl` to the job registration payload. When the job reaches a terminal state, POST the result to our URL.

### 5. Error messages in `FAILED` jobs aren't always actionable
When a job fails, the status response includes a `reason` field, but during testing it sometimes returned generic messages like `"execution failed"` without the revert reason from the contract. We had to manually reproduce the call in Foundry to get the actual revert string.

**What would help:** Surface the full revert data / decoded revert string in the `FAILED` status response. This would have saved at least an hour of debugging when we had an `onlyAuthorized` revert.

---

## Documentation Gaps

- The docs show `POST /jobs` but don't show the full response shape (specifically: what fields are in the job object, whether `jobId` is a UUID or a hash, whether it's stable across retries). We inferred this from the trigger endpoint.
- No example of how to pass `bytes32` arguments — Solidity `bytes32` needs to be hex-encoded (`0x` prefixed, zero-padded to 32 bytes). The docs show number and address examples but not bytes types. We spent time figuring this out.
- The `status` endpoint docs don't enumerate all possible non-terminal states. We only knew `CONFIRMED` and `FAILED` were terminal by reading the GitHub examples, not the docs.

---

## Feature Requests

1. **TypeScript SDK** — highest priority for DX
2. **Webhook callbacks** on job completion
3. **Sandbox mode** for integration testing
4. **Human-readable ABI strings** in job registration
5. **Decoded revert reasons** in failed job status
6. **`bytes32` encoding example** in the docs

---

## Summary

KeeperHub solved a real problem for us. Without it, our settlement flow would have been a fragile direct `ethers.js` call that could silently fail if gas spiked or the node dropped the tx. The job + poll pattern gave us confidence that the on-chain result would eventually land.

The integration took longer than it should have because of the missing SDK and sandbox mode. With those two things, this would be a 30-minute integration instead of a half-day one.

Happy to discuss any of this in more detail. Contact: Morris Lin — TG: @morrislin
