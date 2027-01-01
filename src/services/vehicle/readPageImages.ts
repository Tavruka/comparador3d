import type { CrawlerPage } from './crawlerBrowser'
import type { RawImage } from './imageCandidates'

/** Desce a página para acordar o lazy-load e lê img, source e meta tags. */
export async function readPageImages(page: Pick<CrawlerPage, 'evaluate' | 'waitForTimeout'>): Promise<RawImage[]> {
  for (let step = 1; step <= 8; step++) {
    await page.evaluate(`window.scrollTo(0, document.body.scrollHeight * ${step} / 8)`)
    await page.waitForTimeout(250)
  }
  return page.evaluate(() => {
    const out: { src?: string | null; srcset?: string | null; alt?: string | null }[] = []
    for (const img of document.querySelectorAll('img')) {
      const alt = img.getAttribute('alt')
      for (const src of [img.currentSrc || img.src, img.getAttribute('data-src')]) out.push({ src, alt })
      for (const name of ['srcset', 'data-srcset']) out.push({ srcset: img.getAttribute(name), alt })
    }
    for (const source of document.querySelectorAll('source')) {
      const alt = source.parentElement?.querySelector('img')?.getAttribute('alt')
      out.push({ srcset: source.getAttribute('srcset') ?? source.getAttribute('data-srcset'), alt })
    }
    for (const meta of document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')) {
      out.push({ src: meta.getAttribute('content') })
    }
    return out
  })
}
