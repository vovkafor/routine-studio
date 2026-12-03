# Routine Studio

**English** · [Українська](README.uk.md) · [Русский](README.ru.md)

**Show a task a few times. Get a proposed workflow and rehearse it on a new request.**

[**Interactive demo →**](https://vovkafor.github.io/routine-studio/showcase/?project=routine-studio&lang=en) · [Video walkthrough](docs/media/walkthrough.webm) · [Run locally](#run-locally)

## Why I built it

I was curious whether showing a routine several times could be easier than writing out every rule in advance. I built a tool that proposes a process from explicit recordings, links every step back to examples, and lets someone rehearse it on a fresh request before using it.

| **11/11** | **0/7** | **0** |
| --- | --- | --- |
| Expected plans found | False positives on negative cases | Changes applied in rehearsal |

[![Five discovered steps with links to the recorded actions that support them](docs/images/discovery.png)](https://vovkafor.github.io/routine-studio/showcase/?project=routine-studio&lang=en)

[Measurement evidence](examples/eval-results.json)

## Results at a glance

![Expected workflows found](docs/portfolio-evidence.en.svg)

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

## Project walkthrough

[Video walkthrough](docs/media/walkthrough.webm) · [Interactive demo](https://vovkafor.github.io/routine-studio/showcase/?project=routine-studio&lang=en)

## Run locally

Node.js 22+. Open http://127.0.0.1:4173. Load the sample recordings, inspect an evidence link, open Dry run, and try Missing requester. Use Record actions to capture a workflow yourself in the synthetic inbox.

```sh
npm start
```

## Reproduce the checks

```sh
npm ci
npm run check
npm test
npm run eval
```

## How to interpret the results

Discovery works on explicitly recorded actions in the included synthetic inbox. The simulator applies no changes. A separate optional experiment uses a local model to classify reviewer notes. The model has no access to the workflow executor.

[Technical guide](docs/architecture.md)
