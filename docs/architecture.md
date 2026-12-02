# Architecture

Routine Studio is a programming-by-demonstration prototype for a synthetic request inbox. It asks whether recorded steps justify a reusable workflow and whether a particular input is ready for rehearsal.

## Data flow

1. The recorder accepts only explicit semantic actions and captures the source ticket as a snapshot. There is no global listener, browser extension, screen recorder or background collection. The app keeps recordings in browser memory until refresh. A JSON export is the explicit persistence step.
2. Contract validation bounds trace count, actions per trace, field length and the action vocabulary. IDs are unique per recording. Each subject ID represents one request, regardless of how many recordings contain it.
3. Discovery enumerates contiguous windows of 3–8 tokens. A copy token preserves its field. A category token omits its observed value so that one sequence can support more than one routing rule. A pattern needs three distinct subjects. A shorter sequence is hidden in the overview when a longer sequence contains it and both have the same subject cohort. Raw matches keep trace IDs and zero-based offsets.
4. The compiler supports one typed grammar. It binds copy steps to named input fields and projects a draft object. Category inference reads only matched windows. It learns a team-to-category mapping when at least two distinct request IDs agree and no conflicting category was observed for that team. A subject whose team changes between matched recordings cannot count toward a route. The compiler can use a supported sequence nested in a longer displayed pattern. An unsupported pattern remains visible as evidence.
5. The pure interpreter consumes a validated request and returns a route, step states, clarification questions and a proposed state. It stops at the first missing input or unavailable route. Downstream steps are marked skipped. A blocked run emits no projected state. The interpreter has no adapter for writes.
6. The audit includes the source snapshots, mining policy, discovered patterns, plan evidence, normalized preview input and result. The local CLI can reproduce it from the same fixtures.

## Why the boundaries are separate

- **Discovery** answers how often the shape occurs. **Compilation** decides whether the shape has supported semantics. **Execution** tests whether this particular request fits those semantics. Combining the stages would hide the difference between recurring actions and a usable plan.
- Evidence counts distinct ticket IDs and retains every matching offset. Someone replaying the same ticket can add a pointer but cannot manufacture support.
- Conflict is treated as a signal to investigate. Majority voting would still emit a category when plausible exceptions are visible in the source.
- There is no automatic generalization to missing steps, visual coordinates, or alternate action order. This favors predictable semantics and inspectable failures over coverage.
- The browser and CLI share the same core. The hosted demo needs static assets only. The local HTTP server serves an explicit allowlist and the browser CSP prevents outbound connections from the page.
- The optional local model labels free-text reviewer notes with a narrow class and an exact source quote. Schema and grounding checks can reject a result. They cannot establish semantic correctness, which is measured separately. Model output never reaches discovery, compilation or simulation.

## Cost and failure modes

For T recordings, at most A actions each, and a window cap W, enumeration produces O(T·A·W) occurrences. Materializing and serializing windows takes O(T·A·W²) work before ranking. W is fixed at 8 and inputs are capped at 200 × 40 actions. The included benchmark exercises small synthetic cases. It does not characterize performance at the cap.

The miner will miss workflows with inserted steps inside the supported grammar. Conflicting or sparse categories cause abstention. Synthetic IDs are assumed to identify distinct real requests accurately; the demo does not deduplicate semantic equivalents. The dataset is hand-designed for contract coverage and does not estimate real-world rates. An exported audit contains the full snapshots the reviewer chose to record. The application has no import pipeline for real tickets.
