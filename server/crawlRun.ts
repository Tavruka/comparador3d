import { randomUUID } from 'node:crypto'
import { rename, rm, writeFile } from 'node:fs/promises'

export type CrawlStatus = 'ok' | 'parcial' | 'falhou' | 'ignorado'

export interface CrawlReport {
  status: CrawlStatus
  detail: string
  counts?: Record<string, number>
}

export const CRAWL_REPORT_PREFIX = 'CRAWL_REPORT '

export function reportCrawlStep(report: CrawlReport): void {
  console.log(process.env.CRAWL_REPORT === '1'
    ? CRAWL_REPORT_PREFIX + JSON.stringify(report)
    : report.detail)
  process.exitCode = report.status === 'falhou' || report.status === 'parcial' ? 1 : 0
}

/** Mantém a versão anterior legível se a escrita for interrompida. */
export async function writeCrawlJson(file: string, value: unknown): Promise<void> {
  const pending = `${file}.${randomUUID()}.tmp`
  try {
    await writeFile(pending, JSON.stringify(value, null, 2) + '\n', { encoding: 'utf8', flag: 'wx' })
    await rename(pending, file)
  } finally {
    await rm(pending, { force: true })
  }
}
