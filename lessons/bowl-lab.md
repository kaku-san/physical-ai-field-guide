[Full guide](../README.md) · [Watch the 39-second replay](../media/comparison.mp4)

# Why did Versal take over 100 steps to close its fingers?

**The hand took longer to reach the bowl.** You can see the delay before the fingers move.

## 1. Pause at step 40

The goal is to put the black bowl on the striped plate. Look at the height of each hand. Which one could grab the rim right now?

![At step 40, Inkling’s hand is beside the bowl. Both Versal hands are still high above it.](../media/step40.jpg)

On the left, we replayed Kratik Lodha’s published Inkling commands. In the middle, our fine-tuned Versal-9B chose movements from fresh camera views. On the right, the same Versal model could also receive guidance from GPT-6.3 Astra. Its first review came after step 48.

One step sends one command to the virtual robot. Step 40 is two seconds into the simulation. The simulator pauses while a model thinks, so the step count tells you how the hand moved, independent of how long the computer took.

## 2. Separate reaching, closing and touching

![The latest Versal hand rises before descending in all three trials. Dots show the first close request.](../media/height.png)

| Across three starting scenes | Inkling | Earlier Versal | Latest Versal |
|---|---:|---:|---:|
| First close request in each trial | 40, 38, 36 | 66, 66, 54 | 103, 112, 104 |
| Mean height above the bowl center at step 40 | 2.03 cm | 8.68 cm | 31.93 cm |
| Mean height just before each first close | 4.23 cm | 4.83 cm | 5.06 cm |
| Successful placements | 3/3 | 0/3 | 0/3 |

The hands requested a close at similar heights. Versal took a longer path and moved less than half as far per step as Inkling. In trial 0, Inkling requested a close at step 40. Both fingertip pads touched the bowl at step 51. LIBERO, the program that checks the goal, counted placement at step 76.

## 3. Can we fix it by telling the fingers what to do?

**What if we changed only the grip timing?** We replayed Versal’s recorded arm movements in the MuJoCo physics simulator and kept the fingers closed from the chosen step onward.

| When we started closing | Highest bowl lift in each trial | Placed |
|---|---|---:|
| At Inkling’s first close | 0.54, 0.35, 0.01 cm | 0/3 |
| At Versal’s own first close | 4.86, 1.29, 0.02 cm | 0/3 |

Copying Inkling’s timing made the fingers close in empty space. A live policy could react differently to the changed view.

**We also tested live supervision.** At five pauses Astra reviewed the cameras and chose a short instruction and a grip rule. Versal still chose how the arm moved. The supervised system switched between open and close 6 times across the trials, down from 55. Both versions placed zero bowls.

Watch trial 0 near the 12-second mark. The supervised arm lifted the bowl 11.29 cm, yet the bowl still needed to travel 11.52 cm sideways to reach the plate center. A steadier grip solved only part of the job.

## 4. What would we change next?

Kratik trained on 1,604 demonstrations across 40 tasks. Inkling proposed several eight-step plans and combined their suggestions for each movement. Another version that looked again every four steps also closed around step 40.

We kept Versal’s base model fixed and trained a small add-on using 41 bowl demonstrations. In the second fine-tune we sampled more starting views and gave finger errors triple weight. We also shortened the interval between new plans from eight steps to four. Changing these together makes it hard to isolate the cause of the slowdown.

**Our strongest clue** came from the first 32 steps. Versal requested a smaller movement at 20 of 21 plan changes. Each plan predicted 50 hand targets. We used four and discarded 46. Could we be repeatedly restarting the slow part of a reach?

**The next test is still open.** Keep the trained add-on and starting scenes fixed, leave Astra off and compare four versus eight moves per plan. Save all 50 targets. Check whether the discarded targets would have brought the hand down sooner, then count complete placements.

Three familiar scenes help locate a failure. We would need fresh scenes to see whether a fix generalizes.

[Kratik’s method](https://huggingface.co/kratikl/Inkling-MuJoCo/blob/main/METHODOLOGY.md) · [Published controls](https://huggingface.co/datasets/kratikl/Inkling-MuJoCo/tree/26348aa682bbb4405d0c9ea7b0a214d162774ceb/evaluation/official) · [Our measurements](../data/audit.json) · [Timing investigation](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/APPROACH.md) · [Live comparison](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/LIVE.md)

[Next lesson · How can a robot learn from a missed bowl? →](reinforcement-learning.md)
