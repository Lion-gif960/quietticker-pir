# Evaluation and demonstration checklist

Record the date, Node version, browser, hosting environment, and observed outcome for every check. Do not mark a check as passed until you perform it and save evidence.

## Functional demonstration

1. Start the app and open it in a desktop browser and a narrow mobile viewport.
2. Use the walkthrough, retrieve each of the eight symbols, and compare the displayed symbol, company, and price with the static database in `server.js`.
3. Confirm the symbol name is absent from both POST request bodies; each body should contain only the bit vector.
4. Inspect the response: each API returns a base64-encoded fixed-width byte string.

## Privacy invariant

For a small `n` (for example, the demo’s `n=8`), enumerate every possible random vector `r` and every target `i`. For each server separately, count each query vector. For each target, the histogram should have exactly one occurrence of every vector. This provides empirical confirmation of the construction’s distribution; the algebraic argument in the report is the general proof.

## Attack demonstration

1. Retrieve any symbol.
2. Select **Simulate collusion**.
3. Confirm `q₁ XOR q₂` is one-hot and points to the chosen row.
4. In the oral defense, explain that the individual server sees one share only; the attack assumes both shares are combined.

## Input validation

Submit requests with a missing vector, wrong vector length, a value other than 0/1, and an oversized body. Confirm the service returns an error without crashing. Save observed status codes and response messages.

## Deployment readiness

- Confirm the public app uses HTTPS.
- Confirm the two servers have byte-for-byte matching ordered snapshots (not true of the current single-process educational demo as an independence claim).
- Check hosting request logs and ensure query bodies are not retained in access logs.
- Confirm deployed pages work on a second network/device and during the in-class presentation.
- Record repository URL and hosted URL on the Topic Selection Sheet.

## Results record template

| Check | Environment | Expected | Observed | Evidence |
| --- | --- | --- | --- | --- |
| Correct retrieval for all rows | Fill in | Every result matches the static row | Not run | Add screenshot/notes |
| Uniform query distribution | Fill in | Equal histogram for every target | Not run | Add script output/table |
| Collusion reveals index | Fill in | XOR shares produce one-hot target | Not run | Add screenshot |
| Invalid query rejection | Fill in | Error response; server remains available | Not run | Add response notes |
| Hosted HTTPS smoke check | Fill in | UI and both APIs respond over HTTPS | Not run | Add URL and date |
