# QuietTicker Technical Report

## Abstract

QuietTicker is a browser-based educational prototype for retrieving a stock record from a replicated public database using a simple two-server XOR private information retrieval (PIR) construction. The client turns its selected row into two random-looking bit-vector queries, sends one to each mirror endpoint, and XORs the returned byte strings to reconstruct the record. For either server alone, the query distribution is independent of the selected row. The production web app is configured with two HTTPS mirror project URLs, and all eight sample rows were retrieved successfully through the live interface on 2026-11-29. The group reports that Mirror 2 is managed from another person's Vercel account; this demonstrates a separate account boundary but does not prove that operators never share information. Prices are fixed examples, not live quotes.

## 1. Problem and objective

A conventional lookup such as `GET /stocks/AAPL` tells the server exactly which symbol the client requested. The objective here is to retrieve a chosen row while preventing either one of two non-colluding servers from learning the row index from its query. This project demonstrates the basic construction, its correctness, and its collusion failure through a responsive web interface.

This is a privacy property about the **database index**. It does not conceal the user’s IP address, eliminate timing or traffic metadata, encrypt the public price itself, or guarantee correct answers from a malicious server.

## 2. Threat model and trust boundaries

### Assets

- The client’s selected stock index.
- The correctness and consistency of the public database snapshot.
- The browser’s random query share before it is sent.

### Adversaries and assumptions

The protocol’s intended model is two honest-but-curious servers. Each follows the response algorithm but may inspect its own query. A single server must not learn the target index. The servers are assumed not to exchange queries and must have identical row order and contents. The client and browser runtime are assumed to execute the JavaScript correctly, including `crypto.getRandomValues`.

The local fallback places both routes in one Node process. The production web app is configured to call two separately deployed HTTPS mirror URLs. The group reports that the second mirror is operated from a different person's Vercel account. All eight live lookups succeeded, which verifies end-to-end integration and that the tested records matched. Account separation is an operational measure, not cryptographic proof of non-collusion; the protocol still assumes the operators do not compare queries. A malicious server can return an incorrect answer; this basic protocol has no proof or verification mechanism to detect arbitrary tampering. Network observers may see metadata, and hosting platforms may retain access logs.

### Security goals and exclusions

**Goal:** For each server individually, its query is uniformly distributed over all `2ⁿ` bit vectors for every chosen target, so it learns no information about which of the `n` rows was requested from that vector alone.

**Excluded:** collusion, malicious-response integrity, availability, client anonymity, traffic-analysis resistance, authentication, live market-data accuracy, and protection against a compromised browser or host.

## 3. Protocol specification

Let `D = (D₁, …, Dₙ)` be the common ordered database. Each record is encoded as a 256-byte vector over `GF(2)`, padding shorter JSON encodings with zero bytes. Let `i` be the desired index and `eᵢ` the one-hot vector at `i`.

1. The client samples `r` uniformly from `{0,1}ⁿ` using the browser Web Crypto API.
2. It sets `q₁ = r` and `q₂ = r ⊕ eᵢ`.
3. Server 1 computes `a₁ = ⊕_{k:q₁[k]=1} Dₖ`; server 2 computes `a₂ = ⊕_{k:q₂[k]=1} Dₖ`.
4. The client computes `a₁ ⊕ a₂ = ⊕_{k:q₁[k]⊕q₂[k]=1}Dₖ = Dᵢ` and decodes the fixed-width record.

For a fixed target `i`, `q₁` is uniform because `r` is uniform. `q₂` is also uniform because XOR with fixed `eᵢ` is a bijection on `{0,1}ⁿ`. Thus either server sees the same query distribution for every target. If the servers collude, they calculate `q₁ ⊕ q₂ = eᵢ`, which reveals the target exactly.

The protocol is information-theoretic with respect to each query vector; it does not depend on encryption keys. This project uses Web Crypto only for secure randomness, not for custom cryptographic primitives. TLS is expected for a public deployment and is provided/configured by the hosting platform.

## 4. Architecture and data flow

The browser owns the selection and generates both shares. It sends only the bit vector to each API route; the symbol string is not included in either query body. Each server route validates the vector and XORs the selected rows. The client decodes the XOR of responses and renders the returned record.

```mermaid
flowchart LR
  U[User selects symbol] --> C[Browser client]
  C -->|q1 = r| S1[Mirror A API]
  C -->|q2 = r XOR e_i| S2[Mirror B API]
  DB1[(Snapshot D)] --> S1
  DB2[(Matching snapshot D)] --> S2
  S1 -->|a1 = XOR selected rows| C
  S2 -->|a2 = XOR selected rows| C
  C -->|a1 XOR a2 = D_i| U
```

In local demo mode, the labels Mirror A and Mirror B represent routes in the same process. The included `mirror.js` and Vercel API routes can run as separate mirror projects. The live web app has both mirror URLs configured and completed all eight sample lookups through the canonical production origin. The group reports that Mirror 2 is managed from another person's Vercel account; separate dashboard access is useful operational separation but cannot prove that operators never collude. Both mirrors must keep identical row order and contents. A deployment-specific Vercel preview origin is not allowed by the current mirror CORS setting; use `https://quietticker-pir.vercel.app` for the demo.

## 5. Implementation choices

