# Presentation outline

Use these as visual prompts, not a script to read. Replace placeholders and rehearse the live interaction.

1. **QuietTicker: private stock lookup** — One sentence: retrieve one public stock record without revealing its row to either single server. Team/course details.
2. **The ordinary lookup leaks the symbol** — Show a direct `/stocks/AAPL` request and what the server learns. Ask the room what information the server needs to answer.
3. **The two-server assumption** — Show two matching copies of the same ordered database. Label each server curious but non-colluding; state that one operator running both routes is only a demo.
4. **A target becomes two shares** — Explain `q1 = r` and `q2 = r XOR e_i`. Use a concrete three-row example. Avoid a wall of equations.
5. **Replies cancel to the selected row** — Show each mirror XORing rows and the browser XORing answers. Point out the cancellation identity.
6. **Live lookup** — Choose a real input in the deployed interface, retrieve the sample record, and describe what travels over each API. Be clear that sample prices are static.
7. **Collusion attack** — Click the demo and show `q1 XOR q2` revealing a one-hot target. Explain why separate administration matters.
8. **What the prototype protects and misses** — Target-index privacy per server versus metadata, malicious answers, availability, and live data. State the single-process limitation.
9. **Evaluation and trade-offs** — Insert measured correctness/distribution/input-validation outcomes; show communication and full-scan cost grows with row count. Do not present planned checks as results.
10. **Next steps and defense** — Separate server deployments, synchronize versioned data, HTTPS, logging review, add actual public URLs. End with one key assumption and invite questions.

## Speaker practice prompts

- Why does changing `r` to `r XOR e_i` keep the second query random-looking?
- What does a server learn if it sees only its own share?
- What exact vector do colluding servers compute?
- Why does a database mismatch break correctness?
- What information does PIR leave exposed?
- Why is this implementation not yet a genuine two-operator deployment?
