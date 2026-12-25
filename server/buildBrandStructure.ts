/**
 * Estrutura os dados por marca e por veículo em `data/sources/marcas.json`.
 *
 *   npm run dados:estrutura
 *
 * Cada marca fica com o site oficial (`sourceUrl`), o grupo, o catálogo de
 * links descobertos (com o modelo identificado) e as fichas dos veículos — cada
 * ficha mantém `brand`, `model`, `sourceUrl` e `updatedAt`. O ficheiro é
 * regenerado automaticamente no fim de `npm run catalogo`, `npm run dados` e
 * `npm run analisar`.
 */
import { writeBrandStructure, BRAND_STRUCTURE_OUT } from './brandStructure'

const file = await writeBrandStructure()
const withVehicles = file.brands.filter((entry) => entry.vehicles.length > 0)
const withCatalog = file.brands.filter((entry) => entry.catalog.length > 0)
const totalVehicles = file.brands.reduce((total, entry) => total + entry.vehicles.length, 0)
const totalLinks = file.brands.reduce((total, entry) => total + entry.catalog.length, 0)
const totalWithSource = file.brands.filter((entry) => entry.sourceUrl).length

console.log(
  `${BRAND_STRUCTURE_OUT}: ${file.brands.length} marcas ` +
    `(${totalWithSource} com site oficial, ${withVehicles.length} com fichas, ` +
    `${withCatalog.length} com catálogo) · ${totalVehicles} veículos · ${totalLinks} links.`,
)
