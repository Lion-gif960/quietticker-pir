# Evaluation and demonstration record

Evaluation date: 2026-11-29. The listed prices are fixed demonstration data, not live market quotes.

## Results

| Check | Environment and method | Observed result | Status |
| --- | --- | --- | --- |
| Live retrieval for all eight rows | Production app at `https://quietticker-pir.vercel.app`; browser-driven lookups through the configured mirror URLs | 8/8 selected symbols returned the matching company and price from the static database | Passed |
| Single-server query distribution and reconstruction | Local Node.js v26.13.1 exhaustive enumeration using the project database and XOR function | For each of 8 targets, all 256 random masks were enumerated (2,048 target-mask pairs). Each server's histogram contained each 8-bit query exactly once per target; every reconstructed byte record matched the target row | Passed |
| Collusion demonstration | Production UI; selected ORCL | UI showed `q1 XOR q2 = [0,0,0,0,0,0,0,1]`, revealing row 8 (ORCL) | Passed |
| Query validation | Local direct calls to the deployed handler logic with mock request/response objects | Valid 8-bit query: 200; missing vector, wrong length, and non-binary value: 400; GET: 405 | Passed at handler level; not a remote HTTP test |
| Oversized request | Sent a 4.6 MiB JSON POST to Mirror 2 `/api/query` | Vercel rejected the request with HTTP 413 Payload Too Large. This confirms rejection at the tested size, not the exact limit or behavior for smaller large requests | Passed for tested size |
| Hosted route reachability | Browser GET to each mirror's `/api/query` | Both routes returned `{"error":"Method not allowed"}`, as expected for GET navigation; the production lookup then succeeded using both configured URLs | Passed for reachability and integration |
| HTTPS production smoke check | Canonical production origin `https://quietticker-pir.vercel.app` | Page loaded and completed all eight lookups over HTTPS | Passed |
| Runtime log review | Vercel deployment log view, checked 2026-11-29 | Dashboard reported no runtime logs in the last 30 minutes. This does not establish what request metadata the platform retains elsewhere | Partial; request-log and retention settings remain unchecked |
| Request bodies exclude the symbol | Source review of `public/app.js` | Each POST body is built as `{query: q1}` or `{query: q2}`; no symbol field is included. No browser network capture was saved | Source-reviewed; capture not performed |
| Preview-origin behavior | Deployment-specific Vercel URL, then canonical production URL | Deployment-specific alias showed `Failed to fetch`; the canonical origin succeeded. Mirror CORS is configured for the canonical site origin | Confirmed; use the canonical URL for the demo |

## Still to verify before submission

- Confirm the two hosting dashboards and logs are controlled separately. The group reports Mirror 2 is controlled from another person's Vercel account; a successful lookup proves integration, not that operators never share access or information.
- Review Vercel request-log and retention settings for query-body retention. The runtime-log view was empty, but that does not verify other log sources or retention settings.
- Test the collusion button on the phone and from the presentation-room network/device. The supplied mobile screenshots show the responsive layout and META lookup; the collusion button still needs to be clicked on the phone.
- Add the GitHub and canonical hosted-app URLs to the course Topic Selection Sheet. The sheet and team/course/instructor details were not provided here.

## Demonstration sequence

1. Open `https://quietticker-pir.vercel.app` (the canonical production URL, not a deployment-specific preview URL).
2. Choose a stock and click **Retrieve privately**. Explain that the browser sends a bit-vector share to each mirror and combines the replies.
3. Click **Simulate collusion**. Point out that combining the shares reveals the selected row.
4. State that prices are fixed examples and that the non-collusion assumption depends on separate operational control.
