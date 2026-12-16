{"project":"ByteScroll","title":"What should ByteScroll show you tomorrow?","category":"Learning systems","summary":"How one wrong answer changes the next study session, and why progress gets tricky across two devices.","date":"2026-12-15","source":"adityaamitra/ByteScroll","revision":"64121c035731181eb3d842027947c6aa7edc1a46","files":[["Review scheduling","apps/web/src/lib/progress.ts#L363-L376"],["Session selection","apps/web/src/lib/course-engine.ts#L104-L150"],["Cloud hydration","apps/web/src/components/learning-feed.tsx#L70-L109"],["Supabase storage","apps/web/src/lib/cloud-sync.ts#L26-L49"]]}

Five minutes is enough time to practice a Python concept. It’s also enough time to open a course, find the right chapter, try to remember where you left off and close the app without answering a single question.

That gave me a useful design constraint. **Opening ByteScroll should answer the question “What do I do next?”** I could make the first card easy to find. The more interesting problem was choosing the card that would be waiting when someone came back.

## One answer, three different records

Imagine a learner looking at a Python list. The question asks which item `scores[-1]` returns. The learner picks the first item, reads the explanation, and comes back tomorrow. Should the app count that card as finished?

For tracking what they have already seen, yes. For deciding whether they can reliably use negative indexing, one wrong answer is a good reason to revisit it. In ByteScroll I keep three pieces of information separate.

* **Completion** tracks which steps the learner has visited. The first completion earns the step’s XP. Seeing the same step again doesn’t earn it twice.
* **Attempts** track how many questions the learner has actually answered and how many answers were correct, including repeat attempts.
* **The review queue** records when a particular question should come back.

This matters even for a card with no quiz. Reading a worked example can move the session forward. With no right or wrong answer to record, the review queue stays unchanged. Treating “no answer” as a wrong answer would quietly fill tomorrow’s session with material the learner never got a chance to recall.

## A schedule you can calculate by hand

Each review item has a step ID, a due date, an interval and a repetition count. A first correct answer gets three days. A later correct answer doubles the previous interval, with a floor of three days and a ceiling of thirty. A miss resets the interval to one day and clears the repetition count.

Here’s the scheduling rule in simplified form.

```text
missed                     → 1 day
first correct answer       → 3 days
another correct answer     → clamp(previous × 2, 3, 30)
```

Try the rule below. Each answer advances the example to the next scheduled review. The dates are relative to the first attempt.

<!-- interactive -->

A detail I like about this implementation is that there can be only one scheduled return per step. The update removes the old entry for that step before adding its replacement. If a learner misses the same question twice, the app changes its date instead of leaving two identical reminders in the queue.

The intervals are a product choice. I haven’t measured whether three days is the best interval for every learner. A production experiment I’d like to run would compare recall on the next attempt at different intervals, controlling for the difficulty of the concept.

## What happens when five cards compete for three spots?

Suppose two questions are overdue, three lessons are new and the learner wants a three-card session. The session builder orders the due questions by date, adds unseen material, then considers questions from weaker concepts and previously practiced questions. It removes duplicate IDs, filters out excluded steps and takes the requested number.

In this example the learner gets both reviews and one new lesson. If a review also belongs to a weak concept, it still occupies one spot. If every slot goes to overdue work, the learner gets no new material on that pass.

That last case is a tradeoff. Someone returning after a long break might spend the entire session revisiting old questions. I’d try reserving one slot for a new concept and measuring whether learners come back the next day, alongside how well they recall the reviews they completed.

## The harder case is signing in

ByteScroll lets people start locally. When a learner signs in, the web client looks for their saved progress in Supabase. If a remote document already exists, the app loads it into memory and local storage. Otherwise it uploads the progress on the device. Later changes wait 700 milliseconds before saving, which groups rapid edits together.

That makes a first sign-in straightforward. It also exposes a conflict. Imagine answering two questions as a guest on your phone, then signing in to an account that already has progress from your laptop. The existing cloud document wins. Those two local answers can disappear from the current view.

A tempting fix is to take the union of completed IDs. That works for the question “Have I seen this card?” It cannot tell me whether the last attempt was a miss, whether two devices recorded the same event, or which due date to keep.

## What I would change next

I’d start by saving a unique ID with each answer event. A sync could then ignore a repeated upload of the same event while retaining two genuinely different attempts on the same question. I’d also keep a revision number on the progress document so an older client could detect a conflicting write before replacing it.

The first test I’d write uses two devices and one question. Both devices open the same progress snapshot. One gets the question right, the other misses it. Upload in both orders, then replay one upload. I want both attempts preserved, XP awarded once and the same review date after either sync order. That test would force me to decide how to order events before shipping a more elaborate sync system.

For a learner, all of that engineering comes down to one small moment. They close the app, open it tomorrow, and the question they struggled with is there.
