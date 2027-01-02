/**
 * Sites oficiais dos fabricantes/importadores em Portugal.
 * Agrupados como na lista do projeto; o crawler parte sempre daqui.
 */

export type ManufacturerGroup = 'compra-online' | 'generalistas' | 'premium' | 'novas-marcas'

export interface ManufacturerSource {
  brand: string
  group: ManufacturerGroup
  /** Página inicial do site oficial ou do importador português. */
  url: string
  /** Configurador português quando o fabricante o serve noutro hostname. */
  configuratorUrl?: string
}

export const MANUFACTURER_SOURCES: ManufacturerSource[] = [
  // 1. Compra ou reserva online direta
  { brand: 'Tesla', group: 'compra-online', url: 'https://www.tesla.com/pt_PT' },
  { brand: 'Polestar', group: 'compra-online', url: 'https://www.polestar.com/pt/' },
  { brand: 'Smart', group: 'compra-online', url: 'https://www.smart.com/pt/' },
  { brand: 'Mercedes-Benz', group: 'compra-online', url: 'https://www.mercedes-benz.pt/' },
  { brand: 'BMW', group: 'compra-online', url: 'https://www.bmw.pt/' },
  { brand: 'Volvo', group: 'compra-online', url: 'https://www.volvocars.com/pt/' },
  { brand: 'Peugeot', group: 'compra-online', url: 'https://www.peugeot.pt/' },
  { brand: 'Citroën', group: 'compra-online', url: 'https://www.citroen.pt/' },

  // 2. Generalistas (configurador e concessionários)
  {
    brand: 'Volkswagen', group: 'generalistas', url: 'https://www.volkswagen.pt/',
    configuratorUrl: 'https://configurador.volkswagen.pt/',
  },
  { brand: 'Renault', group: 'generalistas', url: 'https://www.renault.pt/' },
  { brand: 'Dacia', group: 'generalistas', url: 'https://www.dacia.pt/' },
  { brand: 'Toyota', group: 'generalistas', url: 'https://www.toyota.pt/' },
  { brand: 'Hyundai', group: 'generalistas', url: 'https://www.hyundai.pt/' },
  { brand: 'Kia', group: 'generalistas', url: 'https://kia.pt/' },
  { brand: 'Opel', group: 'generalistas', url: 'https://www.opel.pt/' },
  { brand: 'Fiat', group: 'generalistas', url: 'https://www.fiat.pt/' },
  { brand: 'Ford', group: 'generalistas', url: 'https://www.ford.pt/passageiros' },
  {
    brand: 'SEAT', group: 'generalistas', url: 'https://www.seat.pt/',
    configuratorUrl: 'https://configurador.seat.pt/',
  },
  {
    brand: 'Škoda', group: 'generalistas', url: 'https://www.skoda.pt/',
    configuratorUrl: 'https://configurador.skoda.pt/',
  },
  { brand: 'Nissan', group: 'generalistas', url: 'https://www.nissan.pt/' },
  { brand: 'Mazda', group: 'generalistas', url: 'https://www.mazda.pt/' },
  { brand: 'Honda', group: 'generalistas', url: 'https://honda-automoveis.pt/' },

  // 3. Premium e desportivas
  {
    brand: 'Audi', group: 'premium', url: 'https://www.audi.pt/',
    configuratorUrl: 'https://configurador.audi.pt/',
  },
  { brand: 'CUPRA', group: 'premium', url: 'https://www.cupraofficial.pt/' },
  { brand: 'Lexus', group: 'premium', url: 'https://www.lexus.pt/' },
  { brand: 'MINI', group: 'premium', url: 'https://www.mini.pt/' },
  { brand: 'Alfa Romeo', group: 'premium', url: 'https://www.alfaromeo.pt/' },
  { brand: 'DS Automobiles', group: 'premium', url: 'https://www.dsautomobiles.pt/' },
  { brand: 'Land Rover', group: 'premium', url: 'https://www.landrover.pt/' },
  { brand: 'Jaguar', group: 'premium', url: 'https://www.jaguar.com/pt-pt/' },
  { brand: 'Porsche', group: 'premium', url: 'https://www.porsche.com/portugal/models/' },

  // 4. Novas marcas (elétricas e asiáticas)
  { brand: 'BYD', group: 'novas-marcas', url: 'https://www.byd-auto.pt/' },
  { brand: 'MG', group: 'novas-marcas', url: 'https://www.mgmotor.pt/' },
  { brand: 'XPENG', group: 'novas-marcas', url: 'https://www.xpeng-auto.pt/' },
  { brand: 'Leapmotor', group: 'novas-marcas', url: 'https://www.leapmotor.net/pt-PT' },
  { brand: 'Dongfeng', group: 'novas-marcas', url: 'https://www.dongfeng-auto.pt/' },
  { brand: 'VOYAH', group: 'novas-marcas', url: 'https://www.voyah.pt/' },
  { brand: 'KGM', group: 'novas-marcas', url: 'https://www.kgm.pt/' },
]

function officialHost(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    return url.hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

export function isSameManufacturerSite(url: string, officialUrl: string): boolean {
  const host = officialHost(officialUrl)
  return host !== null && officialHost(url) === host
}

export function isOfficialManufacturerUrl(brand: string, url: string): boolean {
  const brandName = brand.trim().toLowerCase()
  return MANUFACTURER_SOURCES.some(({ brand, url: homeUrl, configuratorUrl }) =>
    brand.toLowerCase() === brandName &&
    (isSameManufacturerSite(url, homeUrl) || (configuratorUrl && isSameManufacturerSite(url, configuratorUrl))),
  )
}
