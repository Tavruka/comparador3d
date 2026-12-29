import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogModelForQuery, evalGroup, decideState, confirmedFieldsFrom, type CatalogCar, type CandidateGroup } from "../server/diagnoseRdwVariants.ts";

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
    firstRegMin: "20250101",
    firstRegMax: "20260301",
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
  assert.doesNotMatch(q.where, /handelsbenaming like '%C%'/);
  assert.equal(q.baseKey, "C HR");
});

test("X3 M50: versão reconhecida e separada do modelo base", () => {
  const q = catalogModelForQuery({ brand: "BMW", model: "X3 M50", version: null });
  assert.equal(q.baseKey, "X3");
  assert.ok(q.versionTokens.some((t) => t.includes("50")));
});

test("X3 M50 não aceita XDRIVE20I, XDRIVE20D, M40I nem XDRIVE50E", () => {
  const car: CatalogCar = { id: "bmw-x3-m50", brand: "BMW", model: "X3 M50", powerHp: 398, fuelType: "PETROL", dimensions: { lengthMm: 4755, widthMm: 1920, heightMm: 1660, wheelbaseMm: 2865 } };
  const mk = (handelsbenaming: string, kw: string) => group({ merk: "BMW", handelsbenaming, typeApproval: "e1*2018/858*0001*01", variant: "V1", uitvoering: "U1", dimensionsMm: { lengthMm: 4755, widthMm: 1920, heightMm: 1660, wheelbaseMm: 2865 }, fuelSample: [{ brandstof_omschrijving: "Benzine", nettomaximumvermogen: kw }] });
  for (const name of ["X3 XDRIVE20I", "X3 XDRIVE20D", "X3 M40I", "X3 XDRIVE50E"]) {
    const ev = evalGroup(car, mk(name, "293"));
    assert.equal(ev.checks.version, false, `${name} devia ser versão incompatível`);
    assert.equal(ev.compatible, false, `${name} não devia ser compatível`);
  }
  const ok = evalGroup(car, mk("X3 M50 XDRIVE", "293"));
  assert.notEqual(ok.checks.version, false);
});

test("EV3 Tech: equipamento não rejeita candidata; potência/combustível filtram", () => {
  const q = catalogModelForQuery({ brand: "KIA", model: "EV3 TECH", version: "TECH" });
  assert.equal(q.baseKey, "EV3");

  const car: CatalogCar = { id: "kia-ev3-tech", brand: "KIA", model: "EV3 TECH", version: "TECH", powerHp: 204, fuelType: "EV", dimensions: { lengthMm: 4300, widthMm: 1850, heightMm: 1560, wheelbaseMm: 2680 } };
  const g = group({ merk: "KIA", handelsbenaming: "EV3", variant: "F5E22", typeApproval: "e4*2018/858*00151*01", uitvoering: "A", dimensionsMm: { lengthMm: 4300, widthMm: 1850, heightMm: 1560, wheelbaseMm: 2680 }, fuelSample: [{ brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "150" }] });
  const ev = evalGroup(car, g);
  assert.notEqual(ev.checks.version, false); // TECH é equipamento, não bloqueia
  assert.equal(ev.compatible, true);
});

