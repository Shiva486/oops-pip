# 3. Learning design

**Position:** this is practice for a strategy the child has already been taught. It is not first instruction. Every item ends on the correct answer with its visual.

All numbers in this file were produced by a script, not typed by hand **[checked]**. The build repeats that check as unit tests.

## 3.1 Curriculum

**Designed in full.** The home build makes `L2` and `L3` playable. `L1` needs the number line and is stretch task S1 in `06`. `G3` is not in the home code at all: it is taught to Pip on the call, as live task X2 in `07`. Throughout this file, the rows for `G3`, `addedInstead` and `oneGroupShort` describe that live task.

| Lesson id | Card name | Grade | Standard | Strategy | Visual | Pip's mistakes |
|---|---|---|---|---|---|---|
| `L1` | Count on | 1 | 1.OA.C.5, 1.OA.C.6 | Start at the bigger number, hop on the smaller | Number line 0–10 | `countStart`, `countExtra` |
| `L2` | Make ten | 1–2 | 1.OA.C.6, 2.OA.B.2 | 8+6 = 8+2+4 = 14 | Two ten-frames | `forgotLeftover`, `addedWhole` |
| `L3` | Take away | 2 | 1.OA.C.6, 2.OA.B.2 | 13−4 = 13−3−1 = 9 | Two ten-frames, dots crossed out | `smallerFromBigger`, `stoppedAtTen` |
| `G3` | Groups | 3 | 3.OA.A.1, 3.OA.C.7 | 6×7 is 6 rows of 7 | Dot array | `addedInstead`, `oneGroupShort` |

**Roadmap only (not built)**

| Grade | Strategy | Pip's mistake |
|---|---|---|
| K | Counting objects to 10 | Skips one; counts one twice |
| 1 | Doubles and near doubles | Forgets the +1 (6+7=12) |
| 1 | Turn-around facts | Thinks 3+8 and 8+3 differ |
| 1 | Meaning of "=" (1.OA.D.7) | 5+2 = ?+3 answered as 7 |
| 2 | Adding two-digit numbers (2.NBT.B.5) | Forgets to carry (27+48=615) |
| 4 | Comparing fractions | Bigger denominator means bigger fraction |
| 5 | Decimals | Longer decimal means bigger number (0.25 > 0.3) |

## 3.2 Problem spaces

A problem is `{ lessonId, a, b }`. The operator and the correct answer come from the lesson.

| Lesson | Operator | Rule for (a, b) | Count | Correct answers |
|---|---|---|---|---|
| `L1` | + | bigger of a, b is 3–8; smaller is 2–4; a ≠ b; a+b ≤ 10. Both orders are included (6+3 and 3+6). | 24 | 5–10 |
| `L2` | + | a is 7–9; b is from 11−a up to a | 18 | 11–18 |
| `L3` | − | a is 11–18; b is from a−9 up to 9 | 36 | 2–9 |
| `G3` | × | a is 3–6; b is 3–7 | 19 after the filter below | 12–42 |

**Usable-problem filter (applies to every lesson).** A problem is dropped if any of these is true for the lesson's mistakes plus `stuck`:

1. a wrong answer equals the correct answer;
2. two mistakes give the same wrong answer;
3. a wrong answer is negative.

Counts **[checked]**:

| Scope | Problems |
|---|---|
| Home code: `L1`, `L2`, `L3` | 78. The filter drops none of them. |
| Playable at home: `L2`, `L3` | 54 |
| Added by Groups on the call | 19. The filter drops one, 3×3, where `addedInstead` and `oneGroupShort` both give 6. |

## 3.3 Mistake catalog

**Schema for each entry**

```ts
interface Mistake {
  id: MistakeId;               // stable key, never renamed
  lessonId: LessonId | "any";  // "any" is used only by `stuck`
  label: string;               // shown to grown-ups
  apply: (p: Problem) => number;  // pure: problem → Pip's wrong answer
  explainIntent: string;       // what Pip's "oops" line must convey
  fixStrategy: string;         // what Pip's "aha" line must convey
}
```

Applicability is not a per-entry function. It is the single usable-problem filter in 3.2, so a new mistake cannot ship with a colliding answer.

**Entries** (examples use 6+3, 8+6, 13−4 and 6×7)

| id | Lesson | Label | `apply` | Example | Why a child does this |
|---|---|---|---|---|---|
| `countStart` | L1 | Counts the starting number | `a + b − 1` | 6+3 → 8 | Says "6" as the first hop |
| `countExtra` | L1 | Counts one too many | `a + b + 1` | 6+3 → 10 | Loses track and hops once more |
| `forgotLeftover` | L2 | Forgets the leftover | `10` | 8+6 → 10 | Makes ten and stops |
| `addedWhole` | L2 | Adds the whole second number | `10 + b` | 8+6 → 16 | Makes ten, then adds all 6 instead of the 4 left |
| `smallerFromBigger` | L3 | Takes the small digit from the big one | `20 + b − a` | 13−4 → 11 | Does 4−3 in the ones place and keeps the ten |
| `stoppedAtTen` | L3 | Stops at ten | `10` | 13−4 → 10 | Takes away down to ten and stops |
| `addedInstead` | G3 | Adds instead of multiplying | `a + b` | 6×7 → 13 | Reads × as + |
| `oneGroupShort` | G3 | Counts one group too few | `(a − 1) × b` | 6×7 → 35 | Stops skip-counting one row early |
| `stuck` | any | Sticks the numbers together | digits of a then b | 7+5 → 75 | Not a real child error. Tutorial only. |

