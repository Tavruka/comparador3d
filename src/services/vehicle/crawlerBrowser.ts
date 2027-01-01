import { localBrowser, Stagehand, type Page } from '@browserbasehq/stagehand'

type CrawlerResponse = Pick<NonNullable<Awaited<ReturnType<Page['goto']>>>, 'status' | 'headers' | 'url' | 'text'>

export interface CrawlerPage extends Pick<Page, 'url' | 'title' | 'waitForTimeout'> {
  evaluate<R = unknown>(expression: string | (() => R | Promise<R>)): Promise<R>
  goto(url: string, options: { waitUntil: 'domcontentloaded'; timeout: number }): Promise<CrawlerResponse | null>
  onResponse(listener: (response: CrawlerResponse) => unknown): Promise<{ unsubscribe(): Promise<void> }>
}

interface CrawlerBrowser {
  page: CrawlerPage
  close(): Promise<void>
}

export async function openCrawlerBrowser(headless: boolean): Promise<CrawlerBrowser> {
  const engine = process.env.CRAWLER_BROWSER ?? 'stagehand'
  if (engine === 'playwright') return openPlaywright(headless)
  if (engine !== 'stagehand') throw new Error(`CRAWLER_BROWSER inválido: ${engine}`)

  const browser = await localBrowser.launch({ headless, chromiumSandbox: true })
  let stagehand: Stagehand | undefined
  const close = async () => {
    await stagehand?.close().catch(() => undefined)
    await browser.close().catch(() => undefined)
  }
  try {
    stagehand = await Stagehand.create({ browser })
    const page = (await browser.context.activePage()) ?? (await browser.context.newPage())
    return { page, close }
  } catch (error) {
    await close()
    throw error
  }
}

async function openPlaywright(headless: boolean): Promise<CrawlerBrowser> {
  const { chromium } = await import('playwright-core')
  const proxyUrl = process.env.https_proxy || process.env.HTTPS_PROXY
  const proxy = proxyUrl ? new URL(proxyUrl) : undefined
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    headless,
    chromiumSandbox: true,
    proxy: proxy && {
      server: proxy.origin,
      bypass: process.env.no_proxy || process.env.NO_PROXY,
      username: proxy.username ? decodeURIComponent(proxy.username) : undefined,
      password: proxy.password ? decodeURIComponent(proxy.password) : undefined,
    },
  })
  const close = () => browser.close()
  try {
    const page = await browser.newPage()
    return {
      close,
      page: {
        goto: (url, options) => page.goto(url, options),
        evaluate: (expression) => page.evaluate(expression),
        url: async () => page.url(),
        title: () => page.title(),
        waitForTimeout: (ms) => page.waitForTimeout(ms),
        onResponse: async (listener) => {
          page.on('response', listener)
          return { unsubscribe: async () => { page.off('response', listener) } }
        },
      },
    }
  } catch (error) {
    await close().catch(() => undefined)
    throw error
  }
}
