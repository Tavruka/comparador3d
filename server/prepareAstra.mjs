/**
 * Prepara e indexa os ficheiros locais da ASTRA / FEDRO em `.cache/astra/prepared/`.
 *
 * Entradas esperadas em `.cache/astra/`:
 *   - TAS_Emission.csv
 *   - TAS_Automobil.csv
 *   - eDatenblatt.csv
 *
 * Saidas em `.cache/astra/prepared/`:
 *   - edatenblatt-m1.json   (variantes M1/M1G com precisao ao mm e WLTP)
 *   - tas-m1-active.json    (variantes M1/M1G ativas + join com TAS_Emission.csv)
 *   - rdw-cross-preview.json (pre-visualizacao so-leitura contra data/sources/rdw.json, se existir)
 *   - stats.json
 *
 * Uso:
 *   node server/prepareAstra.mjs
 *
 * Notas de privacidade:
 *   - Exclui `0.10. VehicleIdentificationNumber` e moradas de fabricante.
 *   - Nao altera nenhum ficheiro em `data/sources/`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';

const BASE_DIR = process.cwd();
const ASTRA_DIR = path.join(BASE_DIR, '.cache/astra');
const OUT_DIR = path.join(ASTRA_DIR, 'prepared');
const RDW_PATH = path.join(BASE_DIR, 'data/sources/rdw.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

// Parser CSV RFC-4180 em streaming com delimitador `;`, suporte a BOM UTF-8,
// aspas e quebras de linha/ponto-e-virgula dentro de campos de observacoes.
function* parseCsv(filePath, { quoteAware = true } = {}) {
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(1024 * 1024);
  const decoder = new StringDecoder('utf8');
  let firstChunk = true;
  let bytesRead;
  let row = [];
  let field = '';
  let inQuotes = false;
  let pendingQuote = false;

  const processChunk = function* (chunk) {
    if (firstChunk) {
      if (chunk.charCodeAt(0) === 0xfeff) chunk = chunk.slice(1);
      firstChunk = false;
    }
    let i = 0;
    const len = chunk.length;
    if (pendingQuote) {
      pendingQuote = false;
      if (len > 0 && chunk.charCodeAt(0) === 34) {
        field += '"';
        i = 1;
      } else {
        inQuotes = false;
      }
    }
    while (i < len) {
      const ch = chunk.charCodeAt(i);
      if (quoteAware && inQuotes) {
        if (ch === 34) {
          if (i + 1 < len) {
            if (chunk.charCodeAt(i + 1) === 34) {
              field += '"';
              i += 2;
              continue;
            } else {
              inQuotes = false;
              i++;
              continue;
            }
          } else {
            pendingQuote = true;
            break;
          }
        } else {
          const nextQ = chunk.indexOf('"', i);
          if (nextQ === -1) {
            field += chunk.slice(i);
            i = len;
          } else {
            field += chunk.slice(i, nextQ);
            i = nextQ;
          }
        }
      } else {
        if (quoteAware && ch === 34) {
          inQuotes = true;
          i++;
        } else if (ch === 59) {
          row.push(field);
          field = '';
          i++;
        } else if (ch === 13) {
          i++;
        } else if (ch === 10) {
          row.push(field);
          field = '';
          yield row;
          row = [];
          i++;
        } else {
          let j = i;
          while (j < len) {
            const c = chunk.charCodeAt(j);
            if (c === 59 || c === 10 || c === 13 || (quoteAware && c === 34)) break;
            j++;
          }
          field += chunk.slice(i, j);
          i = j;
        }
      }
    }
  };

  while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
    yield* processChunk(decoder.write(buf.subarray(0, bytesRead)));
  }
  const tail = decoder.end();
  if (tail) yield* processChunk(tail);
  fs.closeSync(fd);
  if (pendingQuote) inQuotes = false;
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    yield row;
  }
}

export function normalizeTypeApprovalBase(s) {
  if (!s) return '';
  const m = String(s).trim().toLowerCase().match(/^(e\d+\*\d{4}\/\d+)(?:-[^*]+)?\*(\d+)/);
  if (m) return `${m[1]}*${m[2]}`;
  return String(s).trim().toLowerCase();
}

function normText(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseNum(s) {
  if (s == null) return null;
  const cleaned = String(s).trim().replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseDoors(s) {
  if (!s) return null;
  const t = String(s).trim();
  const plus = t.match(/^(\d+)\s*\+\s*(\d+)$/);
  if (plus) return Number(plus[1]) + Number(plus[2]);
  const n = parseNum(t);
  return n != null && n >= 1 && n <= 9 ? Math.round(n) : null;
}

function saneDim(n, min, max) {
  return n != null && n >= min && n <= max ? Math.round(n) : null;
}

function updateRange(target, key, val) {
  if (val == null) return;
  if (!target[key]) {
    target[key] = [val, val];
  } else {
    if (val < target[key][0]) target[key][0] = val;
    if (val > target[key][1]) target[key][1] = val;
  }
}

function collapseRange(r) {
  if (!r) return null;
  return r[0] === r[1] ? r[0] : r;
}

function isIsoDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s);
}

console.log('1) A indexar TAS_Emission.csv...');
const emByChTa = new Map();
let emHeader = null;
let emRows = 0;
let emSkipped = 0;
for (const row of parseCsv(path.join(ASTRA_DIR, 'TAS_Emission.csv'), { quoteAware: true })) {
  if (!emHeader) { emHeader = row; continue; }
  if (row.length !== emHeader.length) { emSkipped++; continue; }
  emRows++;
  const chTa = row[0]?.trim();
  if (!chTa) continue;
  const get = (i) => row[i];
  const entry = {
    gearbox: get(6)?.trim() || null,
    fuelConsWltp: parseNum(get(13)),
    co2Wltp: parseNum(get(14)),
    elecWhKmWltp: parseNum(get(15)),
    elecRangeWltpFrom: parseNum(get(77)),
    elecRangeWltpTo: parseNum(get(78)),
    soundDriveByDb: parseNum(get(65)),
    soundStationaryDb: parseNum(get(66)),
    euroCode: get(32)?.trim() || get(31)?.trim() || null,
  };
  const prev = emByChTa.get(chTa);
  if (!prev) {
    emByChTa.set(chTa, {
      ...entry,
      co2WltpRange: entry.co2Wltp != null ? [entry.co2Wltp, entry.co2Wltp] : null,
      fuelConsWltpRange: entry.fuelConsWltp != null ? [entry.fuelConsWltp, entry.fuelConsWltp] : null,
      elecWhKmWltpRange: entry.elecWhKmWltp != null ? [entry.elecWhKmWltp, entry.elecWhKmWltp] : null,
    });
  } else {
    updateRange(prev, 'co2WltpRange', entry.co2Wltp);
    updateRange(prev, 'fuelConsWltpRange', entry.fuelConsWltp);
    updateRange(prev, 'elecWhKmWltpRange', entry.elecWhKmWltp);
    if (prev.elecRangeWltpFrom == null) prev.elecRangeWltpFrom = entry.elecRangeWltpFrom;
    if (entry.elecRangeWltpTo != null && (prev.elecRangeWltpTo == null || entry.elecRangeWltpTo > prev.elecRangeWltpTo)) {
      prev.elecRangeWltpTo = entry.elecRangeWltpTo;
    }
    if (prev.soundDriveByDb == null) prev.soundDriveByDb = entry.soundDriveByDb;
    if (!prev.euroCode && entry.euroCode) prev.euroCode = entry.euroCode;
  }
}
console.log(`   TAS_Emission: ${emRows} linhas, ${emByChTa.size} chTypeApprovalNumber unicos, ${emSkipped} ignoradas`);

console.log('2) A processar TAS_Automobil.csv (M1/M1G ativos)...');
let tasHeader = null;
let tasRows = 0, tasM1 = 0, tasActive = 0, tasSkipped = 0;
const tasByKey = new Map();
const tasIdx = new Map();
for (const row of parseCsv(path.join(ASTRA_DIR, 'TAS_Automobil.csv'), { quoteAware: true })) {
  if (!tasHeader) {
    tasHeader = row;
    tasHeader.forEach((h, i) => tasIdx.set(h, i));
    continue;
  }
  if (row.length !== tasHeader.length) { tasSkipped++; continue; }
  tasRows++;
  const get = (k) => row[tasIdx.get(k)] ?? '';
  const cat = get('vehicleCategoryCode').trim();
  if (cat !== 'M1' && cat !== 'M1G') continue;
  tasM1++;
  if (get('cancelationDate').trim()) continue;
  tasActive++;
  const chTa = get('chTypeApprovalNumber').trim();
  const taRaw = get('typeApprovalNumber').trim();
  const taBase = normalizeTypeApprovalBase(taRaw);
  const make = get('makeName').trim();
  const commercialName = get('commercialName').trim();
  const variant = get('variant').trim();
  const em = emByChTa.get(chTa);
  const key = `${taBase}|${normText(make)}|${normText(commercialName)}|${variant}`;
  let agg = tasByKey.get(key);
  const appDate = get('dateOfApproval').trim();
  const lastMod = get('dateOfLastChange').trim();
  if (!agg) {
    agg = {
      source: 'astra_tas',
      typeApprovalBase: taBase || null,
      typeApprovalRaw: taRaw || null,
      chTypeApprovals: [],
      category: cat,
      make,
      makeNorm: normText(make),
      commercialName,
      commercialNameNorm: normText(commercialName),
      type: get('type').trim() || null,
      variant: variant || null,
      bodyCode: get('chVehicleBodyFormCode').trim() || null,
      fuel: get('chFuelType').trim() || null,
      driveType: get('driveType').trim() || null,
      offVehicleCharging: get('offVehicleChargingIndex').trim() || null,
      doors: parseDoors(get('chNrOfDoors')),
      seatsRange: null,
      mirrorPosition: get('chPositionOfMirrors').trim() || null,
      lengthMm: null,
      widthMm: null,
      heightMm: null,
      wheelbaseMm: null,
      frontOverhangMm: null,
      rearOverhangMm: null,
      axleTrack1Mm: null,
      axleTrack2Mm: null,
      runningOrderKg: null,
      maxMassKg: null,
      towingBrakedKg: parseNum(get('chTechPermTowMassBrakedTrailAutom')) || parseNum(get('chTechPermTowMassBrakedTrailMech')),
      towingUnbrakedKg: parseNum(get('chTechPermTowMassUnbrTrailerAutom')) || parseNum(get('chTechPermTowMassUnbrTrailerMech')),
      roofLoadKg: parseNum(get('chTechnicallyPermMassRoof')),
      powerKw: null,
      continuousPowerKw: null,
      torqueNm: null,
      engineCapacityCc: parseNum(get('engineCapacity')),
      cylinders: parseNum(get('numberOfCylinders')),
      topSpeedKmh: null,
      wltpFuelL100: null,
      wltpCo2Gkm: null,
      wltpElecWhKm: null,
      wltpElecRangeKm: null,
      soundDriveByDb: null,
      euroLevel: null,
      tyreRimsSample: get('chTyreRims').trim().slice(0, 180) || null,
      firstApprovalDate: isIsoDate(appDate) ? appDate : null,
      latestApprovalDate: isIsoDate(appDate) ? appDate : null,
      latestChange: isIsoDate(lastMod) ? lastMod : null,
      recordCount: 0,
    };
    tasByKey.set(key, agg);
  }
  agg.recordCount++;
  if (chTa && agg.chTypeApprovals.length < 10 && !agg.chTypeApprovals.includes(chTa)) {
    agg.chTypeApprovals.push(chTa);
  }
  updateRange(agg, 'lengthMm', saneDim(parseNum(get('lengthMinimum')), 2000, 7500));
  updateRange(agg, 'lengthMm', saneDim(parseNum(get('lengthMaximum')), 2000, 7500));
  updateRange(agg, 'widthMm', saneDim(parseNum(get('widthMinimum')), 1200, 2600));
  updateRange(agg, 'widthMm', saneDim(parseNum(get('widthMaximum')), 1200, 2600));
  updateRange(agg, 'heightMm', saneDim(parseNum(get('heightMinimum')), 1000, 3200));
  updateRange(agg, 'heightMm', saneDim(parseNum(get('heightMaximum')), 1000, 3200));
  updateRange(agg, 'wheelbaseMm', saneDim(parseNum(get('axleSpacingMinimum12')), 1500, 5000));
  updateRange(agg, 'wheelbaseMm', saneDim(parseNum(get('axleSpacingMaximum12')), 1500, 5000));
  updateRange(agg, 'frontOverhangMm', saneDim(parseNum(get('chFrontOverhangMinimum')), 200, 2000));
  updateRange(agg, 'frontOverhangMm', saneDim(parseNum(get('chFrontOverhangMaximum')), 200, 2000));
  updateRange(agg, 'rearOverhangMm', saneDim(parseNum(get('rearOverhangMinimum')), 200, 2200));
  updateRange(agg, 'rearOverhangMm', saneDim(parseNum(get('rearOverhangMaximum')), 200, 2200));
  updateRange(agg, 'axleTrack1Mm', saneDim(parseNum(get('axleTrackMinimum1')), 1000, 2100));
  updateRange(agg, 'axleTrack1Mm', saneDim(parseNum(get('axleTrackMaximum1')), 1000, 2100));
  updateRange(agg, 'axleTrack2Mm', saneDim(parseNum(get('axleTrackMinimum2')), 1000, 2100));
  updateRange(agg, 'axleTrack2Mm', saneDim(parseNum(get('axleTrackMaximum2')), 1000, 2100));
  updateRange(agg, 'seatsRange', parseNum(get('chNrOfSeatingPositionsMinimum')));
  updateRange(agg, 'seatsRange', parseNum(get('chNrOfSeatingPositionsMaximum')));
  updateRange(agg, 'runningOrderKg', saneDim(parseNum(get('chMassOfTheVehicleInRunningOrderMinimum')), 400, 4500));
  updateRange(agg, 'runningOrderKg', saneDim(parseNum(get('chMassOfTheVehicleInRunningOrderMaximum')), 400, 4500));
  updateRange(agg, 'maxMassKg', saneDim(parseNum(get('technicallyPermissibleMaximumLadenMassMinimum')), 600, 5500));
  updateRange(agg, 'maxMassKg', saneDim(parseNum(get('technicallyPermissibleMaximumLadenMassMaximum')), 600, 5500));
  updateRange(agg, 'powerKw', parseNum(get('maximumNetPower')));
  updateRange(agg, 'continuousPowerKw', parseNum(get('maximumContinuousRatedPower')));
  updateRange(agg, 'torqueNm', parseNum(get('maximumTorque')));
  const vmax = Math.max(
    parseNum(get('maximumSpeedMechanicGearboxFrom')) || 0,
    parseNum(get('maximumSpeedMechanicGearboxTo')) || 0,
    parseNum(get('maximumSpeedAutomaticGearboxFrom')) || 0,
    parseNum(get('maximumSpeedAutomaticGearboxTo')) || 0,
  );
  if (vmax >= 80 && vmax <= 450) updateRange(agg, 'topSpeedKmh', vmax);
  if (isIsoDate(appDate)) {
    if (!agg.firstApprovalDate || appDate < agg.firstApprovalDate) agg.firstApprovalDate = appDate;
    if (!agg.latestApprovalDate || appDate > agg.latestApprovalDate) agg.latestApprovalDate = appDate;
  }
  if (isIsoDate(lastMod) && (!agg.latestChange || lastMod > agg.latestChange)) agg.latestChange = lastMod;
  if (em) {
    if (em.fuelConsWltpRange) { updateRange(agg, 'wltpFuelL100', em.fuelConsWltpRange[0]); updateRange(agg, 'wltpFuelL100', em.fuelConsWltpRange[1]); }
    if (em.co2WltpRange) { updateRange(agg, 'wltpCo2Gkm', em.co2WltpRange[0]); updateRange(agg, 'wltpCo2Gkm', em.co2WltpRange[1]); }
    if (em.elecWhKmWltpRange) { updateRange(agg, 'wltpElecWhKm', em.elecWhKmWltpRange[0]); updateRange(agg, 'wltpElecWhKm', em.elecWhKmWltpRange[1]); }
    updateRange(agg, 'wltpElecRangeKm', em.elecRangeWltpFrom);
    updateRange(agg, 'wltpElecRangeKm', em.elecRangeWltpTo);
    if (agg.soundDriveByDb == null && em.soundDriveByDb != null) agg.soundDriveByDb = em.soundDriveByDb;
    if (!agg.euroLevel && em.euroCode) agg.euroLevel = em.euroCode;
  }
}

const tasOut = [...tasByKey.values()].map((r) => ({
  ...r,
  seats: collapseRange(r.seatsRange),
  seatsRange: undefined,
  lengthMm: collapseRange(r.lengthMm),
  widthMm: collapseRange(r.widthMm),
  heightMm: collapseRange(r.heightMm),
  wheelbaseMm: collapseRange(r.wheelbaseMm),
  frontOverhangMm: collapseRange(r.frontOverhangMm),
  rearOverhangMm: collapseRange(r.rearOverhangMm),
  axleTrack1Mm: collapseRange(r.axleTrack1Mm),
  axleTrack2Mm: collapseRange(r.axleTrack2Mm),
  runningOrderKg: collapseRange(r.runningOrderKg),
  maxMassKg: collapseRange(r.maxMassKg),
  powerKw: collapseRange(r.powerKw),
  continuousPowerKw: collapseRange(r.continuousPowerKw),
  torqueNm: collapseRange(r.torqueNm),
  topSpeedKmh: collapseRange(r.topSpeedKmh),
  wltpFuelL100: collapseRange(r.wltpFuelL100),
  wltpCo2Gkm: collapseRange(r.wltpCo2Gkm),
  wltpElecWhKm: collapseRange(r.wltpElecWhKm),
  wltpElecRangeKm: collapseRange(r.wltpElecRangeKm),
}));
console.log(`   TAS_Automobil: ${tasRows} validas (${tasSkipped} ignoradas), ${tasM1} M1/M1G, ${tasActive} ativas -> ${tasOut.length} variantes agrupadas`);
fs.writeFileSync(path.join(OUT_DIR, 'tas-m1-active.json'), JSON.stringify(tasOut));

console.log('3) A processar eDatenblatt.csv (M1/M1G, sem VIN nem moradas)...');
let edHeader = null;
const edIdx = new Map();
let edRows = 0, edM1 = 0, edSkipped = 0;
const edByKey = new Map();
for (const row of parseCsv(path.join(ASTRA_DIR, 'eDatenblatt.csv'), { quoteAware: true })) {
  if (!edHeader) {
    edHeader = row;
    edHeader.forEach((h, i) => edIdx.set(h, i));
    continue;
  }
  if (row.length !== edHeader.length) { edSkipped++; continue; }
  edRows++;
  const get = (k) => row[edIdx.get(k)] ?? '';
  const cat = get('0.4. VehicleCategoryCode').trim();
  if (cat !== 'M1' && cat !== 'M1G') continue;
  edM1++;
  const taRaw = get('0.2. TypeApprovalNumber').trim();
  const taBase = normalizeTypeApprovalBase(taRaw);
  const make = get('0.1. Make').trim();
  const commercialName = get('0.2.1. CommercialName').trim();
  const variant = get('0.2. Variant').trim();
  const key = `${taBase}|${normText(make)}|${normText(commercialName)}|${variant}`;
  let agg = edByKey.get(key);
  const lastMod = get('LastModified').trim();
  if (!agg) {
    agg = {
      source: 'astra_edatenblatt',
      typeApprovalBase: taBase || null,
      typeApprovalSample: taRaw || null,
      category: cat,
      make,
      makeNorm: normText(make),
      commercialName,
      commercialNameNorm: normText(commercialName),
      type: get('0.2. Type').trim() || null,
      variant: variant || null,
      bodyCode: get('38. CodeForBodywork').trim() || null,
      pureElectric: get('23. PureElectricVehIndicator').trim() === 'Y',
      hybridClass: get('23.1. ClassOfHybridVehicleCode').trim() || null,
      fuelCode: get('26. FuelCode').trim() || null,
      doors: parseDoors(get('41. NumberOfDoors')),
      seats: null,
      lengthMm: null,
      widthMm: null,
      heightMm: null,
      wheelbaseMm: null,
      rearOverhangMm: null,
      axleTrack1Mm: null,
      axleTrack2Mm: null,
      runningOrderKg: null,
      actualMassKg: null,
      maxMassKg: null,
      towingBrakedKg: null,
      towingUnbrakedKg: null,
      powerIceKw: null,
      powerEvKw: null,
      continuousPowerKw: null,
      engineCapacityCc: parseNum(get('25. EngineCapacity')),
      cylinders: parseNum(get('24. NumberOfCylinders')),
      topSpeedKmh: null,
      frontalAreaM2: null,
      wltpCo2Gkm: null,
      wltpFuelL100: null,
      wltpElecWhKm: null,
      wltpElecRangeKm: null,
      wltpElecRangeCityKm: null,
      wltpWeightedCo2Gkm: null,
      wltpWeightedFuelL100: null,
      wltpPhevElecWhKm: null,
      wltpPhevRangeKm: null,
      euroLevel: get('47. ExhaustEmissionLevelEuro').trim() || null,
      latestLastMod: isIsoDate(lastMod) ? lastMod : null,
      sampleCount: 0,
    };
    edByKey.set(key, agg);
  }
  agg.sampleCount++;
  updateRange(agg, 'lengthMm', saneDim(parseNum(get('5. Length')), 2000, 7500));
  updateRange(agg, 'widthMm', saneDim(parseNum(get('6. Width')), 1200, 2600));
  updateRange(agg, 'heightMm', saneDim(parseNum(get('7. Height')), 1000, 3200));
  updateRange(agg, 'wheelbaseMm', saneDim(parseNum(get('4. Wheelbase')), 1500, 5000));
  updateRange(agg, 'rearOverhangMm', saneDim(parseNum(get('12. RearOverhang')), 200, 2200));
  updateRange(agg, 'axleTrack1Mm', saneDim(parseNum(get('30. AxleTrack1')), 1000, 2100));
  updateRange(agg, 'axleTrack2Mm', saneDim(parseNum(get('30. AxleTrack2')), 1000, 2100));
  updateRange(agg, 'runningOrderKg', saneDim(parseNum(get('13. MassOfTheVehicleInRunningOrder')), 400, 4500));
  updateRange(agg, 'actualMassKg', saneDim(parseNum(get('13.2. ActualMassOfTheVehicle')), 400, 4500));
  updateRange(agg, 'maxMassKg', saneDim(parseNum(get('16.1. TechnPermMaxLadenMass')), 600, 5500));
  updateRange(agg, 'towingBrakedKg', parseNum(get('18.1. TechPermMaxTowMassDrawbarTrail')) || parseNum(get('18.3. TechPermMaxTowMassCentAxTrail')));
  updateRange(agg, 'towingUnbrakedKg', parseNum(get('18.4. TechPermMaxTowMassUnbrTrailer')));
  updateRange(agg, 'seats', saneDim(parseNum(get('42. NrOfSeatingPositions')), 1, 9));
  updateRange(agg, 'powerIceKw', parseNum(get('27.1. MaximumNetPower')));
  updateRange(agg, 'powerEvKw', parseNum(get('27.3. MaximumNetPowerElectricEngine')));
  updateRange(agg, 'continuousPowerKw', parseNum(get('27.4. MaximumContinuousRatedPowerVeh')));
  const vmax = parseNum(get('29. MaximumSpeed'));
  if (vmax != null && vmax >= 80 && vmax <= 450) updateRange(agg, 'topSpeedKmh', vmax);
  const fa = parseNum(get('47.1.2. FrontalAreaWLTP'));
  if (fa != null && fa >= 1.0 && fa <= 5.0) updateRange(agg, 'frontalAreaM2', Math.round(fa * 1000) / 1000);
  updateRange(agg, 'wltpCo2Gkm', parseNum(get('49. WLTPCombinedCO2')));
  updateRange(agg, 'wltpFuelL100', parseNum(get('49. WLTPCombinedFuelCons')));
  updateRange(agg, 'wltpElecWhKm', parseNum(get('49. WLTPElecEnergyConsPureElectric')));
  const evRange = parseNum(get('49. WLTPElectricRangePureElectric')) || parseNum(get('49. ElectricRange'));
  updateRange(agg, 'wltpElecRangeKm', evRange);
  updateRange(agg, 'wltpElecRangeCityKm', parseNum(get('49. WLTPElectricRangeCityPureElec')));
  updateRange(agg, 'wltpWeightedCo2Gkm', parseNum(get('49. WLTPWeightedCombinedCO2')));
  updateRange(agg, 'wltpWeightedFuelL100', parseNum(get('49. WLTPWeightedCombinedFuelCons')));
  updateRange(agg, 'wltpPhevElecWhKm', parseNum(get('49. WLTPElectEnergyConsExternCharg')));
  const phevRange = parseNum(get('49. WLTPAllElectricRangeExternCharg')) || parseNum(get('49. WLTPElectricRangeExternCharg'));
  updateRange(agg, 'wltpPhevRangeKm', phevRange);
  if (isIsoDate(lastMod) && (!agg.latestLastMod || lastMod > agg.latestLastMod)) agg.latestLastMod = lastMod;
}

const edOut = [...edByKey.values()].map((r) => ({
  ...r,
  seats: collapseRange(r.seats),
  lengthMm: collapseRange(r.lengthMm),
  widthMm: collapseRange(r.widthMm),
  heightMm: collapseRange(r.heightMm),
  wheelbaseMm: collapseRange(r.wheelbaseMm),
  rearOverhangMm: collapseRange(r.rearOverhangMm),
  axleTrack1Mm: collapseRange(r.axleTrack1Mm),
  axleTrack2Mm: collapseRange(r.axleTrack2Mm),
  runningOrderKg: collapseRange(r.runningOrderKg),
  actualMassKg: collapseRange(r.actualMassKg),
  maxMassKg: collapseRange(r.maxMassKg),
  towingBrakedKg: collapseRange(r.towingBrakedKg),
  towingUnbrakedKg: collapseRange(r.towingUnbrakedKg),
  powerIceKw: collapseRange(r.powerIceKw),
  powerEvKw: collapseRange(r.powerEvKw),
  continuousPowerKw: collapseRange(r.continuousPowerKw),
  topSpeedKmh: collapseRange(r.topSpeedKmh),
  frontalAreaM2: collapseRange(r.frontalAreaM2),
  wltpCo2Gkm: collapseRange(r.wltpCo2Gkm),
  wltpFuelL100: collapseRange(r.wltpFuelL100),
  wltpElecWhKm: collapseRange(r.wltpElecWhKm),
  wltpElecRangeKm: collapseRange(r.wltpElecRangeKm),
  wltpElecRangeCityKm: collapseRange(r.wltpElecRangeCityKm),
  wltpWeightedCo2Gkm: collapseRange(r.wltpWeightedCo2Gkm),
  wltpWeightedFuelL100: collapseRange(r.wltpWeightedFuelL100),
  wltpPhevElecWhKm: collapseRange(r.wltpPhevElecWhKm),
  wltpPhevRangeKm: collapseRange(r.wltpPhevRangeKm),
}));
console.log(`   eDatenblatt: ${edRows} validas (${edSkipped} ignoradas), ${edM1} M1/M1G -> ${edOut.length} variantes agrupadas`);
fs.writeFileSync(path.join(OUT_DIR, 'edatenblatt-m1.json'), JSON.stringify(edOut));

const tasByTa = new Map();
for (const r of tasOut) {
  if (!r.typeApprovalBase) continue;
  const arr = tasByTa.get(r.typeApprovalBase) || [];
  arr.push(r);
  tasByTa.set(r.typeApprovalBase, arr);
}
const edByTa = new Map();
for (const r of edOut) {
  if (!r.typeApprovalBase) continue;
  const arr = edByTa.get(r.typeApprovalBase) || [];
  arr.push(r);
  edByTa.set(r.typeApprovalBase, arr);
}

const stats = {
  generatedAt: new Date().toISOString(),
  tasEmission: { rows: emRows, uniqueChTa: emByChTa.size, skipped: emSkipped },
  tasAutomobil: { validRows: tasRows, skipped: tasSkipped, m1Rows: tasM1, activeM1Rows: tasActive, groupedVariants: tasOut.length, uniqueTaBases: tasByTa.size },
  eDatenblatt: { validRows: edRows, skipped: edSkipped, m1Rows: edM1, groupedVariants: edOut.length, uniqueTaBases: edByTa.size },
};
fs.writeFileSync(path.join(OUT_DIR, 'stats.json'), JSON.stringify(stats, null, 2));
console.log('4) Concluido.\n' + JSON.stringify(stats, null, 2));
if (fs.existsSync(RDW_PATH)) {
  console.log('   Para cruzar com RDW + crawler usa: npx tsx server/crossCheckAstra.ts');
}
