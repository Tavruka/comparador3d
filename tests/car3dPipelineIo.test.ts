import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const py = process.env.PYTHON ?? "python";

describe("car_3d_pipeline_io producer/consumer", () => {
  it("mv-geo e retexture ligam ficheiros exatos", () => {
    const code = `
import sys, tempfile, json
from pathlib import Path
sys.path.insert(0, "scripts")
from car_3d_pipeline_io import build_resume_commands, validate_resume_io_chain, artifact_paths, enrich_identity

run = Path(tempfile.mkdtemp()) / "run"
run.mkdir()
prefix = "car"
identity = enrich_identity("suv", seed=1, run_id="t", mode="generic", length_mm=4600, width_mm=1800, height_mm=1650, wheelbase_mm=2680)
cmds = build_resume_commands(
    run_dir=run,
    prefix=prefix,
    identity=identity,
    py=sys.executable,
    pbr=Path("scripts/car_3d_pbr.py"),
    prep_clay=Path("scripts/car_3d_prep_clay_views.py"),
    vecshape=Path("scripts/car_3d_vecshape.py"),
    blender_vecshape=Path("scripts/car_3d_blender_vecshape_coarse.py"),
    post_geo=Path("scripts/car_3d_post_geo.py"),
    blender_post=Path("scripts/car_3d_blender_post.py"),
    paint_2511=Path("scripts/car_3d_paint_views_2511.py"),
    calibrate_orm=Path("scripts/car_3d_calibrate_orm.py"),
    replace_wheels=Path("scripts/car_3d_replace_wheels.py"),
    measure_wheels=Path("scripts/car_3d_measure_wheels.py"),
    glb_contract=Path("scripts/car_3d_glb_contract.py"),
    blender_exe="blender",
)
rep = validate_resume_io_chain(cmds, artifact_paths(run, prefix), prefix)
pc = {x["producer"]: x for x in rep["producer_consumer"]}
assert pc["mv-geo-v11"]["ok"], pc["mv-geo-v11"]
assert pc["retexture"]["ok"], pc["retexture"]
assert identity["dimensions_source"] == "cli"
assert "--prompt" in cmds["concept"]
prompt = cmds["concept"][cmds["concept"].index("--prompt") + 1]
assert "no plate recess" in prompt
assert "smooth roof without antenna" in prompt
assert "without slats" in prompt
assert "shallow side vents" in prompt
print("ok")
`;
    const r = spawnSync(py, ["-c", code], { cwd: ROOT, encoding: "utf-8" });
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });
});