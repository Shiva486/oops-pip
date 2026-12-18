# 1. Product brief

## 1.1 Learner persona

**Primary: Maya, age 7, end of grade 1.**

- Has been taught counting on and "make ten" at school or by her tutor, but is not fluent. She still counts on fingers for 8+6.
- Reads short words slowly. Cannot read a full sentence unaided.
- Plays on a parent's phone (360–430 px wide) or a school Chromebook, in sittings of 5–10 minutes.
- Shuts down when an app marks her wrong.

**Secondary users**

| User | What they need |
|---|---|
| Her Varsity Tutors tutor | To know, before the session, which strategy she is missing and which mistake she accepts. |
| Her parent | One line saying what she practised and whether it is going well. |

## 1.2 The problem

1. Fact practice within 20 is usually a drill that tests the child. Wrong answers feel like failure, so the children who need practice most avoid it.
2. Drills record right or wrong. They do not record **which** mistake a child makes, so the tutor starts each session blind.

**The bet:** if the child checks someone else's work, practice feels safe and each response reveals a specific misconception.

## 1.3 Success metrics

**In the demo** (each is checkable on the call)

| Metric | Target |
|---|---|
| Time from page load to first verdict tap, with no instructions | ≤ 10 seconds |
| Taps from page load to first problem | 1 |
| Length of one round of 10 items | ≤ 4 minutes |
| Playable with `?llm=off` or with no API key | Every screen works |
| LLM text shown without passing validation | 0 |
| Pure-function unit tests | All pass via `npm test` |

**For a real launch** (proposed targets, not measured)

| Metric | Target | Why |
|---|---|---|
| Hidden-check rate: share of Pip's wrong answers the child accepts, per mistake type | Falls between a child's 1st and 3rd round | The direct learning signal. |
| Transfer: score on 6 ordinary "solve it" items after mastery | ≥ 5 of 6 | Proves error-spotting carries over to solving. |
| Round completion rate | ≥ 70% | Engagement without streak pressure. |
| Tutor rating of the brief as useful | ≥ 4 of 5 | Tests the "Live + AI" fit. |

## 1.4 Scope

**In the home build**

| Item | Reason |
|---|---|
| 2 lessons: Make ten and Take away | Grades 1–2 are the focus. Both use the ten-frame. |
| Read aloud | Maya cannot read a full sentence. Without it, Pip's lines do not reach her. |
| L1 counting on, as a stretch task | It is the only lesson that needs the number line, a second visual component. It is fully designed and is built last. |
| Spot the Oops, the fix step, the stepped visual | This is the learning loop. |
| Mastery and adaptivity from an event log | Shows steady progress and derived state. |
| Pip's lines from a static pack, with an LLM fallback on a miss | Shows safe, cheap LLM practice. |
| Grown-up view of stats | Makes the event log visible and sets up the tutor brief. |

**Left for the live session**

| Item | Reason |
|---|---|
| LLM tutor brief | Strongest Nerdy fit. It is a 10–15 minute change because the stats already exist. |
| Groups: teaching Pip grade 3 multiplication | Shows that a lesson is data plus one drawing, and that the mechanic reaches past grade 2. It is the largest live task. |
| "Pip forgets" spaced review | Shows a new rule built only from the event log. |

**Out, with reasons**

| Item | Reason |
|---|---|
| Free-form chat with Pip | Unbounded output to young children is a safety risk. |
| Voice input | Children's voice data raises COPPA obligations. |
| Leaderboards and timers | Comparison and time pressure discourage struggling children. |
| Logins, a database, multiple profiles | Not part of the learning loop. localStorage is enough for one device. |
| Daily streaks | Needs days of use to show, so it cannot be demoed. |
| Dragging dots | High build risk on touch screens. Tapping gives the same learning step. |
| Grades K, 4 and 5 | Each needs new visuals. They are shown as roadmap only. |
| Word problems | Adds reading load for the primary learner. |

## 1.5 Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| The LLM is slow or down during the call | Medium | Static pack first, 3-second timeout, fixed fallback lines, `?llm=off`. |
| Showing wrong answers reinforces them | Low to medium | Every item ends on the correct answer with the visual. Practice only, after instruction. |
| The child guesses | Medium | Credit requires a correct fix. Pip is wrong on 4–6 of 10 items. |
| Speech is missing or poor on the demo device | Medium | Speech is optional. Nothing depends on it. |
| The home build overruns | Medium | The minimum version is L2 only, with no LLM. Every later task is a removable slice. |
| The API key leaks | Low | Server-side only, `.env.local` in `.gitignore`, a test that fails if the key name appears in client code. |
| The key expires on 2026-12-21 **[checked]** | Certain if the call is later | The app works without the key. Only the live model demos are lost. |
