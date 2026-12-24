"""Testes golden do pipeline de imagens (sem rede, sem rembg e sem Blender).

    python -m unittest discover -s tests -p "test_*.py" -v

Os casos reais (bmw-ix3) vivem em `tests/golden/` na raiz do projeto:
- `views/`: máscaras binárias das candidatas e respetivo veredicto de `rank_views.judge`;
- `silhouettes/`: máscara lateral limpa e perfis esperados de `extract_silhouettes`.

O `tests/selftest.py` continua a ser o teste sintético que precisa de `bpy`.
"""
import json
import sys
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

MESH = Path(__file__).resolve().parents[1]
ROOT = MESH.parents[1]
GOLDEN = ROOT / "tests" / "golden"
sys.path.insert(0, str(MESH))

from extract_silhouettes import analyse_end, analyse_side, aspect_error, flatten_alpha  # noqa: E402
from rank_views import judge, unique_urls  # noqa: E402


def load_mask(path):
    return np.asarray(Image.open(path).convert("L"), dtype=np.uint8)


class ViewsGolden(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads((GOLDEN / "views" / "manifest.json").read_text(encoding="utf-8"))
        cls.dims = cls.manifest["dimensions"]

    def test_manifest_provenance(self):
        self.assertEqual(self.manifest["vehicle"], "bmw-ix3")
        self.assertGreaterEqual(len(self.manifest["views"]), 8)
        self.assertEqual(self.manifest["diagnose"]["candidates"], 149)
        # 149 candidatas → 78 URLs únicas (uma falhou o descarregamento → 77 resultados).
        self.assertEqual(self.manifest["diagnose"]["uniqueUrls"], 78)

    def test_unique_urls_dedupe_diagnose(self):
        diagnose = json.loads((GOLDEN / "views" / self.manifest["diagnose"]["file"]).read_text(encoding="utf-8"))
        urls = unique_urls(diagnose["candidates"])
        self.assertEqual(len(urls), self.manifest["diagnose"]["uniqueUrls"])
        self.assertEqual(len(set(urls)), len(urls))

    def test_judge_reproduces_golden(self):
        for entry in self.manifest["views"]:
            with self.subTest(n=entry["n"]):
                mask = load_mask(GOLDEN / "views" / entry["file"])
                view, error, reason = judge(mask, self.dims)
                self.assertEqual(view, entry["view"])
                self.assertEqual(reason, entry["reason"])
                if entry["error"] is None:
                    self.assertIsNone(error)
                else:
                    self.assertIsNotNone(error)
                    self.assertAlmostEqual(error, entry["error"], places=9)

    def test_classes_represented(self):
        views = {entry["view"] for entry in self.manifest["views"]}
        reasons = {entry["reason"] for entry in self.manifest["views"]}
        self.assertEqual(views, {"lateral", "frente/trás", "-"})
        self.assertIn("rodas não batem certo", reasons)
        self.assertIn("proporção errada", reasons)
        self.assertIn("toca na margem", reasons)
        self.assertIn("sem veículo", reasons)


class SilhouettesGolden(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.expected = json.loads((GOLDEN / "silhouettes" / "expected.json").read_text(encoding="utf-8"))
        cls.dims = cls.expected["dimensions"]
        cls.profiles = json.loads((GOLDEN / "silhouettes" / "bmw-ix3-profiles.json").read_text(encoding="utf-8"))

    def test_side_clean_mask_matches_profiles(self):
        mask = load_mask(GOLDEN / "silhouettes" / self.expected["mask"]) >= 128
        error, low, high = aspect_error("side", mask, self.dims)
        self.assertAlmostEqual(error, self.expected["aspectError"], places=9)
        self.assertAlmostEqual(error, -0.0434, places=4)
        self.assertTrue(low <= error <= high)

        _, profile, notes = analyse_side(mask, self.dims, self.expected["nose"])
        self.assertEqual(notes, [])
        self.assertEqual(profile["nose_detected"], "right")
        expected_side = self.expected["side"]
        for key in ("u", "top", "bottom"):
            np.testing.assert_allclose(profile[key], expected_side[key], rtol=0, atol=1e-9)
        self.assertAlmostEqual(profile["axles"]["rear_u"], expected_side["axles"]["rear_u"], places=9)
        self.assertAlmostEqual(profile["axles"]["front_u"], expected_side["axles"]["front_u"], places=9)
        self.assertAlmostEqual(profile["clearance"], expected_side["clearance"], places=9)

        # O golden de produção (work/bmw-ix3/profiles.json) tem exatamente estes valores.
        reference = self.profiles["side"]
        for key in ("top", "bottom"):
            np.testing.assert_allclose(profile[key], reference[key], rtol=0, atol=1e-9)
        self.assertAlmostEqual(profile["clearance"], reference["clearance"], places=9)

    def test_end_masks_match_expected_and_profiles(self):
        halves = []
        for view in ("front", "rear"):
            entry = self.expected["end"][view]
            mask = load_mask(GOLDEN / "silhouettes" / entry["mask"]) >= 128
            v, half = analyse_end(mask, self.dims)
            np.testing.assert_allclose(v, entry["v"], rtol=0, atol=1e-12)
            np.testing.assert_allclose(half, entry["half"], rtol=0, atol=1e-9)
            halves.append(np.asarray(half))
        mean_half = (halves[0] + halves[1]) / 2
        reference = np.asarray(self.profiles["width"]["half"])
        self.assertLess(float(np.max(np.abs(mean_half - reference))), 0.01)


class FlattenAlpha(unittest.TestCase):
    def test_configurator_alpha_flattened_over_white(self):
        # 40% transparente (sombra/alfa do configurador): compõe sobre branco.
        rgba = np.zeros((20, 50, 4), dtype=np.uint8)
        rgba[8:16, 10:40] = (200, 10, 10, 255)
        flat = flatten_alpha(Image.fromarray(rgba, "RGBA"))
        self.assertEqual(flat.mode, "RGB")
        arr = np.asarray(flat)
        self.assertTrue((arr[0, 0] == 255).all())
        self.assertTrue((arr[10, 20] == (200, 10, 10)).all())

    def test_opaque_image_stays_rgb(self):
        rgb = Image.new("RGB", (10, 10), (1, 2, 3))
        flat = flatten_alpha(rgb)
        self.assertEqual(flat.mode, "RGB")
        self.assertEqual(flat.getpixel((0, 0)), (1, 2, 3))


if __name__ == "__main__":
    unittest.main()
