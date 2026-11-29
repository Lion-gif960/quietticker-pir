# QuietTicker - Five-Slide Presentation

Use the slides as prompts rather than reading them aloud. Add team, course, and instructor details to the cover before presenting.

1. **QuietTicker** - Introduce the goal: retrieve a selected stock row without either mirror learning the target by itself.
2. **Two query shares** - Explain `q1 = r` and `q2 = r XOR e_i`. A single share is uniformly random for every target.
3. **Live demonstration** - Open `https://quietticker-pir.vercel.app`, choose a symbol, retrieve the fixed sample record, and explain that the browser combines both mirror replies.
4. **Collusion and limits** - Show the collusion button and the one-hot vector. State that separate account ownership is reported but does not prove non-collusion. PIR does not hide IP/timing metadata or verify dishonest replies.
5. **Implementation and evidence** - Summarize Web Crypto randomness, Node.js API routes, 8/8 live lookups, 2,048 local target-mask cases, malformed-vector checks, and the 4.6 MiB request rejected with HTTP 413. Point to the GitHub repository and invite questions.

## Speaker prompts

- Why is `q2` still random-looking to one mirror?
- What does `q1 XOR q2` reveal if the mirrors collude?
- Why must both mirrors have identical row order and values?
- What does PIR leave visible besides the selected stock?
- Which tests were live and which were local?
