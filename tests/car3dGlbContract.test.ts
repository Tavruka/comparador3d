import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("car_3d_glb_contract", () => {
  it("valida GLB sintético com Wheel_FL/FR/RL/RR e Wheel_Wells", () => {
    const py = process.env.PYTHON ?? "python";
    const r = spawnSync(py, [path.join(ROOT, "scripts", "car_3d_glb_contract.py"), "--self-test"], {
      cwd: ROOT,
      encoding: "utf-8",
    });
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.match(r.stdout, /"ok":\s*true/);
  });
});