**Lines for each entry**

| id | `explainIntent` (oops line) | `fixStrategy` (aha line) |
|---|---|---|
| `countStart` | I counted the number I started on | Start at the bigger number, then hop the smaller number |
| `countExtra` | I hopped one time too many | Same as above |
| `forgotLeftover` | I made ten and forgot the dots left over | Fill the ten, then add what is left |
| `addedWhole` | I made ten, then added the whole number again | Same as above |
| `smallerFromBigger` | I took the small number from the big one in the ones | Take away to get to ten, then take away the rest |
| `stoppedAtTen` | I got to ten and stopped too soon | Same as above |
| `addedInstead` | I added the two numbers instead of making groups | Count the rows. Every row is one group of the same size |
| `oneGroupShort` | I left out one row | Same as above |
| `stuck` | I stuck the numbers together | The lesson's own strategy |

The "aha" line depends only on the problem, so each problem has **3 lines**: two "oops" lines and one "aha" line. The pack covers the playable lessons. At home that is 54 × 3 = **162 lines**. Count on would add 72, and Groups adds 57. `stuck` uses fixed copy and has no pack entry.

## 3.4 How often Pip is right or wrong

A round is **10 items**, planned in full before the first item is shown, from the seed and the event log.

| Case | Wrong items | Right items | Pip is wrong |
|---|---|---|---|
| Normal round, no boosted mistake | 4, 5 or 6 (seeded draw, equal chance) | 6, 5 or 4 | 40–60%, mean 50% |
| Any mistake in the lesson has weight ≥ 2 (see 3.6) | 6 | 4 | 60% |
| Tutorial round (the event log has no verdict yet) | item 1 is `stuck`, plus 4 or 5 more | 5 or 4 | 50–60% |

**Planning steps** (`planRound`, in this order):

1. Pick the number of wrong items from the table above. If it is less than 2 × N, where N is the number of mistakes in the lesson, raise it to 2 × N.
2. Give each of the lesson's mistakes **2** wrong items. Give each remaining wrong item to one mistake by a seeded weighted draw, using the weights in 3.6.
3. Shuffle the 10 slots (9 in a tutorial round, with `stuck` fixed in slot 1). Reshuffle until no more than **3 items in a row** have the same truth (right or wrong). Stop after 100 shuffles and keep the last one.
4. Give each slot a problem drawn from the lesson's usable problems, with no repeats inside the round.

Every lesson has N = 2 mistakes today, so the second sentence of step 1 changes nothing. The rules also hold for N = 3. Such a lesson always has 6 wrong items (7 in a tutorial round, counting `stuck`), which leaves no spare items for the weights to place. A lesson may not have more than 3 mistakes.

Consequences, all enforced by tests:

- Every mistake type appears at least twice in every round, so mastery is always reachable.
- Tapping "Oops!" on everything earns at most 6 credits. Tapping "Yes!" on everything earns at most 6. Both are below the mastery bar of 8.
- Blind coin-flipping gets 8 or more verdicts right 5.47% of the time (56 of 1024), and still has to type the correct fixes.

## 3.5 Credit and mastery

**Credit for one item** is 1 or 0:

| Outcome | Credit |
|---|---|
| Accept: Pip was right, child tapped Yes! | 1 |
| Catch: Pip was wrong, child tapped Oops!, and typed the correct answer on try 1 or 2 | 1 |
| Catch, but both tries were wrong | 0 |
| Miss: Pip was wrong, child tapped Yes! | 0 |
| False alarm: Pip was right, child tapped Oops! | 0 |

Tapping 💡 never changes credit. Time taken never changes credit.

**A lesson is mastered** when one finished round has both:

1. credit of **at least 8** out of 10, and
2. **at least 2 credited catches of each** of the lesson's mistakes.

- The `stuck` item counts toward the 8 but not toward condition 2.
- Mastery is kept once earned. Later rounds do not remove it.
- Only finished rounds count. A round left halfway is ignored for mastery.
- The Home bar shows the best credit of any finished round.

## 3.6 Adaptivity and the hidden check

**The signal.** A **miss** on mistake `m` (Pip made mistake `m` and the child tapped Yes!) suggests the child may share that mistake. It is a hint, not a diagnosis: one miss can be a slip or a guess.

**The weight.** For each mistake `m` in a lesson:

