# Physical AI field guide

How does a robot go from “put the bowl on the plate” to moving its fingers? Follow the camera view, the model’s choice, the arm movement and the simulator’s verdict.

**[Compare VLA and RUA](lessons/paired.md)** · **[Learn reinforcement learning with the bowl](lessons/reinforcement-learning.md)** · [Read the 59-page guide](robot-models.pdf) · [Get the interactive edition](index.html) · [See the 39-second replay](media/comparison.mp4)

## Does a planner help the same robot?

Start on **pages 27–28**. Compare a robot acting alone with the same robot taking advice from GPT-6.3 Astra. Read the [matched results](lessons/paired.md), watch the [drawer and bottle trials](media/libero-trials.mp4) or follow the [café transfers](media/cafe-trials.mp4). Each row in a video is one starting scene. Read across it to compare the decisions.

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

- **In GitHub**, open the [paired trials](lessons/paired.md) or start on page 27 of the [PDF](robot-models.pdf).
- **For the interactive version**, open [index.html](index.html), choose **Download raw file**, then open the saved file in a browser. GitHub’s file preview does not run the controls. The video, charts and lesson data are embedded. Only external references require internet access.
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
| **27–28** | **What changed when Astra supervised Versal-9B or π0.5? Did training help in the café?** |
| 29–38 | How do Qwen, π0.5, π1, Versal-9B, Versal-16B and Inkling fit together? |
| 39–44 | How do world models and world action models differ? What do Figure and other teams use? |
| 45–52 | Which results can we compare across the Astra, Voyager and robot experiments? |
| 53–57 | What does TypeSafe’s Jev check, and when might that help? |
| 58–59 | What should we test next? Where can we check the evidence? |

## Evidence and sources

The illustrated desk is a teaching example. The bowl lab uses recorded measurements from LIBERO Spatial task 0, trials 0–2. The proposed comparison of four versus eight movements per plan is still open.

- [Bowl measurements and height traces](data/audit.json) and [Inkling reference records](data/reference.json)
- [Kratik’s training and evaluation method](https://huggingface.co/kratikl/Inkling-MuJoCo/blob/main/METHODOLOGY.md) and [published actions](https://huggingface.co/datasets/kratikl/Inkling-MuJoCo/tree/26348aa682bbb4405d0c9ea7b0a214d162774ceb/evaluation/official)
- [Our six live trials](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/LIVE.md) and [timing investigation](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/APPROACH.md) in the separate private experiment repository
- [π1 training diagram](diagrams/pi1-architecture.png), [editable SVG](diagrams/pi1-architecture.svg) and [π1 on the robot](diagrams/pi1-on-robot.png)

## Edit and rebuild

The earlier chapters live in [the base guide](src/guide-base.html). Edit the bowl trials in [bowl.html](src/bowl.html), [bowl.css](src/bowl.css) and [bowl.js](src/bowl.js). The practice chapter uses [rl.html](src/rl.html), [rl.css](src/rl.css), [rl.js](src/rl.js) and the [small Q-learning simulator](src/practice.js). Run `node tools/test-practice.cjs` to check the printed results. The comparison pages use [paired.json](data/paired.json) and the files starting with `paired` in [src](src). Keep the GitHub lessons in sync when measurements change.

Run `python3 build.py` from this folder to rebuild `index.html` using only the Python standard library. Open the result, check the three trials, then use **Print / PDF** with A4 paper, background graphics enabled and browser headers and footers disabled. With Chrome and the Node package `playwright` installed, `node tools/print.cjs` also regenerates `robot-models.pdf`.

Reading and rebuilding the guide require no model downloads, GPU time or Hugging Face credits.
