# When the table moves

**[Follow-up experiment · timing and local tracking](tracking.md)** compares the same moving starts under five configurations. This page preserves the earlier results. For the original 16B camera interface, use the [archived worker](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/979eb8e58c7b3f5efbbb2ae59145788e75b86d04/benchmark/worker.py).

## Moving objects · 12 seconds to make a clean transfer

**Direct GPT‑6.3 Astra placed two cups by 12 seconds and all three by 20 seconds. Only the ivory cup passed the clean test.** The coral cup tipped too far. The jade cup lost one bead. None of the bottles reached the blue table under direct control.

**Did supervision help?** The five VLA setups scored 0/30 clean transfers alone and 0/30 with Astra assigned. The robot received live guidance in 27 of those 30 attempts. No instruction reached the arm on the three Versal‑4B bottle trials. We kept those attempts in the score because the clock never stopped. The 20-second measurements appear beside the first score. Each controller faced the same six starts, with no pauses for decisions.

[Watch all five solo vs supervised pairs](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/pairs.mp4) · [Original four + specialized routine](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/four.mp4) · [Five VLAs alone](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/solo.mp4) · [Same VLAs with Astra](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/supervised.mp4)

[![Five attempts in each row, with the three cups at nine seconds](../media/moving/cover.jpg)](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/four.mp4)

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

[Back to the guide](../README.md) · [Download per-attempt scores](../data/moving/scores.csv) · [Read the full protocol](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/README.md) · [Inspect the timing log](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/guidance.csv)

## Does live supervision improve the same VLA?

In the [side-by-side replay](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/pairs.mp4), the short, tall and wide bottles start at 0, 21 and 42 seconds. The coral, jade and ivory cups start at 63, 84 and 105 seconds. Each arrow below reads **solo → supervised**. Grasp, lift and clean results are counts out of six. Lost beads are counts out of 84. Finger overrides count individual control steps when the gripper command changed sign. A sustained override can affect many steps.

| VLA | Clean at 12 s | Clean at 20 s | Lifts at 20 s | Lost at 20 s | Guided trials | Astra commands | Finger overrides |
|---|---:|---:|---:|---:|---:|---:|---:|
| π0.5-LIBERO | 0 → 0 | 0 → 0 | 4 → 2 | 83 → 78 | 6/6 | 15 | 68 |
| Versal-9B | 0 → 0 | 0 → 0 | 2 → 2 | 48 → 14 | 6/6 | 22 | 392 |
| Tuned Versal-9B | 0 → 0 | 0 → 0 | 0 → 2 | 44 → 35 | 6/6 | 19 | 163 |
| Versal-16B | 0 → 0 | 0 → 0 | 2 → 1 | 48 → 78 | 6/6 | 18 | 396 |
| Versal-4B | 0 → 0 | 0 → 0 | 3 → 3 | 38 → 46 | 3/6 | 8 | 112 |

At 12 seconds, the five VLA setups scored 0/30 clean transfers alone and 0/30 with Astra assigned. The robot received live guidance in 27 of those 30 attempts. No instruction reached the arm on the three Versal‑4B bottle trials. We kept those attempts in the score because the clock never stopped. The extended 20-second score was the same.

An Astra command reached the controller before the first deadline in **27 of 30 supervised trials**. Of 82 applied supervisor commands, 81 led to at least one new VLA sequence that reached the controller before that trial ended. An earlier instruction can be superseded before a new sequence is ready. Finger overrides and motion scales can act before the next prediction. No packet was submitted on the first two 4B bottles. The relay rejected all three updates to the third as late or invalid. Restricting the comparison to the 27 pairs with delivered guidance leaves zero placements on both sides.

Losses depend on whether the robot even lifted the cup. By 20 seconds the stock 9B arm running alone had lost 48 beads, against 14 with supervision. Neither version placed a cup. In the 16B pair the loss count moved in the other direction, from 48 to 78. These small samples give us no consistent evidence of spill prevention.

## How fast did each system respond?

| Controller | First motion command | First Astra command | VLA prediction |
|---|---:|---:|---:|
| Astra direct | 6.23 s | 6.21 s | — |
| π0.5-LIBERO | 0.10 s | — | 68 ms |
| π0.5 + Astra | 0.10 s | 2.87 s | 68 ms |
| Versal-9B | 2.00 s | — | 1,995 ms |
| Versal-9B + Astra | 2.05 s | 2.79 s | 2,002 ms |
| Tuned Versal-9B | 2.05 s | — | 2,021 ms |
| Tuned 9B + Astra | 2.05 s | 2.91 s | 2,031 ms |
| Versal-16B | 2.00 s | — | 1,976 ms |
| Versal-16B + Astra | 2.00 s | 3.41 s | 1,968 ms |
| Versal-4B | 2.00 s | — | 1,992 ms |
| Versal-4B + Astra | 2.03 s | 3.81 s | 1,996 ms |

The first two columns are medians across trials in which that signal arrived. First motion means the first available arm command. First Astra means receipt of a packet on the GPU host, including remote interaction time. The last column is the median time for a VLA prediction used during a trial, including the local model process and file exchange. The arm may be executing an older sequence while the model computes. These numbers describe this deployment.

