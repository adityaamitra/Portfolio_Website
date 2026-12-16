{"project":"AlgoSensei","title":"How much help is too much for a coding tutor?","category":"AI evaluation","summary":"Inside AlgoSensei’s hint checks, the fallback path and the limits of a zero-leakage result.","date":"2026-12-15","source":"adityaamitra/AlgoSensei-GenAI","revision":"ed182b530d72cbdfc42db78291c6fb57c50d9cfa","files":[["Hint generation loop","engine/tutor.py#L148-L225"],["Rule and semantic checks","engine/leakage_gate.py#L14-L98"],["Evaluation code","evaluation/evaluator.py"]]}

A student has a list of numbers and a target of nine. They’re stuck. The tutor replies, “Use a hash map.”

It hasn’t given away a single line of Python. It has still made the most interesting decision for the student.

I built AlgoSensei around a different kind of intervention. If the student is looking at a two, I’d rather ask, “What other value would make nine?” Once they say seven, the next question can be about remembering values they have already seen. The student gets to make the leap from arithmetic to a data structure.

## Start with the decision the learner still owns

The useful amount of help depends on where the student stopped. Someone who can’t restate the problem needs a smaller example. Someone who already wrote a pair of nested loops might benefit from a question about repeated comparisons. Someone who has the right idea but a failing test needs a trace.

In AlgoSensei’s hint path, the problem title and algorithmic pattern help retrieve relevant material. The tutor can also include the student’s context and excerpts from previous hints. The hint level increases up to three when the caller hasn’t chosen an explicit level.

That makes it possible to build on the last exchange. It also means the generator has access to information that would spoil the exercise if it repeated it verbatim.

## Read three candidate hints

For this little exercise, assume the learner is trying to discover how to avoid comparing every pair of elements. Which response would you send first?

<!-- interactive -->

The first question I ask during review is simple. After receiving this hint, what work does the student still have to do? A hint can be accurate, concise and perfectly phrased while leaving the learner with nothing but transcription.

## Two checks before a hint reaches the learner

The first check looks for recognizable patterns. It can flag named algorithms, instructions to use particular data structures, code fragments and certain complexity claims. It runs locally and provides a reason for rejecting a candidate.

This is useful when a response says “use a hash map.” It’s much less useful when the response describes the same strategy without using any of the phrases the rules recognize. For that reason, a candidate that clears the initial rules can go through a second check that asks a model to assess its meaning.

Here’s a simplified version of the control flow in the main hint path.

```text
retrieve context once
for up to three candidate hints:
    generate a hint
    reject explicit giveaways
    check the meaning of remaining candidates
    if accepted, return the hint
use a short fallback question
```

One detail worth calling out is the retry budget. The default limit allows three generation attempts in total. If all three candidates fail, the tutor substitutes a prepared question. That cap keeps an unlucky prompt from triggering an open-ended series of expensive requests.

## When the evaluator makes a mistake

I see two opposite failure modes. A rule might object to a data structure the student had already proposed. In that case a useful explanation gets blocked. Or a hint might walk the student through the entire algorithm in everyday language, leaving no obvious keyword for a rule to catch.

The second model helps with that last case, but the implementation has an important limitation. If the semantic check raises an exception, the current path records no detected leak for that check. A candidate that passed the rules can still reach the learner. Some other tutor paths, including the first hint from a screenshot, call the rules alone.

If I were revising the evaluator, I’d give it three outcomes. A candidate can pass, fail or remain unverified. For an unverified result, I’d return a prepared question and record why that happened. That change would make it easier to separate model quality from evaluator availability.

## What a zero means in a test report

AlgoSensei covers more than 175 problems across 14 patterns. A zero-leakage result on a test set is meaningful only when the reader knows which responses were checked, how a leak was defined and whether anyone reviewed the accepted hints independently.

There’s a subtle measurement issue in the code. The session counter increases when the generator exhausts its attempts and uses a fallback. A first draft that fails and a second draft that passes count as one final hint without a fallback. A bad response that slips through both checks also won’t increment that counter.

I’d track at least four numbers separately.

* **Rejected drafts** tell me how often the generator needs correction.
* **Fallbacks** tell me how often the learner receives a generic question.
* **Unverified judgments** reveal evaluator failures.
* **Human-reviewed spoilers** estimate what actually reached students.

## The test I care about most

After a guided problem, I’d give the learner a different task with the same underlying decision. For example, a test runner receives a stream of execution IDs. How could it detect a repeated ID without comparing each new arrival with every previous one?

If the learner can explain what to remember, select a suitable representation and defend the tradeoff, the tutor helped them acquire a skill. That’s the outcome I want to measure next.
