# QuietTicker — Two-Server XOR PIR

QuietTicker is an educational stock lookup prototype demonstrating simple information-theoretic two-server private information retrieval (PIR). The client selects a row locally, creates two query shares, sends one share to each mirror endpoint, and XORs the replies to recover the selected record.

> **Demo only:** prices are fixed sample values, not live quotes. The two API routes run in one Node process and share one in-memory database. This demonstrates the protocol, but it does not establish operational independence or protect metadata such as IP address and request timing.

## Run locally

Requires Node.js 18 or newer. No package installation is needed.

```sh
npm start
```

Open `http://localhost:3000`. Use the guided walkthrough, retrieve a sample symbol, and then choose **Simulate collusion** to reveal how comparing the shares identifies the target row.

## Protocol

The ordered database is `D = (D₁, …, Dₙ)`, where each row is encoded as a fixed-width byte string. To retrieve row `i`, the browser chooses a uniformly random bit vector `r ∈ {0,1}ⁿ`, then computes `q₁ = r` and `q₂ = r ⊕ eᵢ`, where `eᵢ` is one at the target position and zero elsewhere. Server `j` returns `aⱼ = ⊕ₖ:qⱼ[k]=1 Dₖ`. The client computes `Dᵢ = a₁ ⊕ a₂` because `q₁ ⊕ q₂ = eᵢ`.

For either server, its query is uniformly distributed for every target index, so that server’s query alone reveals no information about the selected row. If both servers collude, `q₁ ⊕ q₂ = eᵢ` reveals the target exactly. Both servers must hold the same ordered database snapshot.

## Architecture

```mermaid
flowchart LR
  U[User selects a stock] --> C[Browser client]
  C -->|Random share q1| A[Mirror A]
  C -->|Random share q2| B[Mirror B]
  A -->|Answer a1| R[Browser XORs answers]
  B -->|Answer a2| R
  R --> O[Selected record]
```

The browser creates `q1 = r` and `q2 = r XOR e_i`, where `e_i` identifies the selected row. Each mirror returns the XOR of its selected database rows; the browser XORs those answers to recover the record.

In this classroom build, A and B are routes in the same process. For a deployment that demonstrates independent trust domains, move the endpoints to separately administered services, provision identical versioned snapshots to both, and configure the browser to call both origins. Do not call that production-grade privacy while the operator can observe both shares.

## Security and limitations

- **Protected claim:** an individual server’s query vector is statistically independent of the chosen row, provided each request’s share is not linked with the other server’s share.
- **Threat assumption:** servers are honest-but-curious, return the specified XOR answer, and do not collude. The protocol as implemented does not verify a malicious server’s response.
- **Out of scope:** user identity and IP privacy, traffic analysis, availability, malicious database changes, live market data, query linking across deployments, and protection if both shares are combined.
- **Randomness:** the client uses `crypto.getRandomValues`; it does not use `Math.random` for query shares.
- **Keys:** this protocol uses no application-level encryption keys. HTTPS certificates and platform-managed TLS keys are a deployment concern. There is no custom key lifecycle to claim.
- **Storage:** the demo database is an in-memory static snapshot. No account, session, or query persistence is used. Infrastructure access logs may still contain metadata; configure the hosting platform accordingly.
- **Representation:** rows are serialized and padded to a fixed 256-byte width before XOR. Current records fit. Updating the schema requires checking the width on both mirrors.
- **Trade-off:** each query sends `n` bits to each server and returns two 256-byte answers. The protocol is simple, but communication and work grow with the number of rows; it is unsuitable for large production databases without a more advanced scheme.

## Security demonstrations

The UI includes a collusion demonstration that computes `q₁ ⊕ q₂` after a lookup. That vector is one-hot and directly identifies the requested row. A complete evaluation should additionally verify correctness for every sample row, confirm query-length validation, and check the privacy invariant by enumerating target indices and query distributions. Those checks are included in `docs/evaluation-plan.md` as repeatable manual steps; do not describe them as completed until performed.

## API

- `GET /api/info` returns the row count, width, and public symbol list.
- `POST /api/server1` and `POST /api/server2` accept `{"query":[0,1,...]}` and return `{"server":1,"answer":"<base64>"}`. The query must contain exactly eight bits, each either 0 or 1.

These routes are educational protocol endpoints, not authenticated production APIs. Deploy behind HTTPS and avoid request-body logging if demonstrating the privacy assumption.

## Separate mirror deployments

The repo also includes `mirror.js`, a standalone mirror service suitable for two separate hosting services. Deploy this same file twice, ideally under separate accounts/operators, with `MIRROR_ID=1` on the first instance and `MIRROR_ID=2` on the second. Set the mirror start command to `node mirror.js`, the host-provided `PORT`, and `ALLOWED_ORIGIN` to the exact web app origin. Both mirrors must run the same source revision and ordered data snapshot.

On the web app service, set `MIRROR_1_URL` and `MIRROR_2_URL` to the two public HTTPS mirror origins. The browser then sends one share to each `/api/query`. Leave both variables unset for the all-in-one local demonstration. Avoid assigning both mirror deployments to the same logging or administration boundary if defending a non-collusion guarantee.

## Deploying on Vercel

The Vercel deployment uses the files in `api/` as serverless functions and `public/` as the static website. `vercel.json` pins the Framework Preset to **Other** so Vercel does not mistake the browser's `public/app.js` for a Node server. The API handlers still run on Vercel's Node.js runtime. The original `server.js` remains the simple local development server (`npm start`).

1. Import this GitHub repository into Vercel as a new project. Keep the project root at the repository root. `vercel.json` selects the **Other** framework preset and sets `public` as the output directory.
2. Deploy one web project. Its API includes `/api/info`, `/api/server1`, and `/api/server2`, so it works as an initial smoke demo.
3. For separate mirror endpoints, create two more Vercel projects from this same repository. In the first, set `MIRROR_ID=1`; in the second, set `MIRROR_ID=2`. Both expose `/api/query`. Set `ALLOWED_ORIGIN` on each mirror project to the exact HTTPS origin of the web project.
4. In the web project, set `MIRROR_1_URL` and `MIRROR_2_URL` to the two mirror project origins, without a trailing slash. Redeploy the web project after changing environment variables.

Separate Vercel projects give the demo separate endpoints, but projects controlled from the same Vercel account are still under one operator's control. Do not claim they prove independent administration or a real-world non-collusion guarantee.

## Files

- `server.js` — web app server, local demo mirror routes, and sample database.
- `mirror.js` — independently deployable mirror API used for separated trust domains.
- `public/` — responsive interface, browser protocol, walkthrough, and collusion demonstration.
- `docs/technical-report.md` — report source.
- `docs/evaluation-plan.md` — security and demo checklist.
- `slides/presentation-outline.md` — speaking-focused slide outline.

## Deployment and course hand-in

The app listens on `process.env.PORT` and binds to `0.0.0.0`, which is suitable for common Node hosting platforms. Connect this folder to a GitHub repository and configure the host’s start command as `npm start`. Before submission, add the final repository and hosted application links to the Topic Selection Sheet. The repo URL, hosted URL, team members, course, instructor, and actual test results have not been supplied, so they are intentionally not fabricated here.

## References

- B. Chor, O. Goldreich, E. Kushilevitz, and M. Sudan, “Private Information Retrieval,” *FOCS 1995*. [Paper PDF](https://web.cs.ucla.edu/~miodrag/cs259-security/chor95private.pdf).
- Original concept overview by Oded Goldreich: [Private Information Retrieval](https://www.wisdom.weizmann.ac.il/~oded/annot/node76.html).