We checked 29,039 control steps. 0 started more than one 50 ms period late. The largest start delay was 44.49 ms. All 13 controllers shared the same initial camera hash within each of the six scenes. The cameras change after movement begins. There were 90 applied direct and supervisor decisions with associated image packets. The [relay log](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/transmission.csv) records 4 additional packets that did not affect a trial.

## What did Astra actually do?

In **B**, we supplied two cameras, depth measurements, a goal and a way to send timed hand poses. The fresh agent wrote [its own camera and waypoint helper](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/agents/pilot.py) during the experiment. It grouped visible points, chose grasp and destination targets, specified when to open and close, and sometimes sent a new plan. The helper reused a sequence of approach, close, lift, carry, lower, release and retract steps with common durations. The controller interpolated between targets.

That distinction matters. A human did not supply an object location or a previous successful transfer. The agent did write code with reusable timing. It sent eight plans across six attempts, including two revisions. It was planning in bursts while the controller kept executing at 20 Hz. It did not issue a fresh pose at every tick.

In **D, F, H, J and M**, a separate agent received live sensor updates and could send a new instruction, change finger behavior or reduce the motion scale. Only the VLA could choose the arm direction. An instruction could reach the simulator immediately, then wait for a policy prediction. If an earlier prediction was still running, the robot continued executing available commands.

### How can live guidance arrive too late?

On the short bottle with stock Versal‑9B, the robot sent a camera view to the VLA at 4.10 s. The first Astra instruction reached the simulator at 4.14 s. That prediction was already in flight. The VLA took the next view at 6.15 s, and its first motion based on the new text became available at 8.20 s. The supervisor sent a second instruction at 6.77 s. By the time the arm started using the first instruction, the agent had already revised it.

An explicit command to open the fingers takes a different path. It applies at the next control step without waiting for the VLA. The [guidance log](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/guidance.csv) separates these two events. This example explains why a supervisor can be active and still fail to correct a moving target.

### Three moments worth replaying

| Trial | What the log shows | What to look for |
|---|---|---|
| Short bottle · direct | First plan at 5.95 s. Close command at 7.10 s. The horizontal gap after that step was 80.5 mm. | The hand closed roughly a bottle width away. The log alone cannot distinguish a poor position estimate from a stale one. |
| Ivory cup · direct | First plan at 5.83 s. Placement after 219 steps, about 10.95 simulated seconds. Peak tilt was 7.91°. | The cup stays upright and keeps all 28 beads. |
| Jade cup · direct | A second plan arrived at 13.41 s. Placement came at step 372. One bead left the cup. | The second try changes the placement count at 20 seconds. The clean score stays the same. |

Two harder cases show why the score matters. With direct Astra, the coral cup reached the table with all 28 beads but tipped 56.93° on the way. With supervised π0.5, the wide bottle received a close override at about 2.53 seconds. It changed 39 finger commands but the bottle fell. A plan can affect the hand and still miss the goal.

The earlier 9B adapter changed timing without solving the first bottle. The stock model first closed at step 50 with a 231 mm horizontal gap. The tuned version first closed at step 181 with a 101 mm gap. The supervised tuned version first closed at step 179 with a 125 mm gap. Moving closer still left the hand too far away to secure the bottle.

## How much did movement change the fixed routine?

We ran [a separate local control](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/diagnostic.py) with the same arm, controller A, new table geometry and new contact settings. We turned only the table drive off and on. The starting images were identical within each pair. These twelve checks are outside the main benchmark.

| Fixed routine in the local simulator | Median horizontal gap at first close | Lifts | Clean transfers |
|---|---:|---:|---:|
| Table stopped | 7.7 mm | 3/6 | 0/6 |
| Table moving | 26.2 mm | 0/6 | 0/6 |

Movement made the initial alignment worse in this check. The stopped table also exposed trouble carrying the load. The earlier stationary benchmark used different physics settings and scored 4/6. We cannot attribute that whole difference to motion. The practical next test would compare the contact settings with the table stopped, before training on motion. [Control scores](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/motion-control.csv) · [Recorded control commands](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/results/motion-control.npz)

## What would we change next?

Use the same moving scenes and keep the supervisor’s job simple. Let it choose the object and specify that the cup must stay upright. Give a fast controller the job of estimating motion between camera frames and updating the hand target until the fingers make contact. Test that controller both with and without the supervisor. Score the distance at finger closure first, then the share of grasps that become stable lifts and clean placements. This is a proposed test. None of these trials used a supplied tracking skill.


## Run history

The first Hugging Face worker finished 30 trials. A missing CUDA device index prevented Versal from loading. A second worker with the same GPU type used the corrected index and completed the remaining 48 trials. Setup failures carry no task score. The [raw data and scripts](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/moving/README.md) document the two jobs, camera conventions and model revisions.

Estimated GPU use was **$1.45** across both jobs at $2.75 per hour, using the platform’s start and finish timestamps. This includes setup and the failed loader. No separate paid Astra API was used.
