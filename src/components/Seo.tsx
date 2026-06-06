import { useEffect } from 'react'
import { SITE, pageMeta, isKnownPath } from '../seo'

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

/** Sets document title + meta/OG/Twitter/canonical + breadcrumb JSON-LD per route. */
export default function Seo({ path }: { path: string }) {
  useEffect(() => {
    const meta = pageMeta(path)
    const known = isKnownPath(path)
    const url = SITE.url + (path === '/' ? '/' : path)

    document.title = meta.title
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description)
    upsertLink('canonical', url)
    // keep unknown / 404 routes out of the index
    upsertMeta('meta[name="robots"]', 'name', 'robots', known ? 'index,follow' : 'noindex,follow')

    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title)
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description)
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', url)
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', SITE.ogImage)
    upsertMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', meta.title)

    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title)
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description)
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', SITE.ogImage)

    // breadcrumb structured data
    const crumbs = [{ name: SITE.name, item: SITE.url + '/' }]
    if (path !== '/') crumbs.push({ name: meta.title.split(' — ')[0].split(' | ')[0], item: url })
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        item: c.item,
      })),
    }
    let script = document.getElementById('ld-breadcrumb')
    if (!script) {
      script = document.createElement('script')
      script.id = 'ld-breadcrumb'
      ;(script as HTMLScriptElement).type = 'application/ld+json'
      document.head.appendChild(script)
    }
    script.textContent = JSON.stringify(ld)

    // per-page article structured data (content pages only)
    let art = document.getElementById('ld-article')
    if (path !== '/') {
      const article = {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: meta.title.split(' | ')[0],
        description: meta.description,
        url,
        inLanguage: 'en',
        image: SITE.ogImage,
        isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url + '/' },
        publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url + '/' },
      }
      if (!art) {
        art = document.createElement('script')
        art.id = 'ld-article'
        ;(art as HTMLScriptElement).type = 'application/ld+json'
        document.head.appendChild(art)
      }
      art.textContent = JSON.stringify(article)
    } else if (art) {
      art.remove()
    }
  }, [path])

  return null
}
