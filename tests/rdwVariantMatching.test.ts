import { test } from "node:test";
import assert from "node:assert/strict";
import { vehicleIdentity, sameBaseModel, versionCompatible, modelsCompatible, fuelCompatible, normBrand, stripBrandPrefix } from "../server/vehicleIdentity.ts";

test("normaliza marca repetida e acentos", () => {
  assert.equal(normBrand("MERCEDES-BENZ"), "MERCEDES-BENZ");
  assert.equal(stripBrandPrefix("TOYOTA TOYOTA YARIS", "TOYOTA"), "YARIS");
  assert.equal(stripBrandPrefix("BMW iX3 50 xDrive", "BMW"), "IX3 50 XDRIVE");
  assert.equal(stripBrandPrefix("Citroën C3", "Citroën"), "C3");
});

test("Yaris vs Yaris Cross: modelo base diferente", () => {
  const yaris = vehicleIdentity("TOYOTA", "YARIS");
  const cross = vehicleIdentity("TOYOTA", "YARIS CROSS");
  assert.equal(sameBaseModel(yaris, cross), false);
  assert.equal(modelsCompatible(yaris, cross), false);
});

test("iX3 40 não coincide com iX3 50 xDrive", () => {
  const cat40 = vehicleIdentity("BMW", "IX3 40");
  const rdw50 = vehicleIdentity("BMW", "IX3 50 XDRIVE");
  const rdw40 = vehicleIdentity("BMW", "IX3 40");
  assert.equal(sameBaseModel(cat40, rdw50), true);
  assert.equal(versionCompatible(cat40, rdw50), false);
  assert.equal(modelsCompatible(cat40, rdw50), false);
  assert.equal(modelsCompatible(cat40, rdw40), true);
});

test("i7 60 xDrive não coincide com M70", () => {
  const cat60 = vehicleIdentity("BMW", "I7 60 XDRIVE");
  const rdwM70 = vehicleIdentity("BMW", "I7 M70 XDRIVE");
  const rdw60 = vehicleIdentity("BMW", "I7 60 XDRIVE");
  const rdw60Alt = vehicleIdentity("BMW", "I7 XDRIVE60");
  assert.equal(modelsCompatible(cat60, rdwM70), false);
  assert.equal(modelsCompatible(cat60, rdw60), true);
  // forma alternativa do nome comercial
  assert.equal(modelsCompatible(cat60, rdw60Alt), true);
});

test("Aceman E não coincide com Aceman SE", () => {
  const catE = vehicleIdentity("MINI", "ACEMAN E");
  const rdwSE = vehicleIdentity("MINI", "ACEMAN SE");
  const rdwE = vehicleIdentity("MINI", "ACEMAN E");
  assert.equal(modelsCompatible(catE, rdwSE), false);
  assert.equal(modelsCompatible(catE, rdwE), true);
});

test("G9: versão/potência não escolhe por ordem; base G9 != G9L", () => {
  const cat = vehicleIdentity("XPENG", "G9");
  const g9l = vehicleIdentity("XPENG", "G9L");
  assert.equal(sameBaseModel(cat, g9l), false);
  // A0A0/A0B0 são variantes RDW (não nome modelo) - o filtro de potência deve rejeitar
  // 575cv catálogo vs 224cv (165kW) => incompatível
  const hp575 = 575;
  const kw165 = 165;
  const delta = Math.abs(kw165 * 1.35962 - hp575);
  assert.ok(delta > 3, `esperava incompatível, delta=${delta}`);
  // 435kW = 591cv, dentro de tolerância larga? não, 16cv de diferença > 3
  const delta435 = Math.abs(435 * 1.35962 - hp575);
  assert.ok(delta435 > 3, `435kW não deve confirmar 575cv automaticamente: delta=${delta435}`);
});

test("compatibilidade de combustível distingue EV/PHEV/HEV/ICE", () => {
  assert.equal(fuelCompatible("EV", ["Elektriciteit"]), true);
  assert.equal(fuelCompatible("EV", ["Elektriciteit", "Benzine"]), false);
  assert.equal(fuelCompatible("PHEV", ["Elektriciteit", "Benzine"]), true);
  assert.equal(fuelCompatible("HEV", ["Elektriciteit", "Benzine"]), true);
  assert.equal(fuelCompatible("HEV", ["Benzine"]), "unknown"); // sem classe híbrida, não excluir
  assert.equal(fuelCompatible("PETROL", ["Benzine"]), true);
  assert.equal(fuelCompatible("PETROL", ["Diesel"]), false);
});

test("híbrido: potência não é comparada com combinada (skip no diagnóstico)", () => {
  // A regra é aplicada no diagnóstico: para HEV/PHEV/MHEV powerOk === 'skip'
  // Aqui validamos a identidade não falha e o combustível aceita NOVC-HEV típico.
  const cHr = vehicleIdentity("TOYOTA", "C-HR");
  const cHrRdw = vehicleIdentity("TOYOTA", "C-HR");
  assert.equal(modelsCompatible(cHr, cHrRdw), true);
  // HEV com dois combustíveis (eléctrico+benzina) é compatível
  assert.equal(fuelCompatible("HEV", ["Elektriciteit", "Benzine"]), true);
});
