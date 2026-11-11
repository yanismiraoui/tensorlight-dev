import { useEffect } from 'react'
import { SITE, pageMeta, isKnownPath, canonicalUrl, ogImage, ogAlt } from '../seo'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) return el?.remove()
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

/**
 * Keeps the head in step with the page as the visitor moves around. Every
 * page's static HTML already carries the full set (lib/seoStatic.ts), so on
 * the first page this changes nothing; the structured data stays as built for
 * the page it describes, and is dropped once the visitor navigates away from it.
 */
export default function Seo({ path: raw }: { path: string }) {
  const path = raw.replace(/\/+$/, '') || '/'
  useEffect(() => {
    const known = isKnownPath(path)
    const meta = pageMeta(path)
    const url = known ? canonicalUrl(path) : null
    const image = known ? ogImage(path) : SITE.ogImage
    const alt = known ? ogAlt(path) : `${SITE.name}: ${SITE.tagline}`

    document.title = meta.title
    setMeta('name', 'description', meta.description)
    setMeta('name', 'robots', known ? 'index,follow,max-image-preview:large,max-snippet:-1' : 'noindex,follow')
    setCanonical(url)

    setMeta('property', 'og:type', path === '/' || !known ? 'website' : 'article')
    setMeta('property', 'og:title', meta.title)
    setMeta('property', 'og:description', meta.description)
    if (url) setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', image)
    setMeta('property', 'og:image:alt', alt)
    setMeta('name', 'twitter:title', meta.title)
    setMeta('name', 'twitter:description', meta.description)
    setMeta('name', 'twitter:image', image)
    setMeta('name', 'twitter:image:alt', alt)

    const ld = document.getElementById('ld')
    if (ld && ld.dataset.path !== path) ld.remove()
  }, [path])

  return null
}
