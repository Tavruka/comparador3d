import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SCRIPTS = path.join(ROOT, "scripts");
const py = process.env.PYTHON ?? "python";

describe("pyflakes scripts car_3d_*", () => {
  it("sem erros em scripts car_3d_*.py", () => {
    const pipelineOnly = [
      "car_3d_create.py",
      "car_3d_pipeline_io.py",
      "car_3d_run_manifest.py",
      "car_3d_measure_wheels.py",
      "car_3d_measure_wheels_logic.py",
      "car_3d_wheel_radius_detect.py",
      "car_3d_forma_wheel_parts.py",
      "car_3d_glb_contract.py",
      "car_3d_paint_views_2511.py",
      "car_3d_prep_clay_views.py",
      "car_3d_post_geo.py",
      "car_3d_blender_post.py",
      "car_3d_blender_vecshape_coarse.py",
      "car_3d_pbr.py",
      "car_3d_replace_wheels.py",
      "car_3d_vecshape.py",
    ];
    const files = pipelineOnly.map((f) => path.join(SCRIPTS, f));
    assert.ok(files.length > 5);
    const r = spawnSync(py, ["-m", "pyflakes", ...files], { cwd: ROOT, encoding: "utf-8" });
    assert.equal(r.status, 0, r.stdout || r.stderr);
  });
});