test("medidas divergentes não excluem candidata mas impedem confirmação automática", () => {
  const car: CatalogCar = { id: "bmw-ix3", brand: "BMW", model: "IX3 50 XDRIVE", powerHp: 469, fuelType: "EV", dimensions: { lengthMm: 4780, widthMm: 1895, heightMm: 1635, wheelbaseMm: 2895 } };
  const g = group({ merk: "BMW", handelsbenaming: "IX3 50 XDRIVE", variant: "31HR", typeApproval: "e1*2018/858*00579*04", uitvoering: "U", dimensionsMm: { lengthMm: 4780, widthMm: 1895, heightMm: 1665, wheelbaseMm: 2895 }, fuelSample: [{ brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "345" }] });
  const ev = evalGroup(car, g);
  assert.equal(ev.compatible, true); // identidade/motorização/fuel/potência ok
  assert.ok(ev.reasons.some((r) => r.includes("medidas_divergentes")));
  const diffs = ev.dimensionDiffs.filter((d) => d.field === "heightMm");
  assert.equal(diffs[0].catalog, 1635);
  assert.equal(diffs[0].rdw, 1665);
  assert.equal(diffs[0].deltaMm, 30);
  const d = decideState(car, [ev], { truncated: false, fetchError: null, totalRows: 1 });
  assert.equal(d.state, "ambiguo");
  assert.match(d.reason, /medidas_divergentes/);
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

test("estado calcula-se só sobre grupos do mesmo modelo base", () => {
  const car: CatalogCar = { id: "bmw-x3-m50", brand: "BMW", model: "X3 M50", powerHp: 398, fuelType: "PETROL", dimensions: { lengthMm: 4755, widthMm: 1920, heightMm: 1660, wheelbaseMm: 2865 } };
  // grupo de outro modelo (IX3) - nome não reconhecido
  const ix3 = group({ merk: "BMW", handelsbenaming: "IX3", variant: "11HR", typeApproval: "e1*2018/858*00579*03", uitvoering: "U", dimensionsMm: { lengthMm: 4780, widthMm: 1895, heightMm: 1640, wheelbaseMm: 2865 }, fuelSample: [{ brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "210" }] });
  // grupo do mesmo modelo mas versão errada
  const x3_20i = group({ merk: "BMW", handelsbenaming: "X3 XDRIVE20I", variant: "V", typeApproval: "e1*2007/46*0001*01", uitvoering: "U", dimensionsMm: { lengthMm: 4755, widthMm: 1920, heightMm: 1660, wheelbaseMm: 2865 }, fuelSample: [{ brandstof_omschrijving: "Benzine", nettomaximumvermogen: "153" }] });
  const evIx3 = evalGroup(car, ix3);
  const ev20i = evalGroup(car, x3_20i);
  assert.equal(evIx3.checks.baseModel, false);
  assert.equal(ev20i.checks.baseModel, true);
  assert.equal(ev20i.rejectReason, "versao_incompativel");
  const d = decideState(car, [evIx3, ev20i], { truncated: false, fetchError: null, totalRows: 2 });
  assert.equal(d.state, "versao_incompativel");
  assert.doesNotMatch(d.reason, /nome_nao_reconhecido/);
});


test("geração antiga não é candidata; só recente pode confirmar (mesmo nome/potência)", () => {
  const car: CatalogCar = { id: "bmw-i4", brand: "BMW", model: "I4 EDRIVE40", powerHp: 340, fuelType: "EV", dimensions: { lengthMm: 4785, widthMm: 1852, heightMm: 1448, wheelbaseMm: 2856 } };
  const oldGen = group({ merk: "BMW", handelsbenaming: "I4 EDRIVE40", variant: "OLD1", typeApproval: "e1*2018/858*00001*01", uitvoering: "UO", dimensionsMm: { lengthMm: 4785, widthMm: 1852, heightMm: 1448, wheelbaseMm: 2856 }, fuelSample: [{ brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "250" }], firstRegMin: "20210101", firstRegMax: "20220301" });
  const newGen = group({ merk: "BMW", handelsbenaming: "I4 EDRIVE40", variant: "NEW1", typeApproval: "e1*2018/858*00001*02", uitvoering: "UN", dimensionsMm: { lengthMm: 4785, widthMm: 1852, heightMm: 1448, wheelbaseMm: 2856 }, fuelSample: [{ brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "250" }], firstRegMin: "20250101", firstRegMax: "20260901" });
  const evOld = evalGroup(car, oldGen);
  const evNew = evalGroup(car, newGen);
  assert.equal(evOld.compatible, false);
  assert.equal(evOld.checks.recentRegistration, false);
  assert.equal(evNew.compatible, true);
  assert.equal(evNew.checks.recentRegistration, true);
  const d = decideState(car, [evOld, evNew], { truncated: false, fetchError: null, totalRows: 2 });
  assert.equal(d.state, "confirmado");
  assert.match(d.reason, /NEW1/);
});

test("só geração antiga => so_geracao_antiga", () => {
  const car: CatalogCar = { id: "old", brand: "BMW", model: "I4 EDRIVE40", powerHp: 340, fuelType: "EV", dimensions: { lengthMm: 4785, widthMm: 1852, heightMm: 1448, wheelbaseMm: 2856 } };
  const oldGen = group({ merk: "BMW", handelsbenaming: "I4 EDRIVE40", variant: "OLD1", typeApproval: "e1*2018/858*00001*01", uitvoering: "UO", dimensionsMm: { lengthMm: 4785, widthMm: 1852, heightMm: 1448, wheelbaseMm: 2856 }, fuelSample: [{ brandstof_omschrijving: "Elektriciteit", netto_max_vermogen_elektrisch: "250" }], firstRegMin: "20200101", firstRegMax: "20220301" });
  const evOld = evalGroup(car, oldGen);
  const d = decideState(car, [evOld], { truncated: false, fetchError: null, totalRows: 1 });
  assert.equal(d.state, "so_geracao_antiga");
});