```
window(m) = the 6 most recent items in this lesson where Pip made mistake m
            and the child gave a verdict (all rounds, finished or not)
weight(m) = 1 + min(3, number of misses in window(m))
```

- Weight is 1, 2, 3 or 4. It is recomputed from the event log every time a round is planned. It is never stored.
- Old misses leave the window as new items arrive, so the boost fades without a timer. Six items in a row without a miss return the weight to 1.

**The effect.** With a boosted mistake the round has 6 wrong items: 2 for each mistake and 2 extra. Each extra goes to mistake `m` with probability `weight(m)` divided by the sum of the weights of all the lesson's mistakes.

| Weights (m, other) | Chance each extra goes to m | Expected items showing m, out of 10 |
|---|---|---|
| 1, 1 (no boost; 0–2 extras) | 50% | 2.5 |
| 2, 1 | 67% | 3.33 |
| 3, 1 | 75% | 3.5 |
| 4, 1 | 80% | 3.6 |

The child sees nothing different: no message and no "review" label. They simply meet that mistake more often.

**The flag for grown-ups.** A mistake is marked "May share this mistake" when its window holds **2 or more misses**.

**Not built (roadmap).** A wrong fix that equals another mistake's answer (typing 16 for 8+6 matches `addedWhole`) is also evidence. It can be derived later from the stored tries with no new data.

## 3.7 Visuals

Two components draw every lesson: `NumberLine` (L1) and `DotGrid` (L2 and L3 at home, and G3 once it is added on the call). Each takes the problem and a level of 0, 1 or 2. Both fit a box 344 px wide and 160 px high.

The first number is drawn as **filled dots**, the second as **rings**. The highlight is a yellow `#FDE68A` fill with a dark `#1E293B` outline.

| Lesson | Level 0: the problem | Level 1: the key step | Level 2: the whole strategy |
|---|---|---|---|
| `L1` 6+3 | Line 0–10 with a tick and a number at each step. A marker sits on the bigger number (6). | Hop arcs from the marker, one per unit of the smaller number (3 arcs). | Hops numbered 1, 2, 3. The landing number (9) is highlighted. |
| `L2` 8+6 | Two ten-frames side by side. Frame 1 holds 8 dots. Frame 2 holds 6 rings. | 2 rings are drawn in frame 1's empty cells, highlighted. Frame 2 holds the 4 left. | Label "10" under frame 1 and "4" under frame 2. |
| `L3` 13−4 | Frame 1 holds 10 dots. Frame 2 holds 3 dots. | The 3 dots in frame 2 are crossed out, highlighted. | 1 more dot is crossed out in frame 1. Labels "take 3" and "take 1". The 9 dots left are plain. |
| `G3` 6×7 | An array of 6 rows with 7 dots in each. | Each row is outlined, with row numbers 1–6 on the left. | Running totals on the right of each row (7, 14, 21, 28, 35, 42). The last is highlighted. |

**Sizes**

- Ten-frame: 2 rows × 5 columns, 28 px cells. Two frames with a 24 px gap are 304 px wide.
- Array: at most 6 rows × 7 columns, 24 px cells, so at most 168 px wide and 144 px high.
- Number line: 11 ticks, 30 px apart, so 300 px wide.

**Rules**

- A "crossed out" dot is drawn as a ring with a diagonal line through it, not as a faded dot. Fading alone would rely on color.
- Level 2 always shows the correct result. Pip's wrong answer is never drawn as a picture.
- For `L3`, the first take-away is always `a − 10` and the second is `b − (a − 10)`. The problem space guarantees the second is at least 1.

## 3.8 Evidence and its limits

Checked on 2026-12-17 against each paper's record in ERIC, the US education research index: its abstract and its grade tags. The full papers were not read.

| Claim used | Source | Limit to state out loud |
|---|---|---|
| Children try harder when learning for someone else | Chase, Chin, Oppezzo & Schwartz (2009) | Confirmed: grade 8 in study 1 and grade 5 in study 2. The subject was biology, not math, and no one was in grades 1–2. |
| Finding and fixing errors improves learning | McLaren, Adams & Mayer (2015), which repeats Adams et al. (2014); Booth et al. (2013) | McLaren: middle school students learning decimals, confirmed. The exact grade is not in the record. Booth: Algebra I students, and the record is tagged high school. An earlier version of this table said "grades 6–8" for both, which was wrong for Booth. |
| Mixing in incorrect examples helps only learners with good prior knowledge | Große & Renkl (2007) | Confirmed, in two experiments on probability problems. Learners with poor prior knowledge did better with correct examples only. The record gives no age or grade for the participants, so do not quote one. |
| Ten-frames and number lines build number sense | Common Core progressions for K–5 operations | A standard classroom tool, not a study result. |

What this design does **not** claim: that spotting Pip's mistakes teaches a strategy from nothing, or that one miss proves a misconception. The transfer metric in `01` is how a real launch would test the first claim.


