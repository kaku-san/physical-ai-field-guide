# Two cameras and one frozen lift

This example replays Kratik Lodha’s [published Inkling C1 controls](https://huggingface.co/datasets/kratikl/Inkling-MuJoCo/tree/26348aa682bbb4405d0c9ea7b0a214d162774ceb/evaluation/official) in LIBERO Spatial 0, start 0. The Panda arm and original visual assets come from robosuite and LIBERO. No model runs or learns here.

## Reproduce the images

Use Blender 5.2, Python 3.12, and a checkout of the [private simulation lab at the tested revision](https://github.com/kaku-san/versal-sim-lab/tree/4547c9c7775d27e2e5056f3fef09f4ae0b7df533). The lab's [free setup](https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533/benchmark/README.md#repeat-the-free-checks) installs the pinned benchmark environment, scene assets, LIBERO configuration and reference actions. The tested versions are MuJoCo 3.3.2, robosuite 1.4.0 and hf-libero 0.1.5. Use a working local OpenGL context for the MuJoCo renderer.

From the directory containing these two scripts, set LAB to the absolute path of that prepared checkout. Write the generated assets in a temporary directory.

```sh
LAB=/path/to/versal-sim-lab
SCRIPTS="$PWD"
OUT="$(mktemp -d)"
cd "$OUT"
PYTHONPATH="$LAB" HF_HUB_OFFLINE=1 "$LAB/.vendor/benchmark-venv/bin/python" "$SCRIPTS/export_pose.py"
blender --background --factory-startup --threads 6 --python-exit-code 1 --python "$SCRIPTS/studio.py"
echo "$OUT"
```

## What each output means

- `agent.jpg` renders the standard external camera at 768 × 768 for inspection.
- `raw.jpg` renders a 1280 × 720 observer close-up after step 65. The bowl has risen 9.19 cm. The script moves the camera only after recording the geometry.
- `contacts.json` stores seven MuJoCo contact points between the target bowl and two fingertip pads. World positions use meters. The projections use pixels from the top left of either close-up. Points can overlap or sit behind visible surfaces. They do not measure grip force.
- `pose.npz` is a temporary export of the meshes, materials and camera calibration. Keep it local. It contains third-party assets subject to their original terms.
- `studio.jpg` uses the same pose, camera and bowl texture in Blender Cycles, with new materials, a walnut tabletop, four soft lights, a dark backdrop and shallow depth of field. The renderer uses 32 samples per pixel and denoising. Only the visible scene is reconstructed. Table and burner boxes have softened edges. Lighting, decorative surfaces and the background differ from MuJoCo.

The observer cameras never feed the robot. Blender does not recompute the contacts or the outcome. This is our own presentation treatment, independent of the software used to render the NIST board video.
