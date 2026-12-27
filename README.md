# Physical AI field guide

How does a robot go from “put the bowl on the plate” to moving its fingers? Follow the camera view, the model’s choice, the arm movement and the simulator’s verdict.

**[Start with the bowl lab](lessons/bowl-lab.md)** · [Read the 49-page guide](robot-models.pdf) · [Get the interactive edition](index.html) · [See the 39-second replay](media/comparison.mp4)

## One task, three attempts at the same moment

![Trial 0 at step 40. Inkling’s fingers have reached the bowl. Both Versal hands are still above it.](media/step40.jpg)

In this scene, Inkling asked the fingers to close at step **40**. Our fine-tuned Versal-9B asked at **103**. Where did those extra 63 steps go? **56 passed before the hand came within 8 cm of the bowl center.** Check the [hand paths](media/height.png) and try to explain what would happen if we forced the fingers to close earlier.

The left panel replays Kratik Lodha’s published actions. We ran the other two policies live in simulation, first with Versal alone and then with GPT-6.3 Astra reviewing the scene at five checkpoints. Across three matched starting positions, the replay placed all three bowls. Both live setups finished with zero placements. These three starts help locate the delay. They tell us little about performance on other tasks.

## How to use the guide

- **In GitHub**, open the [bowl lesson](lessons/bowl-lab.md) or the [PDF](robot-models.pdf). The new chapter starts on page 15.
- **For the interactive version**, open [index.html](index.html), choose **Download raw file**, then open the saved file in a browser. GitHub’s file preview does not run the controls. The video, charts and lesson data are embedded. Only external references require internet access.
- **For a first pass**, click **Open the bowl lab**. Start with trial 0. Compare **Step 40**, **Versal closes** and **Final position**. Scroll down to inspect the hand heights and Astra’s decisions. The final question asks what to measure in the next experiment.

| PDF pages | Question |
| --- | --- |
| 1–2 | Who decides what happens on the desk? |
| 3–7 | How do the 11 layers of a robot work together? |
| 8–14 | How did Kratik train Inkling and test it in simulation? |
| **15–18** | **Why did Versal close late, and what did supervision change?** |
| 19–28 | How do Qwen, π0.5, π1, Versal-9B, Versal-16B and Inkling fit together? |
| 29–34 | How do world models and world action models differ? What do Figure and other teams use? |
| 35–42 | Which results can we compare across the Astra, Voyager and robot experiments? |
| 43–47 | What does TypeSafe’s Jev check, and when might that help? |
| 48–49 | What should we test next? Where can we check the evidence? |

## Evidence and sources

The illustrated desk is a teaching example. The bowl lab uses recorded measurements from LIBERO Spatial task 0, trials 0–2. The proposed comparison of four versus eight movements per plan is still open.

- [Bowl measurements and height traces](data/audit.json) and [Inkling reference records](data/reference.json)
- [Kratik’s training and evaluation method](https://huggingface.co/kratikl/Inkling-MuJoCo/blob/main/METHODOLOGY.md) and [published actions](https://huggingface.co/datasets/kratikl/Inkling-MuJoCo/tree/26348aa682bbb4405d0c9ea7b0a214d162774ceb/evaluation/official)
- [Our six live trials](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/LIVE.md) and [timing investigation](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/APPROACH.md) in the separate private experiment repository
- [π1 training diagram](diagrams/pi1-architecture.png), [editable SVG](diagrams/pi1-architecture.svg) and [π1 on the robot](diagrams/pi1-on-robot.png)

## Edit and rebuild

The earlier chapters live in [the base guide](src/guide-base.html). Edit the new chapter in [bowl.html](src/bowl.html), [bowl.css](src/bowl.css) and [bowl.js](src/bowl.js). Keep the short [GitHub lesson](lessons/bowl-lab.md) in sync when the results change.

Run `python3 build.py` from this folder to rebuild `index.html` using only the Python standard library. Open the result, check the three trials, then use **Print / PDF** with A4 paper, background graphics enabled and browser headers and footers disabled. With Chrome and the Node package `playwright` installed, `node tools/print.cjs` also regenerates `robot-models.pdf`.

Reading and rebuilding the guide require no model downloads, GPU time or Hugging Face credits.
