[Field guide](../README.md) · [Our bowl trials](bowl-lab.md)

# Can we teach a hand to reach on a Mac?

**Start with Reach.** In our first bowl trial, 56 of the 63 extra steps passed before Versal got close to the bowl. Reach isolates that part of the job. The robot gets a target and practices moving its gripper toward it. One attempt is an *episode*. The [Reach test](https://projectsuperdex.com/lab/docs/lab/getting_started/) counts a win if the gripper gets within 5 cm of the target at any point. A bowl placement still requires grasping, carrying and releasing.

This is a proposed local exercise. I checked the commands against the v1.2.0 documentation. I have not run them on this Mac.

## 1. Set up a separate workspace

Use an Apple Silicon Mac running [macOS 14 or newer](https://pypi.org/project/superdex-lab/), Git and standard, GIL-enabled [CPython 3.12 or newer](https://github.com/facebookresearch/project_superdex#requirements). These commands assume Python 3.12. The [release](https://github.com/facebookresearch/project_superdex/releases/tag/v1.2.0) supplies the matching robot assets and task files separately from the Python packages.

```sh
git clone --branch v1.2.0 https://github.com/facebookresearch/project_superdex.git
cd project_superdex
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install superdex-lab==1.2.0 superdex-learning==1.2.0
```

## 2. Try five small updates on the CPU

The lab file describes the task. The learning file tells PPO, a reinforcement learning algorithm, how to update the rule that chooses each move. Each update uses a batch of practice movements. These [training options](https://projectsuperdex.com/lab/docs/lab/training/) use 32 virtual robots and four CPU threads. Keep the same terminal open.

```sh
LAB=assets/tasks/reach/reach_fr3_2f85_industrial.superdex_lab
LEARN=assets/tasks/reach/reach.ppo.superdex_learn
superdex-train --lab "$LAB" --learn "$LEARN" --device cpu \
  --iterations 5 --num_envs 32 --threads 4 --seed 1 --log_dir runs/reach_check
tail -n 1 runs/reach_check/log.jsonl
```

This check performs real updates. Look for completed iterations and a saved checkpoint. Five updates are too few to judge skill. For a longer trial, increase `--iterations` to 1500 in the same command. That sets the total, including earlier updates in this directory. Use a fresh directory for an independent run.

## 3. Measure the result or try a pretrained policy

For a quick score with the latest saved checkpoint, use the trainer’s [evaluation mode](https://projectsuperdex.com/lab/docs/lab/training/).

```sh
superdex-train --lab "$LAB" --learn "$LEARN" --device cpu \
  --iterations 5 --num_envs 32 --threads 4 --seed 1 --log_dir runs/reach_check --eval_only
cat runs/reach_check/eval.json
```

For scores by episode or the pretrained shortcut, build the [separate evaluator](https://projectsuperdex.com/lab/docs/lab/getting_started/) once. It needs CMake 3.26+, Ninja, [Xcode 26 or newer Command Line Tools](https://github.com/facebookresearch/project_superdex#requirements) and internet access during setup.

```sh
cmake -S . -B build -G Ninja -DSUPERDEX_BUILD_LAB=ON \
  -DMOCHI_USE_PYBIND=OFF -DMOCHI_BUILD_DEBUGGER=OFF
cmake --build build --target superdex_eval
```

**Skip training** by extracting the policy ZIP from the [v1.2.0 release](https://github.com/facebookresearch/project_superdex/releases/tag/v1.2.0). From the repository root, replace the example path with the folder containing `try_policy.py`.

```sh
POLICY_DIR="/absolute/path/to/extracted/folder"
python "$POLICY_DIR/try_policy.py" --list
python "$POLICY_DIR/try_policy.py" reach
```

One episode checks the setup. To score our own 1,500-update run, use the [documented evaluation settings](https://projectsuperdex.com/lab/docs/lab/evaluation/). For shorter runs, substitute the actual saved policy filename.

```sh
mkdir -p eval
build/bin/superdex_eval --lab "$LAB" --variant eval \
  --policy runs/reach_check/model_1499.superdex_policy \
  --episodes 256 --seed 0 --out eval/reach.jsonl
```

Count the episodes where `reach/episode_success` is true and divide by 256. A timeout can follow a successful reach. Compare early and late policies with the same evaluation seed and goals.

## 4. Bring the lesson back to the bowl

Next try [cube lifting](https://projectsuperdex.com/lab/docs/lab/environments/grasping/) to test grasping. To explore a hand like Pranay’s, open [the Wuji examples](https://projectsuperdex.com/lab/docs/lab/tasks/wuji_reorient/) under `assets/tasks/wuji_reorient/`.

| Choose | Task file |
| --- | --- |
| Turn a cube with a Wuji hand | `wuji_reorient_wuji22_skinned_rp_rigidtips.superdex_lab` |
| Move an FR3 arm and turn the cube | `wuji_arm_reorient_fr3_wuji22_skinned_rigidtips.superdex_lab` |

Both use `wuji_reorient.ppo.superdex_learn`. [Pranay credits SuperDex for his hand asset](https://x.com/pthangeda_/status/2136903414504210537) and [reports using Newton for the YAM arm and assembly board demo](https://x.com/pthangeda_/status/2136898112086016357). The examples above have different hardware or goals.

For a fair comparison with Versal, test a new policy in our original LIBERO setup. A SuperDex port would require matching the arm, cameras, controller, bowl geometry, contact behavior, initial states and placement rule. Until those checks pass, report its results separately.
