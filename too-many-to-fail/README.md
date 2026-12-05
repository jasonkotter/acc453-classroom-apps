# Too Many to Fail

Apr 8, after 14.4–14.6 (Ch. 14 §§8, 12, 15–16). Runs on the shared toolkit. About 12–15
minutes for the first two rounds; the third is a transfer round of about 5. It would replace the
dot-plot case or part of the Fed debate on Apr 8, not add to them. Built 2026-11-30.

A strategic game. Each bank's payoff depends on what the other banks hold and on what the
regulator team does after seeing it. It is built as its own app, not as a preset of Who Bears
the Loss?: that activity is deliberately non-strategic (nothing a classmate does changes your bank),
and this one turns on the class's aggregate choice and a second step for the regulators.

## Rules

- **Roles.** A regulator team of 3 by default (at most a fifth of the class, at least 1), drawn at
  random each round; everyone else owns a bank. In the "illegal" round everyone is a bank.
- **The bank.** 100 of assets, 90 of insured deposits, 10 of the owner's equity. Pick one asset:
  - **Local loans** pay 127 or 87 on the bank's own coin flip, unrelated to anyone else (107 on
    average).
  - **Mortgage bonds** pay 125 in a good economy and 85 in a bad one, the same for every bank
    that holds them (105 on average).
- A bank **fails** when its assets pay less than its deposits; the owner loses the 10.
- **Crisis rule.** In a bad economy, if more than 60% of banks fail at once there is a crisis,
  costing the public 25 per failed bank, unless the regulators bail the failed banks out, at 10 per
  failed bank (the owners keep their 10). A few failures in a good economy are handled by the
  deposit insurer, with no bailout.
- **Step 1.** Banks pick an asset, predict the share of banks in mortgage bonds (0–100), and,
  where the regulators decide, predict whether they will bail out. Regulators predict the share.
- **Step 2** (not in the "illegal" round). Regulators see the choices and what a bad economy would
  do, and vote: bail out or keep the promise of no bailouts. The majority decides; a tie, or no
  votes, keeps the promise.
- Both economies are shown at the reveal; no coin is flipped. Owners see their **expected
  profit**; local lenders' own draws count as half of them failing in each economy.
- Non-response: a bank that does not choose stays in local loans; a regulator who does not vote
  counts toward keeping the promise.

## Why the class can herd

| | Expected profit, no bailout | Expected profit, bailout in a bad economy |
|---|---|---|
| Local loans | ½ × 37 = 18.5, profit **+8.5** | 18.5 + ¼ × 10 = 21, profit **+11** |
| Mortgage bonds | ½ × 35 = 17.5, profit **+7.5** | 17.5 + ½ × 10 = 22.5, profit **+12.5** |

With no bailouts, local loans are better for every owner, and the class as a whole earns more
(107 against 105). A bad economy topples every mortgage-bond bank and about half the local
lenders, so more than 60% fail once **more than 20%** of banks hold mortgage bonds. Then a
bailout (10 per failed bank) costs the public less than a crisis (25), so a regulator deciding
after the fact rescues, whatever was promised. Owners who expect that do better in mortgage bonds,
because they fail together and are rescued together. There are two outcomes the class can land in:
everyone in local loans and no bailouts, or a herd in mortgage bonds and a bailout. The promise
alone does not pick between them.

## Treatments

| Round | Preset | Regulators | Mortgage-bond equity |
|---|---|---|---|
| 1 | Bailouts are illegal | none; no bailout possible | 10 |
| 2 | Regulators promise no bailouts, then decide afterward | vote after the banks choose | 10 |
| 3 | Same promise, with a capital charge on mortgage bonds (transfer) | vote after the banks choose | 15 (deposits 85), so 85 covers deposits and these banks do not fail; profit +5, below local loans' +8.5 |

## Run

Show round → Open answers → **Close bank choices** (step 2 opens for the regulators) → Close
answers → Reveal. In round 1 there is no step 2. The reveal shows the class's split, what a bad
economy does (failures, crisis or not, the cost of each choice), the regulators' vote, the payoff
table, the banks' bailout predictions, and a round comparison (share in mortgage bonds, failures,
bailout, average expected asset payoff, and the expected public cost per bank).

**Checks (2026-11-30).** The model gives the table above: +8.5 and +7.5 with no bailout, +11 and
+12.5 with one; with the capital charge, mortgage bonds +5. The crisis line is crossed above 20% in
mortgage bonds (`model.mbsNeeded()` = 0.2). With 6 of 17 banks in mortgage bonds, a bad economy
fails 11.5 (68%): bailout 115 against 287.5 for a crisis.

**Demo (2026-11-30).** 20 simulated students in the local demo, three rounds in order. Illegal: 2
of 20 in mortgage bonds, 55% would fail in a bad economy, no crisis. Promise: 6 of 17 (35%), 68%
would fail, the regulators bailed out (cost per bank 3.4 in expectation). Capital charge: 5 of 17,
35% would fail (local lenders only), the regulators kept the promise. Simulated banks herd more
after a bailout; simulated regulators bail out 85% of the time when a crisis is at stake. The
projector's reveal with three rounds compared ends at 710 pixels on a 1280×720 screen; the bank's
screen was checked at 375 pixels. No console errors. Not yet run on Supabase, real phones, or
with students.

**Test (2026-12-01, local demo).** Three rounds with 20 simulated students: 4 of 20 in mortgage bonds with bailouts illegal (exactly 60% would fail, which is not a crisis: the rule is more than 60%); 7 of 17 under the promise (71% fail, regulators bailed out 3–0); 5 of 17 with the capital charge (35% fail, kept the promise 2–1). Every result matched the model's formulas. Edge cases: 3 students gives 1 regulator and 2 banks; a bank that never answers counts as local loans; a regulator who never votes, a 1–1 tie, and ending the round after the bank step all keep the promise; the backend rejects a vote from a bank, a vote in step 1, and an asset that is not on the list. One student played by hand on a 375-pixel phone, once as a bank (choice, bailout prediction, and share prediction; changing the asset kept the other answers; reveal correct) and once as a regulator (share prediction, then the vote screen with both costs, then the reveal). Debrief prompts and the CSV rows (20 per round) work; no console errors. Fixed after the test: the regulator's banner now says a crisis costs 25 *per failed bank*, and the regulator's reveal shows their own vote and the team's split. Not run on Supabase, real phones, or with students.

**Live rehearsal (2026-12-01).** Practice session HXPZ on Supabase (created by the instructor from `sessions.html`), driven by `_shared/rehearse.js` with 12 simulated students, local `game.js` against the live backend; no schema change was needed. Bailouts illegal: 3 of 12 in mortgage bonds (62.5% would fail, a crisis, no bailout possible). Promise: 2 regulators, 4 of 10 banks in mortgage bonds, 70% would fail, bailed out 2–0. Capital charge: 1 of 10, 45% would fail, kept the promise 2–0. Every round revealed; no errors logged. The 12 simulated students stay in HXPZ: use a fresh session for class.

## Debrief

Why hold the asset that pays less? Who paid for the mortgage owners' gain? Why didn't the promise
hold, when the regulators may have meant it? Transfer: Chapter 14's "fire department that
sometimes starts fires"; what could make "no bailouts" credible (a law, a capital charge on the
correlated exposure, a resolution process, bail-in debt)? The exit check asks why the promise
might not hold.

**Class plan:** [INSTRUCTOR_GUIDE.md](INSTRUCTOR_GUIDE.md).

**Fallback.** The payoff table on a slide. Banks vote by show of hands; three volunteers, as the
regulators, decide in front of the room after seeing the count.
