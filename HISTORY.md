# Robot manipulation benchmark · Field guide

A visual introduction to physical AI, from the controller that closes a gripper to the planner that decides when to lift. Follow one robot through matched simulations with GPT‑6.3 Astra, π0.5‑LIBERO, Versal and specialized routines.

[Experiments and data on Hugging Face](https://huggingface.co/kakusanjain/robot-manipulation-bench) · [Download the offline guide](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/index.html) · [Read the PDF](robot-models.pdf)

## Phase 8 · Fine-tuning on successful transfers

Tuned Versal-9B with Astra verified 4 of 6 releases on new starts. Local control alone verified 3. Both landed 4 items cleanly. Only the rose cup passed the stricter check in both setups. All configurations used the same Phase 7 tracking and release rules with fixed grip force.

**Six new scenes.** Each cell gives verified releases out of six. Parentheses show the broader clean landing count. Local control alone scored **3/6 (4 clean)**.

| Motion model | Base | Base + Astra | Tuned | Tuned + Astra |
| --- | ---: | ---: | ---: | ---: |
| π0.5-LIBERO | 0/6 (2 clean) | 3/6 (4 clean) | 0/6 (3 clean) | 2/6 (4 clean) |
| Versal-9B | 2/6 (2 clean) | 3/6 (3 clean) | 2/6 (2 clean) | 4/6 (4 clean) |
| Versal-16B | 2/6 (2 clean) | 1/6 (3 clean) | 1/6 (2 clean) | 1/6 (3 clean) |

On the new scenes, tuning gained 2 verified releases, lost 3 and left 31 outcomes unchanged across 36 matched pairs. On the 12 repeat scenes, it gained 4 and lost 4 across 72 pairs. Each comparison holds the model family and supervision setting fixed.

The best setup depended on the object. Tuned 9B with Astra verified all three cups and one bottle. Local control alone verified two bottles and one cup. One run per scene leaves real uncertainty. The next useful test is to repeat those six starts with different seeds and compare the same live instructions against a fixed pick-and-release request.

[Method, all 18 starts and replays](lessons/eight.md) · [Trial matrix](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/eight/results/matrix.csv) · [Astra decisions](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/eight/results/decisions.csv)

[Download the interactive replays](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/eight.html)

## Phase 7 · Live Astra and a fixed instruction

**Across the same 300 conditions, Phase 6 finished 63 clean transfers and Phase 7 finished 72. The stricter count changed from 44 to 48 out of 192 eligible trials. At the 12-second deadline clean scores fell from 11 to 6.** On the 120 attempts shared with Phase 5, the clean counts were **29 → 18 → 25**.

[Download the interactive replays](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/seven.html) · [Full comparison](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/seven/README.md) · [372 trials](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/seven/results/trials.csv) · [72 instruction pairs](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/seven/results/instructions.csv) · [300 Phase 6 matches](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/seven/results/phase6_pairs.csv) · [120 Phase 5 matches](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/seven/results/pairs.csv)

| Controller | 5 original | 6 original | 7 original | 6 held out | 7 retest | 7 strict, both sets |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| VLA original | 0/18 | 0/18 | 0/18 | 1/18 | 1/18 | — |
| VLA timing fix | 0/18 | 0/18 | 0/18 | 0/18 | 0/18 | — |
| VLA + local | 11/36 | 4/36 | 9/36 | 4/36 | 11/36 | 13/72 |
| VLA + local + Astra | 13/36 | 12/36 | 15/36 | 18/36 | 15/36 | 21/72 |
| Astra + local | 5/12 | 2/12 | 1/12 | 3/12 | 3/12 | 4/24 |
| Local only | — | 7/12 | 7/12 | 12/12 | 10/12 | 10/24 |
| VLA + Astra minimal | — | 0/18 | 0/18 | 0/18 | 0/18 | — |
| VLA + local + script | — | — | 17/36 | — | 17/36 | 20/72 |

The five scene columns count clean transfers by 20 seconds. Strict requires a verified release without a later touch. Only local controllers record those checks. The retest uses the same six scenes first held out in Phase 6. Each exact setup contributes one complete recording. A dash means unavailable.

**Does Astra add anything here?** With the same local controller, live Astra finished 30/72 clean transfers. A preset instruction finished 34/72. The live setup passed 0 pairs that the script missed. The reverse happened 4 times. Both instructions took effect at the same tick in 72 pairs. In 12 pairs, even the wording, finger directive and speed matched exactly. The first Astra command took effect before the first closure command reached the fingers in 43 of 72 trials with both events. The frame used for the decision contained a load estimate in 0 cases. All 72 live plans selected the preset pickup-and-place option. The live agent varied speed. Its console supplied the wording for that option. Motion predictions could also arrive at different times. Each live plan here was issued once. The local controller handled the load estimate. The fixed instruction inherits the time of the live response. This tests the instruction under matched delay. A separate experiment would be needed to measure a script that always starts immediately.

**What improved?** With local control and no Astra, the VLAs rose from 8/72 to 20/72 clean transfers and from 3/72 to 13/72 strict passes. With Astra, clean transfers moved from 30/72 to 30/72, and strict passes from 23/72 to 21/72. The largest gain came from the controller without live supervision. These are system comparisons. The models’ weights stayed frozen.

**Connection interruption.** Two interruptions left 189 complete recordings. We retained all of them and filled the 183 missing slots. [Compare the first logs and replacements](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/seven/results/recovery.csv). Estimated GPU cost across all nine jobs was $9.66.

## Phase 6 · Can the hand adapt to hidden weight?

**Phase 5 remains the stronger baseline.** On 120 matched attempts, **2 → 2** finished cleanly by 12 seconds and **29 → 18** by 20. Verified releases with no later finger contact changed from **14 to 13 of 84** eligible attempts.

[Download the replay viewer](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/adapt.html) · [Three hidden weights on video](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/adapt/results/weights.mp4) · [300 trials](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/adapt/results/trials.csv) · [120 pairs](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/adapt/results/pairs.csv) · [258 local checks](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/adapt/results/local.csv)

| Controller | P5 original | P6 original | P6 unseen | P6 strict · both |
| --- | ---: | ---: | ---: | ---: |
| VLA · original timing | 0/18 | 0/18 | 1/18 | — |
| VLA · corrected timing | 0/18 | 0/18 | 0/18 | — |
| VLA + local | 11/36 | 4/36 | 4/36 | 3/72 |
| VLA + local + Astra | 13/36 | 12/36 | 18/36 | 23/72 |
| Direct Astra + local | 5/12 | 2/12 | 3/12 | 5/24 |
| Local controller alone | — | 7/12 | 12/12 | 13/24 |
| VLA + Astra · minimal | — | 0/18 | 0/18 | — |

The first three columns count clean landings by 20 seconds. The strict column adds a deliberate release and no later touch through the last recorded step. A dash means unavailable. VLA rows pool three models. Direct Astra and local-only have one run per grip and scene. Only the first five rows repeat Phase 5.

**Where did the decisions happen?** Across all 12 scenes, adding Astra to VLA + local coincided with 30/72 clean transfers versus 8/72 without it. All 68 replies used the same conditional pickup and release instruction with varying pace. None used an observation containing a wrist weight estimate. Local code handles weight and can slow the arm. Treat this as a test of the whole system, including its delays. The cups use 28 beads each as a spill proxy.

[Full Phase 6 report](lessons/adapt.md)

## Phase 5 · Verified transfers

Clean transfers rose from **5 to 29 of 120** by 20 seconds. At 12 seconds, clean transfers rose from 0 to 2. Verified releases rose from 2 to 16. Of these, 14 had no later contact in Phase 5, up from zero.

[Replay the matched trials](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/carry.html) · [Watch the coral cup](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/carry/results/coral-cup.mp4) · [120 paired scores](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/carry/results/phase45.csv) · [240 local checks](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/carry/results/local.csv)

Read each cell as **Phase 4 → Phase 5**. The first two setups use 18 trials each. The two tracked VLA setups use 36 each, including both grip settings. Direct Astra runs 12 times and is counted once. Verification requires the local controller.

| Setup | Per phase | Lifts | Clean 12 s | Clean 20 s | Verified | No retouch |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| VLA · original timing | 18 | 4 → 3 | 0 → 0 | 0 → 0 | — | — |
| VLA · corrected timing | 18 | 4 → 6 | 0 → 0 | 0 → 0 | — | — |
| VLA + local | 36 | 25 → 23 | 0 → 0 | 2 → 11 | 0 → 4 | 0 → 2 |
| VLA + local + Astra | 36 | 36 → 35 | 0 → 2 | 3 → 13 | 2 → 7 | 0 → 7 |
| Direct Astra + local | 12 | 10 → 12 | 0 → 0 | 0 → 5 | 0 → 5 | 0 → 5 |
| **All attempts** | 120 | 79 → 79 | 0 → 2 | 5 → 29 | 2 → 16 | 0 → 14 |

With local tracking, 13 of 42 cups and 1 of 42 bottles finished cleanly with verified release and no later touch. Focus next on keeping bottles secure during travel. With tracking, the robot lifted 35 of 42 bottles but reached the landing zone only 10 times. Test a slower carry against the current motion on fresh starts.

[Read the full experiment](lessons/carry.md)

## Phase 4 · Clean transfers

No run finished cleanly by 12 seconds. By 20 seconds, the 42 matched starts produced **0 clean scores in Phase 3, 3 with fixed grip and 2 with adaptive grip**. Each grip setting had one verified clean release.

Read the counts as **Phase 3 → Phase 4 fixed → Phase 4 adaptive**. The first two setups have no grip controller, so they show **Phase 3 → one fresh control**. Lift and placement use 20 seconds. The three VLA families each have six starts per setting. Direct Astra is counted once per setting.

| Setup | Starts | Lift | Placed | Clean 12 s | Clean 20 s | Verified clean 20 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original timing | 18 | 7 → 4 | 1 → 0 | 0 → 0 | 0 → 0 | — |
| Corrected timing | 18 | 5 → 4 | 0 → 0 | 0 → 0 | 0 → 0 | — |
| VLA + local | 18 | 14 → 12 → 13 | 0 → 1 → 1 | 0 → 0 → 0 | 0 → 1 → 1 | 0 → 0 → 0 |
| VLA + local + Astra | 18 | 18 → 18 → 18 | 0 → 2 → 1 | 0 → 0 → 0 | 0 → 2 → 1 | 0 → 1 → 1 |
| Direct Astra + local | 6 | 6 → 6 → 4 | 0 → 0 → 0 | 0 → 0 → 0 | 0 → 0 → 0 | 0 → 0 → 0 |

On the ivory cup, π0.5 with local control and Astra completed verified clean transfers in **13.18 s fixed** and **16.08 s adaptive**. Without supervision neither setting produced a verified release. An upright landing after a slip can earn the original clean score. The extra check requires a deliberate release and verified finger clearance. Both successful runs had brief recontact during withdrawal before settling.

[Watch the ivory cup](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/land/results/ivory-cup.mp4) · [Download the interactive comparison](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/land.html) · [Scores](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/land/results/scoreboard.csv) · [Raw trials](https://huggingface.co/kakusanjain/robot-manipulation-bench/tree/main/land/results) · [Full Phase 4 lesson](lessons/land.md)

## Phase 3 · Can a lighter grip help?

**0/78 clean transfers at 12 seconds and 0/78 at 20 seconds.** The 42 runs with local grip control held the object level for two seconds after the lift check in **1 → 1 → 28** trials. Clean transfers in those runs went **1 → 0 → 0**. The other 36 repeated the unchanged control setups.

Read each cell as **Phase 1 → Phase 2 → Phase 3**. Each VLA row pools π0.5-LIBERO, Versal-9B and Versal-16B over the same six moving scenes. Direct Astra uses the local controller without a VLA and runs only once per scene. The 12 s and 20 s deadlines score the same attempt. A low bead count alone can mean the cup never moved. The tracked setups lost 256 → 284 → 2 beads across 21 cups per phase.

| Setup | Runs per phase | Level 1 s | Level 2 s after check | Clean 12 s | Clean 20 s | Beads lost ↓ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original timing | 18 | 0 → 0 → 0 | — | 0 → 0 → 0 | 0 → 0 → 0 | 122 → 146 → 107 |
| Timing fix | 18 | 0 → 0 → 0 | — | 0 → 0 → 0 | 0 → 0 → 0 | 125 → 143 → 103 |
| Local controller | 18 | 3 → 5 → 13 | 0 → 0 → 9 | 0 → 0 → 0 | 0 → 0 → 0 | 85 → 100 → 2 |
| Controller + Astra | 18 | 7 → 4 → 17 | 0 → 0 → 15 | 0 → 0 → 0 | 0 → 0 → 0 | 154 → 129 → 0 |
| Direct Astra + local controller | 6 | 2 → 2 → 6 | 1 → 1 → 4 | 0 → 0 → 0 | 1 → 0 → 0 | 17 → 55 → 0 |

**A close call.** Direct Astra · Jade cup. The final open request ended at 17.90 s. The hand reached the release zone at 18.15 s and continued holding the cup. The supervisor read tracker and force data. The direct planner also used front-camera color and depth to locate the table. Live commands reached 18 of 18 supervised trials. In 10 of 18 that closed, a command arrived by the first close tick.

[Compare the three recordings offline](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/force.html) · [Learn the method](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/force/README.md) · [All model scores](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/force/results/three.csv) · [Each matched start](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/force/results/triples.csv) · [Force requests and measurements](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/force/results/effort.csv)

## Phase 2 · Does the object slip before the hand moves?

Of the **42 trials with the updated controller**, 34 passed the short test lift, 1 passed the two-second stationary hold and 1 reached the top movement limit. The primary 12-second score was **0/42 in both phases**. By 20 seconds clean transfers fell from **1/42 to 0/42**. The same 36 timing controls ran again, bringing the total to 78 paired starts.

In 33 trials the robot lost a verified grip while trying to hold still. A slower carry cannot fix a grip that fails before travel starts.

[Download the side-by-side viewer](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/hold.html) · [Field guide](https://github.com/kaku-san/robot-manipulation-bench-guide/blob/main/lessons/hold.md) · [Scoreboard CSV](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/hold/results/scoreboard.csv) · [Phase 1](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/grip/README.md)

Open the downloaded HTML in a browser. Choose an object and a setup, then select any warning or speed change. The chart shows measured hand speed, tilt or object height. Expand **See all five configurations** for both phases on a shared timeline. The two films use a shared clock. Open Astra’s input panel to see which instructions and waypoints actually arrived.

**Five synchronized views** · [π0.5‑LIBERO](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/hold/results/P.mp4) · [Versal‑9B](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/hold/results/N.mp4) · [Versal‑16B](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/hold/results/X.mp4)

![A lifted blue bottle, the hand opening near the edge and the bottle tipped over](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/hold/results/story.jpg)

Direct Astra, tall blue bottle. Watch from 8.5 seconds through 15.5 seconds. The hold succeeded. The release failed.

| Setup | Runs | Level ¼ s | Level 1 s | Hold passed | Top limit | Clean 12 s | Clean 20 s | Beads lost ↓ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original timing | 18 | 0 → 0 | 0 → 0 | — | — | 0 → 0 | 0 → 0 | 122 → 146 |
| Revised timing | 18 | 0 → 0 | 0 → 0 | — | — | 0 → 0 | 0 → 0 | 125 → 143 |
| VLA + tracker | 18 | 12 → 14 | 3 → 5 | 0 | 0 | 0 → 0 | 0 → 0 | 85 → 100 |
| VLA + tracker + Astra | 18 | 16 → 15 | 7 → 4 | 0 | 0 | 0 → 0 | 0 → 0 | 154 → 129 |
| Direct Astra + tracker | 6 | 6 → 5 | 2 → 2 | 1 | 1 | 0 → 0 | 1 → 0 | 17 → 55 |

Arrows read **Phase 1 → Phase 2**. Hold passed and Top limit are Phase 2 counts. Dashes mark controls without these checks. Level and bead totals use the 20-second window. Losing fewer beads can also mean the hand never reached the cup.

The four VLA rows each pool six starts per model. Direct Astra has six shared trials. We counted it once. [Open the full comparison](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/hold/README.md) · [See the 42 hold tests](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/hold/results/retention.csv) · [Inspect the warnings](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/hold/results/warnings.csv)

## Phase 1 · Can the hand recover after a missed grip?

We built a grip check and an automatic retry on top of the earlier depth tracker. The motion models kept their released weights.

The new grip checks and retries ran in **42 trials**. A level hold of at least a quarter-second went from **18/42 to 34/42**. Clean deliveries by 20 seconds went from **2/42 to 1/42**. The other 36 trials repeated the two timing controls unchanged.

[Download the offline comparison](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/grip.html) · [Side-by-side scores](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/grip/results/scoreboard.csv) · [Experiment notes](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/grip/README.md) · [Read the lesson](lessons/grip.md)

[![The hand closes for a third try, passes a short lift test, and loses the bottle a fraction of a second later](media/grip/story.jpg)](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/grip.html)

**Astra on the wide plum bottle.** The third grip passed at 14.05 seconds. It lost contact 0.40 seconds later.

| Setup | Attempts | Two fingers | Lift | Level ¼ s | Level 1 s | Placed | Clean by 12 s | Clean by 20 s | Beads lost ↓ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Original timing | 18 | 5 → 4 | 4 → 3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 129 → 122 |
| Revised timing | 18 | 4 → 3 | 4 → 3 | 0 → 0 | 0 → 0 | 1 → 0 | 0 → 0 | 0 → 0 | 100 → 125 |
| VLA + tracker | 18 | 18 → 12 | 10 → 12 | 7 → 12 | 3 → 3 | 1 → 0 | 0 → 0 | 1 → 0 | 74 → 85 |
| VLA + tracker + Astra | 18 | 18 → 16 | 11 → 16 | 9 → 16 | 4 → 7 | 0 → 0 | 0 → 0 | 0 → 0 | 123 → 154 |
| Direct Astra + tracker | 6 | 6 → 6 | 4 → 6 | 2 → 6 | 1 → 2 | 1 → 1 | 0 → 0 | 1 → 1 | 0 → 17 |

Read each arrow as **previous → Phase 1**. Counts use the same six starting scenes per setup. All columns use the 20-second window except the 12-second primary score. Beads lost are totals across cups, with up to 28 per cup. An untouched cup can lose zero beads. Rows 3 to 5 got the new checks. The 18-run rows pool three VLAs across six starts. The six direct Astra runs count once.

The arm looked for the object again in 32 trials. It closed again in **13**. Both fingers held contact for three readings on a retry in **12**. A repeated lift test passed in **11**. **0** finished cleanly after a retry. Each trial counts once per stage, even if the robot retried twice.

[Versal-9B film](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/grip/results/N.mp4) · [π0.5-LIBERO film](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/grip/results/P.mp4) · [Versal-16B film](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/grip/results/X.mp4)

## Live tracking on a moving table

**With tracking, both fingers reached the object in 18/18 VLA trials, up from 4/18 with timing alone. Lifts rose from 4 to 10. Only tracked π0.5 and direct Astra with tracking finished a clean delivery. Each delivered one cup after the 12-second cutoff.** Astra reached 14/18 supervised trials by 12 seconds and 15/18 by 20 seconds. In 7 of those 15, both fingers had already touched the object.

Inspect the five configurations in the [interactive field guide](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/index.html#tracking). Download the HTML file and open it in a browser. For the recorded comparisons, choose a motion model below.

[π0.5-LIBERO](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/P.mp4) · [Versal-9B](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/N.mp4) · [Versal-16B](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/X.mp4)

[![Five simultaneous camera views of the ivory cup at 14.25 seconds](media/tracking/cover.jpg)](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/P.mp4)

| Motion model | 1 · Original | 2 · Timing | 3 · + tracker | 4 · + tracker and Astra |
|---|---:|---:|---:|---:|
| Versal-9B | 0 lifts · 0 clean | 0 lifts · 0 clean | 3 lifts · 0 clean | 1 lift · 0 clean |
| π0.5-LIBERO | 3 lifts · 0 clean | 3 lifts · 0 clean | 6 lifts · 1 clean | 6 lifts · 0 clean |
| Versal-16B | 1 lift · 0 clean | 1 lift · 0 clean | 1 lift · 0 clean | 4 lifts · 0 clean |

**A · Direct Astra with tracking** used no VLA. It recorded four lifts and one clean delivery by 20 seconds.

Each cell counts six attempts by 20 seconds. **No attempt finished cleanly by the primary 12-second deadline.** The direct Astra comparison uses one shared group of six attempts. With the three VLA families, that makes 78 attempts in this experiment. The [complete results](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/README.md) include both deadlines, one line per configuration and a timing audit.

[Every attempt](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/trials.csv) · [Supervision coverage](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/supervision.csv) · [Astra commands](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/decisions.csv) · [Which changes helped?](https://github.com/kaku-san/robot-manipulation-bench-guide/blob/main/lessons/tracking.md)

[Read the tracking lesson](lessons/tracking.md) · [Viewer for a local checkout](tracking.html) · [Printable field guide](robot-models.pdf#page=32)

## Earlier moving tabletop test · before local tracking

**Direct GPT‑6.3 Astra placed two cups by 12 seconds and all three by 20 seconds. Only the ivory cup passed the clean test.** The coral cup tipped too far. The jade cup lost one bead. None of the bottles reached the blue table under direct control.

**Did supervision help?** The five VLA setups scored 0/30 clean transfers alone and 0/30 with Astra assigned. The robot received live guidance in 27 of those 30 attempts. No instruction reached the arm on the three Versal‑4B bottle trials. We kept those attempts in the score because the clock never stopped. The 20-second measurements appear beside the first score. Each controller faced the same six starts, with no pauses for decisions.

[Watch all five solo vs supervised pairs](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/pairs.mp4) · [Original four + specialized routine](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/four.mp4) · [Five VLAs alone](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/solo.mp4) · [Same VLAs with Astra](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/supervised.mp4)

[![Five attempts in each row, with the three cups at nine seconds](media/moving/cover.jpg)](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/four.mp4)

Read each row as six attempts. The first five numbers are measured at 12 seconds. **Lost** counts beads out of 84 across the three cups. An untouched cup can lose zero beads and still fail. Only a clean transfer meets every requirement.

| Controller | Grasp | Lift | Place | Clean | Lost | Place at 20 s | Clean at 20 s | Lost at 20 s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A · Fixed depth routine | 3 | 0 | 0 | **0** | 0 | 0 | **0** | 0 |
| B · Astra direct | 3 | 2 | 2 | **1** | 0 | 3 | **1** | 1 |
| K · Specialized routine | 0 | 0 | 0 | **0** | 0 | 0 | **0** | 0 |
| C · π0.5-LIBERO | 2 | 2 | 0 | **0** | 80 | 0 | **0** | 83 |
| D · π0.5 + Astra | 2 | 2 | 0 | **0** | 75 | 0 | **0** | 78 |
| E · Versal-9B | 1 | 1 | 0 | **0** | 20 | 0 | **0** | 48 |
| F · Versal-9B + Astra | 1 | 0 | 0 | **0** | 0 | 0 | **0** | 14 |
| G · Tuned Versal-9B | 0 | 0 | 0 | **0** | 0 | 0 | **0** | 44 |
| H · Tuned 9B + Astra | 2 | 2 | 0 | **0** | 27 | 0 | **0** | 35 |
| I · Versal-16B | 0 | 0 | 0 | **0** | 1 | 0 | **0** | 48 |
| J · Versal-16B + Astra | 1 | 0 | 0 | **0** | 24 | 0 | **0** | 78 |
| L · Versal-4B | 3 | 3 | 0 | **0** | 27 | 0 | **0** | 38 |
| M · Versal-4B + Astra | 1 | 1 | 0 | **0** | 17 | 0 | **0** | 46 |

**Who chose the grip?** A used a fixed schedule. B chose its targets live and wrote a reusable motion helper. K used the specialized routine from the earlier café experiment. It failed to locate five of the six objects with its original color detector. The remaining controllers are five pairs. In each pair the VLA chooses arm movements both times. Astra can change the instruction, scale motion and override the fingers on the supervised run.

This is a custom simulation with one attempt per controller per object. The old stationary tests paused for decisions and used different contact settings. π0.5 already had LIBERO training. We could not verify a runnable public [π1 checkpoint](https://github.com/Physical-Intelligence/openpi#checkpoints), so it has no score.

[Read the moving tabletop report](lessons/moving.md) · [Every attempt](data/moving/scores.csv) · [Replay any two controllers offline](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/index.html)

## Stationary objects · Can Astra decide where to grip?

**Yes, in six simulated transfers with a depth camera and time to pause.** A fresh GPT‑6.3 Astra agent chose every target, when to close, how to carry and when to release. A standard robot controller followed its commands. We supplied no grasp points, motion script or example transfers to that agent.

[Watch the 27-second comparison](media/challenge.mp4) · [Follow the short bottle](lessons/cafe-challenge.md) · [All 24 attempts](data/challenge/scores.csv) · [Actual grip heights](data/challenge/grips.csv) · [Agent decisions](data/challenge/decisions.json)

| New scenes · one attempt per item | Bottle | Coffee cup | Lifts | Clean transfers | Beads lost |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · Fixed depth routine | 1/3 | 3/3 | 4/6 | **4/6** | 0/84 |
| B · Astra chooses hand positions | 3/3 | 3/3 | 6/6 | **6/6** | 0/84 |
| C · π0.5-LIBERO alone | 0/3 | 1/3 | 5/6 | **1/6** | 18/84 |
| D · π0.5-LIBERO with Astra supervising | 0/3 | 0/3 | 4/6 | **0/6** | 17/84 |

[![Short and tall bottles after 7.1 simulated seconds in all four setups](media/challenge.jpg)](media/challenge.mp4)

**Read across the top row.** The short bottle is 119 mm tall. A always aimed at 135 mm. B chose 101 mm and closed on step 66. For the tall bottle B chose 175 mm and closed on step 59. [Replaying just B’s submitted targets](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/four/REPLAY.md) reproduced all 1,367 movement commands.

**Why did supervision score lower?** In D, a different fresh Astra agent controlled instructions, speed and finger overrides. π0.5 still chose arm movement. It lifted the jade cup at step 201, compared with 89 when acting alone. Only the solo run finished that transfer. The two setups changed several things together, so we cannot attribute the loss to a single override.

**Scope.** These custom tests used six stationary starts with different objects. We paused simulation for decisions. B could measure 3D points. π0.5 used color images and robot state. The cups held 28 beads each. Six trials do not establish real-time reliability, liquid handling or an overall model ranking.

**About the previous 6/6.** We could reproduce all 93 of the earlier Astra waypoints from measured centers and a shared schedule. The agent had seen successful code. We count that as an informed plan. The learned café routine was another separate control. [Earlier seven-column video](media/original-seven.mp4) · [42 earlier attempts](data/challenge/original/trials.csv) · [Reconstruction](data/challenge/original/reconstruction.json)

## Earlier benchmarks

[Interactive guide](index.html) · [63-page PDF](robot-models.pdf) · [115 earlier records](data/benchmarks.csv) · [Simulation and trained adapter](https://huggingface.co/kakusanjain/robot-manipulation-bench)

**Watch the same scenes side by side** · [LIBERO with five columns](media/libero-trials.mp4) · [Original Versal café trials](media/cafe-trials.mp4) · [Bowl with three columns](media/comparison.mp4)

### Five tasks, including the original café scenes

**Adding GPT-6.3 Astra changed no completion outcomes in the first 18 paired starts.** It changed the motions. On the wine bottle task, π0.5 finished all three starts either way. With Astra it took 24, 17 and 33 extra commands.

Each cell counts successful attempts from three starting positions. **0/3** means three attempts failed. **—** means we did not run that combination. Read down one task column. The bowl is from LIBERO Spatial. The drawer and wine bottle are from LIBERO Goal. The capped bottle and open cup are separate custom café tasks.

| Controller | Mode | Bowl | Drawer | Wine bottle | Capped bottle | Cup |
| --- | --- | --- | --- | --- | --- | --- |
| Versal-9B | Solo | 0/3 | 0/3 | 0/3 | 0/3 | 0/3 |
| Versal-9B | Astra | — | 0/3 | 0/3 | — | — |
| π0.5-LIBERO | Solo | — | 3/3 | 3/3 | 0/3 | 1/3 |
| π0.5-LIBERO | Astra | — | 3/3 | 3/3 | 0/3 | 1/3 |
| Versal-9B · café | Solo | — | — | — | 0/3 | 0/3 |
| Versal-9B · café | Astra | — | — | — | 0/3 | 0/3 |
| Versal-9B · bowl v1 | Solo | 0/3 | — | — | — | — |
| Versal-9B · bowl v2 | Solo | 0/3 | — | — | — | — |
| Versal-9B · bowl v2 | Astra | 0/3 | — | — | — | — |
| Inkling C1 | Replay | 3/3 | 3/3 | 3/3 | — | — |
| Café routine | Routine | — | — | — | 3/3 | 3/3 |
| Astra + depth | Fixed plan | — | — | — | 3/3 | 3/3 |
| π1 | Untested | — | — | — | — | — |
| Versal-16B | Untested | — | — | — | — | — |

**Solo** means the robot model acted on its own. **Astra** means the same model received live instructions and gripper guidance from a separate planner. The café and bowl rows use different fine-tuned adapters. The unqualified Versal-9B rows use stock weights. π0.5-LIBERO had already trained on LIBERO and received no café training. We only tested six of the 500 LIBERO Goal starts per live setup.

**Replay** means we reran Kratik Lodha’s [published Inkling C1 commands](https://huggingface.co/datasets/kratikl/Inkling-MuJoCo/tree/26348aa682bbb4405d0c9ea7b0a214d162774ceb/evaluation/official). The nine action sequences reproduced the recorded successes and step counts. Inkling made no fresh decisions during these replays. The routine is a local control experiment.

## What was the café routine?

Imagine moving a cup a little farther left before the trial. The routine sees the shift in its first picture and adjusts the hand’s path. If someone moves the cup after that picture, it keeps reaching for the old spot.

1. **We provided the task.** The program knew whether to move a cup or bottle and always aimed for the same blue table. A color rule found the item’s center in the first camera image.
2. **It learned the reach.** A script demonstrated 12 successful moves per item. For each moment of the move, linear regression learned how the starting pixel position predicts the hand’s target position. Wrist angles were averaged across examples.
3. **It copied the grip schedule.** At every step the more common finger command won. Both routines closed at step 68 and released at step 211. The controller checked its own hand pose throughout the move.
4. **We tested six new starts.** It finished all six. This shows that the arm could perform the task in this layout. The routine had no language understanding, weight estimate, slip recovery or fresh look at the object. The cup held 28 beads as a spill proxy.

## How the counts fit together

The [new tracking benchmark](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/trials.csv) contributes 78 more attempts, making 271 records across these batches. The [earlier moving benchmark](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/scores.csv) adds 78 attempts to the 115 earlier records below. The twelve local on/off checks form a separate diagnostic. Each attempt appears just once in its batch.

- **42 initial live model trials** cover 24 LIBERO Goal runs and 18 café runs. Of these, 36 form 18 solo-versus-Astra pairs. The remaining six tested stock Versal in the café.
- **6 local routine runs** and **6 Goal replays** are additional references. A replay has no live planner.
- **15 earlier bowl trials** include 12 live runs and 3 C1 replays. The stock model and bowl v1 took eight commands per update. Bowl v2 took four. Compare Astra with the same v2 adapter.
- **4 earlier café pilot trials** used one centered start per item. Stock Versal with and without Astra both scored 0/2 there. These starts appear separately in the CSV and are excluded from the table.
- The preceding **73 records** contain 23 matched live pairs with six shared successes and 17 shared misses.
- **18 follow-up runs** on the original café starts add six each for π0.5, supervised π0.5 and Astra with the familiar depth plan.
- **24 stationary challenge runs** cover the four earlier controllers. These have their own batch in the CSV. Each row records one attempt. No verification replay counts twice.

[See the routine code](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/skill.py) · [Read the trial breakdown](lessons/paired.md) · [Inspect bottle contacts](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/libero-results/contact.json)

## Can the robot learn from the score?

In the [bowl lab](lessons/bowl-lab.md), a missed placement was just a result. In the [reinforcement learning chapter](lessons/reinforcement-learning.md), the learner uses outcomes to change later decisions. Use the interactive lab to give two groups the same number of moves and different places to start.

| Recorded lift · MuJoCo | Same lift · Blender |
|---|---|
| ![Original close-up of step 65](media/raw.jpg) | ![Blender rendering with the same pose and camera](media/studio.jpg) |

The fingers are in the same position in both pictures. [Recreate these views](tools/studio/README.md), inspect the [seven fingertip contact records](data/contacts.json) or follow the [SuperDex Lab starter exercise for Mac](lessons/superdex.md). The new training comparison runs in a five-stage game. The full physics study is a proposal.

## One task, three attempts at the same moment

![Trial 0 at step 40. Inkling’s fingers have reached the bowl. Both Versal hands are still above it.](media/step40.jpg)

In this scene, Inkling asked the fingers to close at step **40**. Our fine-tuned Versal-9B asked at **103**. Where did those extra 63 steps go? **56 passed before the hand came within 8 cm of the bowl center.** Check the [hand paths](media/height.png) and try to explain what would happen if we forced the fingers to close earlier.

The left panel replays Kratik Lodha’s published actions. We ran the other two policies live in simulation, first with Versal alone and then with GPT-6.3 Astra reviewing the scene at five checkpoints. Across three matched starting positions, the replay placed all three bowls. Both live setups finished with zero placements. These three starts help locate the delay. They tell us little about performance on other tasks.

## How to use the guide

- **In GitHub**, start with the [tracking lesson](lessons/tracking.md) on page 32 or open the [moving tabletop results](lessons/moving.md) on page 31. For the earlier experiment, open the [stationary café comparison](lessons/cafe-challenge.md) or start on page 30 of the [PDF](robot-models.pdf). The earlier paired trials start on page 27.
- **For the interactive version**, open [index.html](index.html), choose **Download raw file**, then open the saved file in a browser. GitHub’s file preview does not run the controls. With a local checkout, open [replays.html](replays.html) for the lightweight viewer. Keep the media folder beside it. The video, charts and lesson data are embedded. Only external references require internet access.
- **For a first pass**, click **Bowl lab**. Start with trial 0. Compare **Step 40**, **Versal closes** and **Final position**. Scroll down to inspect the hand heights and Astra’s decisions. The final question asks what to measure in the next experiment.

| PDF pages | Question |
| --- | --- |
| 1–2 | Who decides what happens on the desk? |
| 3–7 | How do the 11 layers of a robot work together? |
| 8–14 | How did Kratik train Inkling and test it in simulation? |
| **15–18** | **Why did Versal close late, and what did supervision change?** |
| **19–21** | **How can a reward teach a grasp? What happens when practice starts halfway?** |
| **22–23** | **How could we test RL on this bowl? What do OmniReset, SGS and AlphaNIST teach us?** |
| **24–26** | **How do Newton, contact physics, rendering and SuperDex Lab fit together?** |
| **27–29** | **What changed when Astra supervised Versal-9B or π0.5? Did training help in the café?** |
| **30** | **[Can Astra decide where and when to grip?](lessons/cafe-challenge.md)** |
| **31** | **[Can the hand catch up with a moving object?](lessons/moving.md)** |
| 32–41 | How do Qwen, π0.5, π1, Versal-9B, Versal-16B and Inkling fit together? |
| 42–47 | How do world models and world action models differ? What do Figure and other teams use? |
| 48–55 | Which results can we compare across the Astra, Voyager and robot experiments? |
| 56–60 | What does TypeSafe’s Jev check, and when might that help? |
| 61–62 | What should we test next? Where can we check the evidence? |

## Evidence and sources

The illustrated desk is a teaching example. The bowl lab uses recorded measurements from LIBERO Spatial task 0, trials 0–2. The proposed comparison of four versus eight movements per plan is still open.

- [Bowl measurements and height traces](data/audit.json) and [Inkling reference records](data/reference.json)
- [Kratik’s training and evaluation method](https://huggingface.co/kratikl/Inkling-MuJoCo/blob/main/METHODOLOGY.md) and [published actions](https://huggingface.co/datasets/kratikl/Inkling-MuJoCo/tree/26348aa682bbb4405d0c9ea7b0a214d162774ceb/evaluation/official)
- [Bowl timings and setup](lessons/bowl-lab.md) · [Trial scores](data/benchmarks.csv) · [Café and LIBERO audit](lessons/paired.md)
- [π1 training diagram](diagrams/pi1-architecture.png), [editable SVG](diagrams/pi1-architecture.svg) and [π1 on the robot](diagrams/pi1-on-robot.png)

## Edit and rebuild

The earlier chapters live in [the base guide](src/guide-base.html). Edit the bowl trials in [bowl.html](src/bowl.html), [bowl.css](src/bowl.css) and [bowl.js](src/bowl.js). The practice chapter uses [rl.html](src/rl.html), [rl.css](src/rl.css), [rl.js](src/rl.js) and the [small Q-learning simulator](src/practice.js). Run `node tools/test-practice.cjs` to check the printed results. The comparison pages use [paired.json](data/paired.json) and the files starting with `paired` in [src](src). The four-way comparison uses [the challenge data](data/challenge) and the files starting with `challenge` in [src](src). Verify the traces offline with `python3 tools/check-challenge.py` and NumPy.

Run `python3 build.py` from this folder to rebuild `index.html` using only the Python standard library. Open the result, check the three trials, then use **Print / PDF** with A4 paper, background graphics enabled and browser headers and footers disabled. With Chrome and the Node package `playwright` installed, `node tools/print.cjs` also regenerates `robot-models.pdf`.

Reading and rebuilding the guide require no model downloads, GPU time or Hugging Face credits.

The [tracking chapter](src/tracking.html) uses [the recorded results](data/tracking) and [synchronized video](media/tracking). The builder generates a self-contained index and a small tracking.html for a local checkout.
