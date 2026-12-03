# Routine Studio

**English** · [Українська](README.uk.md) · [Русский](README.ru.md)

**Show a task a few times. Get a proposed workflow and rehearse it on a new request.**

[**Try the interactive demo →**](https://vovkafor.github.io/routine-studio/) · [Run locally](#run-it) · [Evidence and limits](examples/eval-results.json)

[![Five discovered steps with links to the recorded actions that support them](docs/images/discovery.png)](https://vovkafor.github.io/routine-studio/)

## What to look for

Load sample recordings to discover a **five-step workflow**. Open the evidence behind a step, then run the preview with a missing requester. The rehearsal stops and asks for the missing information before any subsequent step can run.

## How it works

Explicit recordings → find repeated sequences → propose a typed workflow → rehearse with new inputs.

```mermaid
flowchart LR
    R["Explicit recordings"] --> M["Sequence mining"]
    M --> P["Typed plan + evidence"]
    P --> S["Read-only simulator"]
    I["New request"] --> S
    S --> O["Expected changes or clarification"]
    P --> A["Audit JSON"]
    O --> A
```

## Where it helps

Turn repetitive back-office work into a candidate automation while keeping the person doing the work in control of the proposed steps.

## What I verified

The synthetic suite found **11/11** expected plans with **0 false positives across 7 negative cases** and made zero writes. Sequence discovery is deterministic. The optional local model handles notes from reviewers separately.

[Dry run screenshot](docs/images/dry-run.png) · [Example audit](examples/audit.json)

## Demo in one minute

1. Select **Load sample recordings**. Four distinct requests support one five-step workflow. The unrelated timeline recording has no qualifying repeat.
2. Open an evidence link to see the original action. The same sequence supports two learned category assignments: Finance → Billing and IT → Access.
3. Open **Dry run** and run the preview. The complete request projects a prepared draft and reports zero applied changes.
4. Switch to **Missing requester** or **Unknown team**. The simulator pauses, asks a specific question, and marks subsequent steps as skipped. Download the audit to inspect the recorded inputs and the decision.
5. Refresh to start fresh. Use **Record actions** to reproduce discovery manually. Record Open request → Copy title → Copy requester → Assign category → Prepare draft on three distinct requests, with Billing on both Finance requests. A third distinct request establishes sequence support while the two Finance examples establish the first rule.

[Dry-run screenshot](docs/images/dry-run.png) · [Phone layout](docs/images/mobile.png)

## Run it

Node.js 22+ is required. The app has zero runtime packages and the browser demo requires no API key or model.

```sh
npm start
# http://127.0.0.1:4173
```

```sh
npm ci
npm run check
npm test
npx playwright install chromium
npm run test:browser
npm run eval
node tools/audit.mjs examples/recordings.json examples/ticket.json
```

Use `CHROME_PATH` to point browser tests at a preinstalled Chrome. Set `SCREEN_DIR` to save screenshots. The Docker image runs as a non-root user and serves the same static demo.

```sh
docker build -t routine-studio .
docker run --rm -p 127.0.0.1:4173:4173 routine-studio
```

## Evidence

The frozen [protocol](examples/eval-protocol.json) and [18 labeled scenarios](examples/eval-cases.json) cover duplicate recordings, irrelevant repeats, unsupported sequences, routing conflicts, and incomplete inputs. The [raw results](examples/eval-results.json) include every case, thresholds, and analysis timing.

| Measure | Result |
| --- | ---: |
| Plan discovery | 11/11 expected plans, zero false positives across 7 negatives |
| Exact whole-trace baseline | 1/11 expected plans, zero false positives |
| Dry-run decision and projected category | 11/11 |
| Correct source pointers | 215/215 |
| Applied changes | 0 |

The baseline groups identical full recordings, including literal category values. It isolates what the bounded-window search and parameter abstraction add over exact matching. These results describe a synthetic coverage suite. They are not estimates for live ticket data.

## Local LLM experiment

The deterministic path decides what can be replayed. A separate experiment asks whether a small local model can identify a reviewer's concern from an unstructured note. The model returns an allowed category and an exact quote. Invalid labels, extra fields, and invented quotes are rejected. The experiment has no access to the plan, application state, tools, or the simulator.

```sh
ollama pull qwen2.5:1.5b
npm run eval:model
ROUTINE_PROMPT=zero-shot npm run eval:model
node tools/advisory.mjs --note "Which department is responsible?"
```

On 14 synthetic notes, the keyword baseline scored 8/14. Qwen 2.5 1.5B scored 4/14 zero-shot and 10/14 with six examples. The validator rejected four zero-shot outputs and three few-shot outputs. Few-shot median and p95 response times were 185 ms and 245 ms after warm-up on the measured Apple Silicon machine. These results keep the model in an optional reviewer-assist role.

See the [zero-shot run](examples/advisory-zero-shot.json), [few-shot run](examples/advisory-few-shot.json), [labels](examples/advisory-cases.json), and [prompt examples](examples/advisory-demonstrations.json). The few-shot experiment reuses the same scoring cases, so this comparison is exploratory. The inference path stays local to Ollama on loopback and is optional.
