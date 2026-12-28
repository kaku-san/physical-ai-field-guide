# Who chose the grip?

**GPT‑6.3 Astra chose its own grasp and motion in B. It finished 6 of 6 transfers.** We supplied the simulated arm, calibrated cameras, a goal and a controller that moves the hand between requested poses. The test agent supplied the poses, timing and finger decisions. A separate fixed routine finished 4 of 6.

[Watch all four together](../media/challenge.mp4) · [24 scored attempts](../data/challenge/scores.csv) · [Grip coordinates](../data/challenge/grips.csv) · [Astra’s decisions](../data/challenge/decisions.json) · [How the previous 6/6 worked](#the-earlier-six)

![The two bottle heights at 7.1 simulated seconds. Fixed geometry leaves them on the starting table, while direct Astra lifts both.](../media/challenge.jpg)

## 1. Same arm, different controls

Each scene began with one object on the tan table. The job was to lift it over the gap, place it upright on the blue table and let go. Each controller had **one attempt per scene**. Bottles play first. The cups start at **13.5 seconds** in the video.

| Controller | Who picked the arm motion? | Both fingers touched | Lifted | Bottles clean | Cups clean | Total clean | Beads lost |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A · Fixed geometry | Program with a depth measurement | 5 | 4 | 1/3 | 3/3 | **4/6** | 0/84 |
| B · Astra direct | Fresh agent using measured 3D points | 6 | 6 | 3/3 | 3/3 | **6/6** | 0/84 |
| C · π0.5-LIBERO | The unchanged robot model | 5 | 5 | 0/3 | 1/3 | **1/6** | 18/84 |
| D · π0.5 + Astra | Same robot model, second agent supervising | 4 | 4 | 0/3 | 0/3 | **0/6** | 17/84 |

A grasp means both fingers touched in the same simulation step. This can happen without the object staying in the hand. Every setup lifted all three cups at least once. All recorded bead loss came from the coral cup. The beads are a simple spill test. They cannot reproduce coffee splashing.

### What happened in each scene?

| Object | A · Fixed | B · Direct | C · π0.5 | D · Supervised |
| --- | --- | --- | --- | --- |
| B0 · Short amber bottle | Missed the grip | Clean | Lifted, tipped | Still raised at timeout |
| B1 · Tall blue bottle | Touched, no lift | Clean | Fell off table | Fell off table |
| B2 · Wide plum bottle | Clean | Clean | Still raised at timeout | No two-finger grasp |
| C0 · Coral cup | Clean | Clean | Lost 18 beads | Lost 17 beads |
| C1 · Jade cup | Clean | Clean | Clean | Ended on starting table |
| C2 · Ivory cup | Clean | Clean | Still raised at timeout | Still raised at timeout |

## 2. Did we give Astra the coordinates?

We gave **a measuring tool**. At every pixel in the main camera, the agent could read the visible surface’s position in millimeters. A second camera looked out from the wrist. The robot reported its hand position, orientation, finger gap and change in wrist force. The simulator withheld object identities beyond the task description, exact object poses, mass and scores. The agent could see all active scenes together and use Python for measurements.

**We did not provide B with a center finder, a saved path, a pickup function, a target grip height, a closing step or a demonstration.** The direct agent decided how many steps to spend before looking again. Both agents began in fresh contexts with instructions to use only their own observation folders. This was an instruction boundary in a shared workspace. It was not a separate security sandbox.

### Follow the short bottle through four live decisions

| Camera review | What Astra sent next |
| --- | --- |
| [Start](../data/challenge/sheet-00.png) | It chose a point over the bottle at x = −113, y = −229.5 mm. It approached with open fingers and aimed down to 91 mm. |
| [After step 57](../data/challenge/sheet-01.png) | It adjusted the target to **(−113, −230.5, 101) mm**, allowed eight steps for the hand to move, then started closing at step **66**. The fingers were 98.2 mm above the table just before closing. |
| [After step 82](../data/challenge/sheet-02.png) | It kept the fingers closed and raised the hand toward 146 mm. It crossed the gap with the hand aiming as high as 158 mm, moving toward x = −3, y = 172 mm. |
| [After step 181](../data/challenge/sheet-03.png) | It lowered the hand, requested release at step **211** and withdrew. At step 226 the bottle had stayed settled long enough to pass. |

The fixed routine targeted 135 mm above the table for **every** bottle. The short bottle was only 119 mm tall. The first close command arrived with the hand at 136.1 mm and it never made a two-finger grasp. The tall bottle was 198 mm tall. That same routine touched it but raised it only 5.1 mm.

| Object | Fixed target height | Astra’s target at close | Actual hand just before closing | First close | Release |
| --- | ---: | ---: | ---: | ---: | ---: |
| Short bottle | 135 mm | 101 mm | 98.2 mm | 66 | 211 |
| Tall bottle | 135 mm | 175 mm | 177.1 mm | 59 | 212 |
| Wide bottle | 135 mm | 136 mm | 133.5 mm | 54 | 202 |
| Coral cup | 50 mm | 62 mm | 69.7 mm | 76 | 216 |
| Jade cup | 50 mm | 69 mm | 76.3 mm | 68 | 211 |
| Ivory cup | 50 mm | 59 mm | 66.8 mm | 80 | 218 |

A target is where the agent asks the hand to go. The hand may lag or hit resistance. The generic controller checked the actual hand pose every step and translated the requested movement into bounded robot commands. B used the default downward orientation throughout. All the timing and position choices in this table came from its live submissions. A always requested close at 69 and release at 210.

## 3. Why did adding a supervisor fail?

**Look at the jade cup in the middle row of the second clip.** The supervisor could ask the fingers to open or close, change the text prompt and scale the arm speed. It could not tell π0.5 to put the hand at a precise coordinate. The robot model still picked the direction of travel.

| Jade cup | C · π0.5 solo | D · π0.5 + Astra |
| --- | ---: | ---: |
| First request to close | Step 30 | Step 53 |
| First simultaneous finger contact | 86 | 119 |
| First lift above 25 mm | 89 | 201 |
| Peak height of cup base | 19.51 cm | 6.21 cm |
| End | Settled on blue at 229 | Back on tan at 240 |

In D, Astra held the fingers open through step 52. At step 31 the VLA proposed closing, and the simulator received an open command. At the next stages the supervisor repeatedly changed the grip. Across all six starts it reversed the direction of **225** proposed finger commands. Solo and supervised paths diverged as early as the first arm command because the supervisor also changed the movement scale. This comparison measures all those decisions together. It cannot tell us that one override caused the loss.

**Was the VLA necessary?** Direct control was enough for these six stationary scenes. The simulator waited while Astra planned. Across the batch, the four direct reviews took about 100 seconds of waiting. The arm had at most 12 seconds of simulated motion per attempt. A VLA can update its motion from a fresh camera view every few commands. A moving object or a strict wall-clock deadline would test whether that matters. We did not run those tests here.

## 4. What the benchmark measures

- **Shared conditions.** Same simulated Franka Panda, two-finger gripper, controller, cameras, starts, physics and scoring. The two initial color views matched byte for byte across all four setups for each scene. We changed starting position, height, width, color and mass together across the six scenes. The targets stayed still until contacted.
- **Different information and controls.** A used calibrated depth to fit a circle on the source table, then followed fixed instructions. B and the supervisor in D could measure depth. π0.5 received two color views, the prompt and robot state. B could request precise hand poses. Comparing B against C changes both the sensors and the controls. C versus D is the closer test of supervision.
- **Model settings.** No training on these scenes. C and D used identical [OpenPI code](https://github.com/Physical-Intelligence/openpi/tree/215abfb217dbac7d5f1273282331b9b1866c0479) and the same π0.5 checkpoint already fine-tuned for LIBERO. The policy predicted ten commands and used up to four before looking again. We matched random seeds by scene and update. The first ten proposed commands were identical for each pair.
- **Scoring.** Up to 240 commands at 20 per simulated second. Both fingers must touch together, followed by a rise above 25 mm with finger contact. The released object must be on the destination surface, inside the landing area, under 10° tilt and moving less than 1.5 mm per step for ten consecutive steps. A tilt above 45°, a fall more than 35 mm below the worktop or a bead crossing the scoring boundary disqualifies the transfer. All cups use one common bead boundary. This is a simplified proxy.
- **Audit.** All 24 command replays reproduced the scores and 2,760 original frames before video encoding. Running the pose controller from the four direct decision packets alone reproduced all 1,367 B commands byte for byte. We verified both agents’ observation references and checked the raw π0.5 predictions against the GPU responses. Replays count as checks, never extra successes.
- **Compute.** One Hugging Face L40S worker ran for 381 seconds at $1.80/hour, about **$0.19** of GPU time. Local simulation and agent time are outside that estimate. The worker shared one identical initial response between C and D. No separate paid model API call was made.

## The earlier six

The previous “Astra + waypoints” 6/6 used measured starting coordinates with a familiar plan. The planning session had already seen successful task code. A reconstruction using just the first depth image, a circle fit and one schedule matches **all 93 recorded waypoints**. The x position stayed fixed, the hand rose by 78 mm, and the fingers closed at step 69 and opened at 210. That result did not establish that Astra could invent a new grasp. We ran B to answer that question.

The earlier **specialist routine** was a separate control. It learned to shift a trajectory from the first image using 24 scripted demonstrations. It closed on 68 and opened on 211. A in the new test is a programmed depth routine based on the earlier waypoint schedule. It searches a wider area and adds a final bottle withdrawal. The specialist and Versal were tested on the original starts only.

| Original six starts | Clean bottles | Clean cups | Total |
| --- | ---: | ---: | ---: |
| Versal‑9B, stock | 0/3 | 0/3 | 0/6 |
| Versal‑9B, café tuned | 0/3 | 0/3 | 0/6 |
| Tuned Versal + Astra | 0/3 | 0/3 | 0/6 |
| π0.5-LIBERO | 0/3 | 1/3 | 1/6 |
| π0.5-LIBERO + Astra | 0/3 | 1/3 | 1/6 |
| Astra + depth, familiar schedule | 3/3 | 3/3 | 6/6 |
| Learned specialist routine | 3/3 | 3/3 | 6/6 |

In the original cup trial 0, supervision reduced lost beads from 15 to zero. The supervised cup settled for 9 of the 10 required steps. We kept it as a miss. Those six earlier scenes were a different test with different objects, starts and review timing.

[Original seven-column video](../media/original-seven.mp4) · [Original 42 records](../data/challenge/original/trials.csv) · [Original camera decisions](../data/challenge/original/reviews.json) · [Reconstruction](../data/challenge/original/reconstruction.json) · [Nine-step near miss](../data/challenge/original/cup-0-settling.json)

## Inspect the evidence

[Summary](../data/challenge/summary.csv) · [Scores](../data/challenge/scores.csv) · [Fixed waypoints](../data/challenge/fixed.json) · [Agent submissions](../data/challenge/decisions.json) · [Policy and overrides](../data/challenge/policy.json) · [Commands and measurements](../data/challenge/commands.npz) · [Audit](../data/challenge/audit.json) · [Raw camera archive](https://huggingface.co/kakusanjain/robot-manipulation-bench/resolve/main/four/results/observations.zip) · [Source and replay instructions](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/four/REPLAY.md)


Run `python3 tools/check-challenge.py` in this GitHub repository with NumPy installed to verify the trace package offline. The full raw observation archive and simulator scripts are on Hugging Face.
