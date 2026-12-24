import { MANUFACTURER_SOURCES } from '../src/services/vehicle/manufacturerSources.ts'

const bare = (host: string) => host.replace(/^www\./i, '').toLowerCase()
const hosts = MANUFACTURER_SOURCES.map((source) => bare(new URL(source.url).hostname))

/** Só permite HTTPS para fabricantes conhecidos ou subdomínios desses hosts. */
export function isAllowedSource(raw: string): boolean {
  try {
    const url = new URL(raw)
    const host = bare(url.hostname)
    return url.protocol === 'https:' && !url.port && !url.username && !url.password && hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))
  } catch {
    return false
  }
}
