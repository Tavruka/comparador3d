import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogModelForQuery, evalGroup, decideState, confirmedFieldsFrom, taBase, type CatalogCar, type CandidateGroup } from "../server/diagnoseRdwVariants.ts";

function group(overrides: Partial<CandidateGroup>): CandidateGroup {
  return {
    key: "k",
    merk: "TOYOTA",
    handelsbenaming: "C-HR",
    typeApproval: "e11*2007/46*3641*02",
    variant: "ZYX11(H)",
    uitvoering: "ZYX11L-AHXNBW(1F)",
    dimensionsMm: { lengthMm: 4360, widthMm: 1795, heightMm: 1565, wheelbaseMm: 2640 },
    count: 5,
    sampleKenteken: "K1",
    fuelSample: [
      { brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "53" },
      { brandstof_omschrijving: "Benzine", nettomaximumvermogen: "72" },
    ],
    ...overrides,
  };
}

test("C-HR: query usa nome completo (não 'C')", () => {
  const q = catalogModelForQuery({ brand: "TOYOTA", model: "C-HR", version: null });
  assert.match(q.where, /handelsbenaming like '%C%HR%'/);
  // não deve pesquisar só por "C"
  assert.doesNotMatch(q.where, /handelsbenaming like '%C%'/);
  assert.equal(q.baseKey, "C HR");
});

test("X3 M50: versão reconhecida e separada do modelo base", () => {
  const q = catalogModelForQuery({ brand: "BMW", model: "X3 M50", version: null });
  assert.equal(q.baseKey, "X3");
  assert.ok(q.versionTokens.includes("M50"));
});

test("EV3 Tech: versão Kia separada; registo sem versão não confirma", () => {
  const q = catalogModelForQuery({ brand: "KIA", model: "EV3 TECH", version: "TECH" });
  assert.equal(q.baseKey, "EV3");
  assert.ok(q.versionTokens.includes("TECH"));

  const car: CatalogCar = { id: "kia-ev3-tech", brand: "KIA", model: "EV3 TECH", version: "TECH", powerHp: 204, fuelType: "EV", dimensions: { lengthMm: 4300, widthMm: 1850, heightMm: 1560, wheelbaseMm: 2680 } };
  const g = group({ merk: "KIA", handelsbenaming: "EV3", variant: "F5E22", typeApproval: "e4*2018/858*00151*01", uitvoering: "A", dimensionsMm: { lengthMm: 4300, widthMm: 1850, heightMm: 1560, wheelbaseMm: 2680 }, fuelSample: [{ brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "150" }] });
  const ev = evalGroup(car, g);
  assert.equal(ev.checks.version, false);
  assert.equal(ev.compatible, false);
  const d = decideState(car, [ev], { truncated: false, fetchError: null, totalRows: 1 });
  assert.equal(d.state, "versao_incompativel");
});

test("carro sem candidatas compatíveis: confirmedFields fica vazio", () => {
  const car: CatalogCar = { id: "x", brand: "TOYOTA", model: "C-HR", powerHp: 140, fuelType: "HEV", dimensions: { lengthMm: 4362, widthMm: 1832, heightMm: 1558, wheelbaseMm: 2640 } };
  const bad = group({ handelsbenaming: "YARIS", variant: "X", dimensionsMm: { lengthMm: 3940, widthMm: 1745, heightMm: 1500, wheelbaseMm: 2560 }, fuelSample: [{ brandstof_omschrijving: "Benzine", nettomaximumvermogen: "68" }] });
  const ev = evalGroup(car, bad);
  assert.equal(ev.compatible, false);
  assert.deepEqual(confirmedFieldsFrom([ev]), {});
});

test("resultado truncado não pode ser confirmado", () => {
  const car: CatalogCar = { id: "x", brand: "TOYOTA", model: "C-HR", powerHp: 97, fuelType: "HEV", dimensions: { lengthMm: 4360, widthMm: 1795, heightMm: 1565, wheelbaseMm: 2640 } };
  const g = group();
  const ev = evalGroup(car, g);
  assert.equal(ev.compatible, true);
  const d = decideState(car, [ev], { truncated: true, fetchError: null, totalRows: 500 });
  assert.equal(d.state, "ambiguo");
  assert.match(d.reason, /truncado/);
});

test("confirmado exige homologação e variante", () => {
  const car: CatalogCar = { id: "x", brand: "TOYOTA", model: "C-HR", powerHp: 97, fuelType: "HEV", dimensions: { lengthMm: 4360, widthMm: 1795, heightMm: 1565, wheelbaseMm: 2640 } };
  const g = group({ variant: "" });
  const ev = evalGroup(car, g);
  const d = decideState(car, [ev], { truncated: false, fetchError: null, totalRows: 1 });
  assert.equal(d.state, "ambiguo");
  assert.match(d.reason, /homologação\/variante/);
});

test("híbrido confirmado só com medidas todas coincidentes (valor em falta = desacordo)", () => {
  const car: CatalogCar = { id: "x", brand: "TOYOTA", model: "C-HR", powerHp: 140, fuelType: "HEV", dimensions: { lengthMm: 4360, widthMm: 1795, heightMm: 1565, wheelbaseMm: 2640 } };
  const g = group({ dimensionsMm: { lengthMm: 4360, widthMm: 1795, heightMm: 1565, wheelbaseMm: null } }); // falta wheelbase => desacordo
  const ev = evalGroup(car, g);
  assert.equal(ev.checks.dimensions, "close"); // 3 ok + 1 em falta = desacordo
  assert.equal(ev.compatible, false);
  const d = decideState(car, [ev], { truncated: false, fetchError: null, totalRows: 1 });
  assert.notEqual(d.state, "confirmado");
  assert.deepEqual(confirmedFieldsFrom([ev]), {});
});
