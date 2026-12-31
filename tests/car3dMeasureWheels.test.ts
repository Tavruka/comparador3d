import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const py = process.env.PYTHON ?? "python";

describe("car_3d_measure_wheels_logic", () => {
  it("rejeita raio 0,422 m num SUV de 1,65 m de altura", () => {
    const code = `
import sys
sys.path.insert(0, "scripts")
from car_3d_measure_wheels_logic import validate_radius_against_height
ok, issue = validate_radius_against_height(0.422, 1650)
assert not ok, issue
print("ok")
`;
    const r = spawnSync(py, ["-c", code], { cwd: ROOT, encoding: "utf-8" });
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });

  it("malha sintética roda+cava não infere raio da cava", () => {
    const code = `
import sys
sys.path.insert(0, "scripts")
from car_3d_wheel_radius_detect import self_test_synthetic_wheel_well
rep = self_test_synthetic_wheel_well()
assert rep["z_top_tire_m"] > 0.60, rep
assert abs(rep["est_radius_m"] - 0.34) < 0.03, rep
assert rep["legacy_radius_m"] > 0.38, rep
print("ok")
`;
    const r = spawnSync(py, ["-c", code], { cwd: ROOT, encoding: "utf-8" });
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });

  it("aceita raio plausível para a mesma altura", () => {
    const code = `
import sys
sys.path.insert(0, "scripts")
from car_3d_measure_wheels_logic import validate_radius_against_height
ok, issue = validate_radius_against_height(0.36, 1650)
assert ok, issue
print("ok")
`;
    const r = spawnSync(py, ["-c", code], { cwd: ROOT, encoding: "utf-8" });
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });
});