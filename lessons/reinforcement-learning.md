[Field guide](../README.md) · [Earlier bowl trials](bowl-lab.md) · [Mac exercise](superdex.md)

# How can a robot learn from a missed bowl?

In our first trial with Astra, the hand lifted the bowl **11.29 cm**. When time ran out, the bowl was still **11.52 cm sideways** from the plate center. We recorded a failure. Did that make the next attempt smarter?

**No.** The model’s learned settings stayed fixed. We used the result to evaluate it. Reinforcement learning (RL) would use the outcome to update how the robot chooses its next movements during training.

## What gives the robot feedback?

| Teaching method | At the rim | What changes? |
| --- | --- | --- |
| Imitation learning | A recording shows a skilled operator closing the fingers. A model predicts the next commands. | Training adjusts the model so its commands resemble the recordings. |
| Live supervision | Astra sees a fresh view and can ask Versal to keep holding the bowl. | The next instruction or grip rule changes. The trained weights stay the same in our run. |
| Reinforcement learning | The learner tries closing. The simulator calculates contact and the task scores the outcome. | Training favors choices that lead to more total reward across attempts. |

[Kratik’s Inkling](https://huggingface.co/kratikl/Inkling-MuJoCo/blob/main/METHODOLOGY.md) learned from 1,604 demonstrations across 40 tasks. [Our Versal-9B adapter](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/TUNING.md) learned from 41 bowl demonstrations. Both used imitation for that training. A camera can change the next move without changing how the model learned.

A **policy** chooses a move. A **simulation** calculates what happens. A **reward** is a number assigned to the result. A **learning algorithm** updates the policy using experience. A vision-language-action model can start with imitation and later improve through RL. No extra supervisor is required.

## How can the last move teach the first?

Suppose the only reward is 1 for placing the bowl. Reaching, gripping, lifting and carrying each earn 0. A learner can keep a table estimating the future payoff of each choice. After one successful placement, the position just above the plate becomes valuable. Next time, the learner can give credit to carrying the bowl there. More visits spread that credit back toward the grasp. This is the intuition behind [Q-learning](https://gymnasium.farama.org/tutorials/training_agents/frozenlake_q_learning/).

Open the downloaded [interactive edition](../index.html), select **RL lab**, then **Try the learning experiment**. The five-stage game trains 100 little policies in each group. A wrong move ends the attempt. Each stage offers three moves. From a full start, pure guessing has a 1 in 243 chance of reaching the goal. From right over the plate, it’s 1 in 3.

| Training decisions per learner | Always start at the beginning | Mix full and partial starts |
|---:|---:|---:|
| 25 | 0 / 100 | 0 / 100 |
| 100 | 5 / 100 | 68 / 100 |
| 250 | 23 / 100 | 100 / 100 |
| 1,000 | 91 / 100 | 100 / 100 |

These are reproducible **toy results** for seeds 1–100 from [the included program](../src/practice.js). Each final test begins at the first stage with exploration off and counts ties as undecided. The mixed group has a 50% chance of starting from the beginning, otherwise it starts at one of the four later stages. Both groups use the same number of actions. No robot, cameras or physics run in this exercise.

Run the calculations offline with Node from the guide repository.

```sh
node -e 'const run = require("./src/practice.js"); for (const n of [25,100,250,1000]) console.log(run(n))'
```

## What could we try in MuJoCo?

1. **Isolate carrying.** In fresh training layouts save a valid grasp with a small lift. Restore velocities, joints and controller state, or replay the commands leading there. Check for stability. A photo cannot restore these conditions.
2. **Train a small policy.** Give it the relative positions of the hand, bowl and plate, velocities and gripper opening. Let it choose small hand movements and grip commands. [PPO](https://spinningup.openai.com/en/latest/algorithms/ppo.html) can use batches of practice to update its decisions. Reward placement once. Use lift and drift as diagnostic measures.
3. **Compare how practice begins.** Train identical policies with either full starts only or half full starts and half near-rim, lifted or above-plate starts. Match the number of commands and random seeds. Track the time needed to generate valid starting poses.
4. **Freeze and test.** Use [our LIBERO task](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/bowl.py) from full starts with the 220-step limit. Keep all official states out of training. Use 0–2 for familiar checks and reserve 3–49 for final evaluation. Score the carry-only test separately.

This is a proposed study. Exact simulator positions are extra information. For a fair comparison against camera-based VLAs, match the observations as well as the robot and the test. Testing our existing four-versus-eight movement plan is still a separate experiment.

## Why does Pranay’s demo look different?

[Pranay’s demo](https://x.com/pthangeda_/status/2136898112086016357) uses a simulated Wuji hand on a YAM arm. He reports two hours on a 5090 with Newton and [credits SuperDex for the hand asset](https://x.com/pthangeda_/status/2136903414504210537). He confirms [simulation only](https://x.com/pthangeda_/status/2136908017274605568). His thread leaves the renderer, training algorithm, exact observations and success rate unspecified.

**First, change only what the viewer sees.** The images below show our Inkling replay, trial 0, step 65. The bowl has risen 9.19 cm. A separate spectator camera captures the same hand and bowl pose both times.

| MuJoCo observer view | Blender studio rendering |
|---|---|
| ![Original MuJoCo view](../media/raw.jpg) | ![Blender view of the recorded lift](../media/studio.jpg) |

[Rebuild the stills and export the contacts](../tools/studio/README.md). The Blender scene adds four soft lights, wood grain, reflections and depth of field. For video, record all poses and use 20 frames per simulated second. Keep the original cameras for decisions. The guide’s still comparison changes only presentation.

**Next, inspect contact.** The [seven projected points](../data/contacts.json) show where the finger pads met the bowl. They cannot tell us the force. Pranay describes [occasional hydroelastic contact](https://x.com/pthangeda_/status/2136901760925016330), which estimates pressure over a contact patch. Switching engines, adjusting friction or changing collision geometry can change the outcome. Measure those separately.

## Reading the papers in the thread

- [OmniReset](https://omnireset.github.io/) explores many plausible contact situations. Our bowl version would vary the grasp and lift at the start of practice.
- [Success-Guided Sampling](https://sgs-rl.github.io/) changes the mix as the learner improves. Our simple game keeps it fixed.
- [AlphaNIST](https://alpha-nist.github.io/) reports 98.2% training success across 20 assembly tasks. That result belongs to the paper’s training distribution. It does not score Pranay’s video.
- [Blind Precise Assembly](https://younghyopark.me/blind-proprioceptive-assembly/) investigates what the robot can learn from its own joint movements and previous actions.

**Dense resets** give the robot many places to start. **Dense rewards** give it many opportunities to score. We can change either independently.

[Try SuperDex Lab on a Mac →](superdex.md) Start with Reach to study the approach, then cube lifting and Wuji reorientation. Keep those scores separate from the bowl benchmark.
