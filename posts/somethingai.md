{"project":"SomethingAI","title":"When a workflow reads a field that isn’t there","category":"Workflow engineering","summary":"A Gmail-to-Airtable dry run exposed a subtle difference between a missing field, a string and an empty list.","date":"2026-12-15","source":"Aakarsh911/SomethingAI","revision":"f835f0dc5ca97fa2ff930d41d9bf80efc9b17ed6","files":[["Reference resolution","worker/internal/engine/template.go#L63-L207"],["Worker execution","worker/internal/engine/execute.go"],["Claiming and finishing runs","worker/internal/store/store.go#L202-L263"]]}

I was testing a small automation for a cleaning business in <a href="https://somethingai-eight.vercel.app/" target="_blank" rel="noopener">SomethingAI</a>. A customer emails a request for move-out cleaning. The workflow should read the email, pull out the service, location and preferred time, and create a lead in Airtable.

It’s a great demo until the workflow tries to read `location` from a value that has no fields.

The error came from a reference like this one.

```text
{{steps.step-2.output.location}}
```

The extraction prompt is a tempting place to start debugging. Had I asked for the right field name? That question matters, but it skips a more basic one. **What value actually crossed the boundary between the two steps?**

## A key can be spelled correctly and still fail

Imagine that the extraction step produced one of the following values. They all look reasonable in a log viewer.

```json
{"location": "Allston"}
```

```json
"{\"location\": \"Allston\"}"
```

```json
{"lead": {"location": "Allston"}}
```

The first value is an object. Looking up `location` returns a string. The second value is itself a string, even though its contents look like an object. The third value is an object with the field one level deeper.

A person reading the three snippets can recover the same neighborhood from each. A program following one path has three different outcomes. In the second case, the resolver tries to read a property from text. In the third, the first lookup lands on a missing key.

Try swapping the input below. The examples are deliberately small so the point of failure stays visible.

<!-- interactive -->

## How SomethingAI follows a reference

In the Go worker, the resolver starts with the steps that are available on the current branch. It finds the requested step ID, checks for the output segment, and walks the remaining path one piece at a time.

An object accepts a field name. An array expects a numeric index. A missing field or an out-of-range index produces a distinct missing-value marker. If there’s another segment to read after that marker, the resolver reports that the path went past a missing value.

That explains another error I saw during testing.

```text
{{steps.step-1.output.messages.0.id}}
```

Suppose a search returns an empty list of messages. The list exists. The first element doesn’t. Trying to read its ID is the step that finally fails. A differently shaped dry-run response could also produce this symptom. The error on its own cannot tell me which upstream condition occurred.

There’s another distinction that matters for integrations. When a missing value is the final result of an object argument, the resolver can leave that argument out. Inside an array, the same missing value becomes a null entry. In ordinary text it can turn into an empty string. That’s why I want the workflow to check required fields explicitly before writing an Airtable record.

## Why a sibling step can’t supply the value

Consider two branches after a request is classified. One alerts the team about urgent work. The other drafts a routine follow-up. They share the extracted lead. Neither branch should rely on a result computed only in the other branch.

SomethingAI copies the accessible step map when advancing a branch. A later step can refer to its ancestors, but a step on a sibling branch is outside that scope. Even if the sibling happened to finish first, its output is unavailable.

I like this rule because it turns a timing question into a graph question. I can inspect the connections and decide whether a reference is valid without knowing which branch the worker visited first.

## What I would check in the cleaning workflow

1. Capture a representative email result with private content removed. Confirm where the list lives and whether the search returned anything.
2. Route an empty result to a clean stop before referencing the first message.
3. Inspect the value produced by the extraction step. If it is text, parse and validate it at that boundary. If it is an object, check the required field names and types.
4. Send incomplete requests to review. A missing address should never quietly become a blank location in a lead record.
5. Use a stable message ID to recognize a repeated request before creating another row.

These are the checks I’d want for this particular integration. A dry run can verify a path only to the extent that its sample output reflects what the upstream tool actually returns.

## The next failure can happen after a successful write

Our worker uses PostgreSQL to claim queued runs. A worker selects available rows with `FOR UPDATE SKIP LOCKED` and moves them into a running state. A second worker can take other rows without waiting on the same claim.

That handles one kind of duplicate. There’s still a gap between Airtable accepting a row and the worker recording that the step succeeded. If the process stops inside that gap, the database can’t establish whether the remote write happened. The current stale-run logic marks the run failed rather than automatically queuing it again.

Before replaying an uncertain write, I’d look for the message ID in Airtable. A generated workflow should make it easy to answer two questions at every step. What did it receive? What has it already changed?
