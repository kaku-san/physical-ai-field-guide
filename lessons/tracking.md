# Can the robot catch a moving cup and carry it upright?

We changed two parts of our moving café test. First we let the arm skip outdated parts of a motion plan. Then we added a local controller that uses depth images to follow the container and check the grip. Finally we gave GPT‑6.3 Astra a live supervisory role. We also tested Astra issuing the full path with the same local help.

**With tracking, both fingers reached the object in 18/18 VLA trials, up from 4/18 with timing alone. Lifts rose from 4 to 10. Only tracked π0.5 and direct Astra with tracking finished a clean delivery. Each delivered one cup after the 12-second cutoff.** Astra reached 14/18 supervised trials by 12 seconds and 15/18 by 20 seconds. In 7 of those 15, both fingers had already touched the object.

[Download the interactive field guide](https://github.com/kaku-san/robot-manipulation-bench-guide/raw/main/index.html) and choose **Tracking experiment**. With a local checkout, open [tracking.html](../tracking.html). Pick π0.5-LIBERO and the jade cup, play to four seconds, then select **First close** in the fourth column. The time controls show when Astra’s messages actually took effect.

[π0.5-LIBERO](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/P.mp4) · [Versal-9B](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/N.mp4) · [Versal-16B](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/X.mp4)

[![Five control strategies carrying the ivory cup](../media/tracking/cover.jpg)](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/results/P.mp4)

## Why the robot can be right and still miss

Imagine reaching for a cup that is sliding away. Your eyes give you its position now. You decide what to do, then your hand starts moving. By the time your next plan arrives, both the cup and your hand have changed position.

| What needs to happen | What does it here | What it can still get wrong |
|---|---|---|
| Pick a route | A vision-language-action model (VLA) reads the task and the cameras. In direct mode Astra sends timed hand positions. | A path may aim behind the moving target. |
| Start at the right point in the path | Our timing code checks how much the hand moved while waiting for the next prediction. | It can skip a useful step. It cannot undo an early close in the first plan. |
| Keep the hand centered | A local controller estimates where the container is from depth images ten times per second. | It expects round items on a known work surface. Accuracy can fall when the hand blocks the view. |
| Decide when to close | The VLA or Astra requests a close. The tracker can delay it until the fingers are lined up. | A centered gripper can still slip when the arm starts moving. |
| Carry and release | The motion model provides the path in setups 1–4. In A, Astra provides it. A low-level controller moves the simulated joints. | A fast sideways move, an early release or an old instruction can ruin a good grasp. |
| Judge the result | The simulator checks contact, tilt, height, release and bead loss. | Simulated beads give a rough spill test. A real cup of coffee can slosh differently. |

### First question · Did the timing change work?

On the short amber bottle, Versal‑9B moved about **289 mm** while the next prediction was being computed. Starting the new plan at its first step moved the hand back toward an old position. The revised controller skipped **21** steps on that example.

Across the six 9B trials, the median distance regained toward the old hand position in the next half-second went from **114.5 mm** to **0.1 mm**. But all six first close requests in each group came **before** the second plan started. On the short bottle that first close command was about 231 mm off horizontally in both cases. Timing alone left the grasp problem unsolved.

### Second question · Did local tracking help?

With the timing change alone, π0.5 made its first close with a median horizontal gap of **81.7 mm**. Adding tracking brought the gap to **4.3 mm**. The hand lifted three objects before tracking and all six afterward. Five tracked lifts met our brief level-hold test, but only one ended in a clean delivery.

On the 9B model, tracking changed the median gap at the first close command from 178.1 mm to 3.8 mm. All six objects made contact with both fingers. Only one achieved a level lift, and none finished cleanly.

**A new problem appeared when control went back to the model.** On the amber bottle with 16B and tracking, the hand finally sent a close at step 341. Both fingers touched at step 347. By the time local stabilization ended, the VLA was asking to open. That open reached the gripper at step 349, just 0.10 seconds after contact. The robot never lifted the bottle. This is a specific reason to test a fresh grip check before giving control back.

The tracker does real work. It can center the hand and adjust wrist angle, depth and finger timing. It uses a hand-written rule that aims near the neck on tall objects and near the middle on short ones. No hidden object location or success flag goes into the controller. This tests a system with engineered assistance. It does not show the VLA learned to track.

### Third question · Did Astra have time to help?

In one supervised jade cup attempt, the opening picture showed an upright cup. Both fingers touched the cup at step 41, or 2.05 seconds. The cup rose at step 56. The last two-finger contact came at step 80. Astra’s instruction to close and lift, based on the opening picture, reached the arm at **4.30 seconds**, after both fingers had lost simultaneous contact. The next VLA plan using those words arrived at **4.50 seconds**.

**What the final score hides.** Both tracked π0.5 attempts lost all finger contact at step 82, 4.10 seconds into the attempt. The cup base was still 158 mm above the table, and the robot was still commanding the fingers to close. The failure began before Astra’s first command. That rules out an Astra release as the cause of this first loss.

Without supervision, π0.5 and the tracker made two-finger contact again at step 258 (12.90 s), lifted the cup again and eventually put it down cleanly. With supervision, the cup missed the landing zone. They had the same starting view. This one pair cannot tell us whether the new instruction caused the miss. It does show how much of the grasp had already happened before the first instruction could matter.

| Jade cup | Close asked | Close sent | Contact | Lift | Best level streak | Beads lost | Last milestone |
|---|---:|---:|---:|---:|---:|---:|---:|
| P0-C1 | 40 | 40 | 109 | 109 | 0 | 28 | lift only |
| P1-C1 | 38 | 38 | 49 | 49 | 0 | 28 | lift only |
| P2-C1 | 36 | 39 | 41 | 56 | 86 | 0 | clean delivery |
| P3-C1 | 36 | 39 | 41 | 56 | 25 | 0 | stable lift only |
| A-C1 | 105 | 113 | 115 | 143 | 8 | 0 | stable lift only |

Steps count from one. Divide by 20 for seconds on the simulation clock. A streak of five consecutive samples earns a level lift. The grip request and the command that reaches the controller can occur at different times.

## Five configurations, one scoreboard

Read down each family in order. Row 1 uses the original timing. Row 2 changes timing alone. Row 3 adds the tracker. Row 4 keeps both changes and adds the live supervisor. The shared A row uses Astra with the tracker and no VLA. The 16B reference image correction applies in all four 16B rows. The three model families share one direct Astra comparison, so this study has 78 distinct attempts.

| Setup | Contact | Lift | Level lift | Placed | Beads lost | Clean by 12 s | Clean by 20 s |
|---|---:|---:|---:|---:|---:|---:|---:|
| Versal-9B · original timing | 0 | 0 | 0 | 0 | 43 | **0/6** | **0/6** |
| Versal-9B · timing fix | 0 | 0 | 0 | 0 | 32 | **0/6** | **0/6** |
| Versal-9B · timing + tracker | 6 | 3 | 1 | 0 | 18 | **0/6** | **0/6** |
| Versal-9B · tracker + Astra | 6 | 1 | 0 | 0 | 34 | **0/6** | **0/6** |
| π0.5-LIBERO · original timing | 3 | 3 | 0 | 0 | 78 | **0/6** | **0/6** |
| π0.5-LIBERO · timing fix | 3 | 3 | 0 | 0 | 68 | **0/6** | **0/6** |
| π0.5-LIBERO · timing + tracker | 6 | 6 | 5 | 1 | 56 | **0/6** | **1/6** |
| π0.5-LIBERO · tracker + Astra | 6 | 6 | 5 | 0 | 53 | **0/6** | **0/6** |
| Versal-16B · original timing | 2 | 1 | 0 | 0 | 8 | **0/6** | **0/6** |
| Versal-16B · timing fix | 1 | 1 | 0 | 1 | 0 | **0/6** | **0/6** |
| Versal-16B · timing + tracker | 6 | 1 | 1 | 0 | 0 | **0/6** | **0/6** |
| Versal-16B · tracker + Astra | 6 | 4 | 4 | 0 | 36 | **0/6** | **0/6** |
| Astra direct + tracker | 6 | 4 | 2 | 1 | 0 | **0/6** | **1/6** |

**Why a placement can score zero.** On the jade cup, Versal‑16B with revised timing reached a settled placement at step 317, about 15.85 seconds. It lost zero beads, yet the cup tipped to 85.23°. That crosses the 45° limit. An upright finish alone cannot certify gentle transport.

Each row has six attempts. The first five measures use the extended 20-second window. **Beads lost** counts individual beads, out of 84 across the three cups. A robot that leaves a cup untouched can lose zero beads. A clean delivery requires a settled placement without a drop, a tip beyond 45° or a single lost bead. The two deadlines measure the same run twice.

### When supervision reached the arm

| With supervision | Active by 12 s | Active by 20 s | Inputs used | First input after contact | First applied | Image age |
|---|---:|---:|---:|---:|---:|---:|
| Versal-9B | 6 | 6 | 15 | 3 | 5.08 s | 3.75 s |
| π0.5-LIBERO | 2 | 3 | 9 | 3 | 4.30 s | 4.30 s |
| Versal-16B | 6 | 6 | 23 | 1 | 4.70 s | 3.58 s |

Coverage counts attempts out of six. Inputs count commands. The last two columns are medians among trials with an applied command. Image age measures elapsed time from the source camera tick to the first command based on that image. A loaded VLA may already be moving while an agent waits for its first camera packet. On N3-B0, Astra changed the grip request at 9.75 s. The first new arm plan answering the instruction began at 12.70 s, past the primary deadline.

Astra had different tools in the two modes. **Direct** Astra used a small helper it wrote during the run to turn tracked positions and its choices into timed hand targets. It sent one plan per scene. **Supervisory** Astra could change the movement request, speed and fingers, but could not send a target position. A comparison between the two measures the complete control systems. To isolate the effect of adding a supervisor, compare rows 3 and 4 within each VLA. In the [contact log](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/contact.csv), a blank means the earlier milestone was never reached.

**Did supervision make things better?** Versal‑16B made one level lift with tracking and four with supervision. Versal‑9B went from one to zero. π0.5 stayed at five. There were no clean supervised deliveries, and only three of the six π0.5 runs received guidance. A six-scene comparison cannot settle which model is generally better.

## What to test next

Measure whether the gripper still holds the item after the first lift. Before moving sideways, require fresh evidence that the object follows the hand. If it slips, try stopping and reacquiring it. Keep that check local. Let the planner set a goal that lasts longer than a camera round trip. Test on new starts after freezing the controller settings, then repeat each start to estimate how often a result changes.

The new 78 attempts use the same six scenes as the [earlier moving test](moving.md). These scenes influenced our design. Generalization to unseen starts and real robots remains open.

[Technical record](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/tracking/README.md) · [Every trial](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/trials.csv) · [All matched changes](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/pairs.csv) · [Actions](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/actions.json) · [Recorded images](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/tracking/results/observations.zip)