- **Runtime:** Node.js built-in HTTP server for local runs; the deployed Vercel API routes use Node.js serverless functions. No third-party runtime dependencies are needed.
- **Client:** semantic HTML, responsive CSS, and browser JavaScript.
- **Randomness:** `crypto.getRandomValues` generates one random byte per database row; the low bit becomes the query bit. The `Math.random` API is not used for protocol randomness.
- **Encoding:** records are JSON UTF-8 bytes padded to 256 bytes. This fixed width allows bytewise XOR and predictable response size.
- **Storage:** eight static records in memory. No account, session, or query history is stored by application code.
- **API:** `GET /api/info`; local demo routes `POST /api/server1` and `POST /api/server2`; separate mirror services expose `POST /api/query` and `GET /health`. Each query must be an array of eight binary values. `MIRROR_1_URL` and `MIRROR_2_URL` configure separate mirrors.
- **User guidance:** a first-use walkthrough describes the three steps. The page labels values as demo snapshots and explains limitations.

No application key is generated because XOR PIR here does not use encryption keys. TLS keys, if deployed, belong to the hosting platform’s HTTPS configuration and lifecycle. There is no project-level key distribution or revocation operation to claim.

## 6. Security evaluation

### Implemented demonstration

After a lookup, the collusion button XORs the two query shares. The resulting one-hot vector and row index are displayed, showing that the non-collusion assumption is essential. The API rejects malformed query arrays, non-binary elements, and incorrect lengths. Application code does not write query vectors to its own storage or logs.

### Evaluation results

The evaluation record is in `docs/evaluation-plan.md`. On 2026-11-29, the live production interface returned matching records for all eight symbols through the configured mirror URLs. The collusion control revealed ORCL as row 8 with a one-hot vector. A local exhaustive enumeration covered 256 random masks for each of eight targets (2,048 target-mask pairs); both server-query histograms contained every 8-bit vector exactly once per target, and every reconstructed byte record matched. Direct handler-level checks returned 400 for a missing vector, incorrect length, and non-binary value, 405 for GET, and 200 for a valid query. These malformed-input checks used mock request/response objects rather than deployed HTTP requests. A 4.6 MiB JSON POST to Mirror 2 returned HTTP 413 from Vercel; this verifies rejection at that size, not the exact limit. Hosting log retention remains unchecked.

### Attack surface and mitigations

| Surface | Risk | Current handling / limitation |
| --- | --- | --- |
| Query share | A query could reveal the target if randomness is biased | Web Crypto random bytes; the n=8 exhaustive distribution check passed |
| Both server shares | Collusion reveals the one-hot target | Demonstrated in the UI; Mirror 2 is reported to use a separate account, but non-collusion is not technically enforced |
| Database synchronization | Different snapshots can produce incorrect results | All eight production results matched the static database; ongoing synchronization still requires matching snapshots |
| Malicious response | A server can corrupt its answer | Not detected by this simple protocol; out of scope, state limitation clearly |
| Request metadata | IP, timing, and service usage may identify a user | HTTPS protects transport; PIR does not provide anonymity; platform logging needs review |
| API input | Malformed input may cause errors or excess work | Exact bit length/value validation; the local server caps bodies at 16 KiB. Vercel rejected the tested 4.6 MiB POST with HTTP 413; exact threshold was not measured |
| Record encoding | Too-long row or mismatched fixed width breaks reconstruction | Startup width guard and constant width; schema changes require coordinated update |

This prototype has no timing-leak experiment. The server work is a full scan over the eight rows with a fixed-width XOR loop, but deployment and network timing may vary. Do not claim timing side-channel resistance from this observation.

## 7. Performance and usability trade-offs

Each request sends `n` bits to each server. Each server scans the database and XORs selected 256-byte records, so server work grows linearly with `n`. The browser downloads two 256-byte replies, then performs one 256-byte XOR. The eight-row demo is small enough to make protocol flow visible; the design is not optimized for a large ticker database. Two endpoints add network round trips and depend on both mirrors being available. The UI makes this cost visible while keeping the action to one click.

## 8. Deployment and operations

The Node server reads the host-provided `PORT` environment variable and binds to `0.0.0.0`. A compatible host can use `npm start`. The live Vercel app is at `https://quietticker-pir.vercel.app`; Mirror 1 is at `https://quietticker-mirror-1.vercel.app` and Mirror 2 is at `https://quietticker-mirror2.vercel.app`. The GitHub repository is `https://github.com/Lion-gif960/quietticker-pir`. The production app completed all eight sample lookups over HTTPS. The canonical app origin must be used because the mirror CORS allowlist rejects the deployment-specific preview origin. Hosting log retention was not reviewed and remains a deployment check. Add the repository and hosted app URLs to the course Topic Selection Sheet.

## 9. Conclusion

QuietTicker demonstrates how two random-looking query shares can retrieve one row while hiding the target from either server considered alone. Correctness follows from the XOR identity; privacy follows from the uniform query distribution; collusion breaks privacy immediately. The production app and both configured mirror endpoints are live, and the tested interface retrieved all eight fixed sample records. Mirror 2 is reported to be managed from a second person's Vercel account, but operator non-collusion is an assumption rather than a property the code can prove. Remaining submission tasks are to review host logging, test the presentation network/device and mobile layout, add the links and team details to the Topic Selection Sheet, and include group/course/instructor details on the presentation cover.

## References

1. B. Chor, O. Goldreich, E. Kushilevitz, and M. Sudan, “Private Information Retrieval,” *Proceedings of the 36th Annual IEEE Symposium on Foundations of Computer Science*, 1995. [Paper](https://web.cs.ucla.edu/~miodrag/cs259-security/chor95private.pdf).
2. O. Goldreich, “Private Information Retrieval,” overview and notes. [Web page](https://www.wisdom.weizmann.ac.il/~oded/annot/node76.html).
