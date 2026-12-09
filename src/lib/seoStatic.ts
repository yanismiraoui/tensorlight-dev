// Build time only (entry-server.tsx exports these to scripts/prerender.mjs):
// each page's <head> tags and structured data, the sitemap and llms.txt, all
// generated from src/seo.ts so the static HTML and the browser never disagree.
import {
  SITE,
  ROUTES,
  OG_SIZE,
  NOT_FOUND_META,
  pageMeta,
  canonicalUrl,
  shortTitle,
  ogImage,
  ogAlt,
  lastRevised,
  ogFile,
} from '../seo'

export { ROUTES, ogFile }
import { GLOSSARY } from '../data/glossary'
import { GLOSSARY_PAGES, GLOSSARY_PAGE_BY_SLUG, glossaryDefFor } from '../data/glossaryPages'
import { LESSONS } from '../data/lessons'
import { GUIDE, GUIDE_GROUPS, STOPS, guideStep, type GuideGroup } from './guide'
import { LLMS } from '../data/llms'
import { modelForPath, modelPath, sizeLine } from './modelPages'
import { DEVICES } from '../data/hardware'
import { deviceForPath, hardwarePath, fullName, fmtBW } from './hardwarePages'
import { answers as modelAnswers } from '../pages/ModelPage'
import { deviceAnswers } from '../pages/HardwarePage'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// JSON inside <script> must not be able to close the tag
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')

const ID = {
  site: `${SITE.url}/#website`,
  author: `${SITE.url}/#author`,
  terms: `${SITE.url}/glossary#terms`,
}

const termPage = (path: string) => GLOSSARY_PAGE_BY_SLUG[path.replace(/^\/glossary\//, '')]
const pageBySlugId = new Map(GLOSSARY_PAGES.map((p) => [p.glossaryId, p.slug]))
const termUrl = (id: string) =>
  pageBySlugId.has(id) ? canonicalUrl(`/glossary/${pageBySlugId.get(id)}`) : `${canonicalUrl('/glossary')}#term-${id}`

/** the name a page goes by in a breadcrumb trail */
function crumbName(path: string): string {
  if (path === '/glossary') return 'Glossary'
  const term = termPage(path)
  if (term) return term.headline
  const model = modelForPath(path)
  if (model) return model.name
  const device = deviceForPath(path)
  if (device) return fullName(device)
  return guideStep(path)?.label ?? shortTitle(path)
}

function breadcrumbs(path: string) {
  const trail = [{ name: SITE.name, item: SITE.url + '/' }]
  if (path.startsWith('/glossary/')) trail.push({ name: 'Glossary', item: canonicalUrl('/glossary') })
  if (modelForPath(path)) trail.push({ name: crumbName('/models'), item: canonicalUrl('/models') })
  if (deviceForPath(path)) trail.push({ name: crumbName('/silicon'), item: canonicalUrl('/silicon') })
  trail.push({ name: crumbName(path), item: canonicalUrl(path) })
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl(path)}#breadcrumbs`,
    itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })),
  }
}

const termSet = (withTerms: boolean) => ({
  '@type': 'DefinedTermSet',
  '@id': ID.terms,
  name: 'TensorLight glossary of AI hardware terms',
  url: canonicalUrl('/glossary'),
  ...(withTerms && {
    hasDefinedTerm: GLOSSARY.map((g) => ({
      '@type': 'DefinedTerm',
      name: g.term,
      ...(g.aliases?.length && { alternateName: g.aliases }),
      description: g.def,
      url: termUrl(g.id),
    })),
  }),
})

/** schema.org graph for a page: the site, its author, and what the page is */
export function jsonLd(path: string) {
  const url = canonicalUrl(path)
  const meta = pageMeta(path)
  // no dateModified: revisions are only known to the month (data/lessons.ts),
  // and Google wants a full date there; the sitemap carries the month instead
  const image = { '@type': 'ImageObject', url: ogImage(path), ...OG_SIZE }
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': ID.site,
      url: SITE.url + '/',
      name: SITE.name,
      alternateName: `${SITE.name} — ${SITE.tagline}`,
      description: SITE.description,
      inLanguage: 'en',
      publisher: { '@id': ID.author },
    },
    { '@type': 'Person', '@id': ID.author, name: SITE.author, url: SITE.authorUrl },
  ]

  if (path === '/') {
    graph.push({
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: meta.title,
      description: meta.description,
      inLanguage: 'en',
      isPartOf: { '@id': ID.site },
      primaryImageOfPage: image,
      mainEntity: {
        '@type': 'ItemList',
        name: 'The TensorLight guide, in reading order',
        itemListElement: GUIDE.filter((s) => s.path !== '/').map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: s.label,
          description: s.short,
          url: canonicalUrl(s.path),
        })),
      },
    })
    return { '@context': 'https://schema.org', '@graph': graph }
  }

  const term = termPage(path)
  const lesson = LESSONS[path]
  graph.push({
    '@type': 'TechArticle',
    '@id': `${url}#article`,
    headline: shortTitle(path).slice(0, 110),
    description: meta.description,
    url,
    mainEntityOfPage: url,
    image,
    inLanguage: 'en',
    author: { '@id': ID.author },
    publisher: { '@id': ID.author },
    isPartOf: { '@id': ID.site },
    ...(guideStep(path)?.group && { articleSection: guideStep(path)!.group }),
    ...(modelForPath(path) && { articleSection: guideStep('/models')?.group }),
    ...(deviceForPath(path) && { articleSection: guideStep('/silicon')?.group }),
    // the page's three takeaways, as a summary
    ...(lesson && { abstract: lesson.recap.join(' ') }),
    ...(term && { about: { '@id': `${url}#term` } }),
    ...(path === '/glossary' && { mainEntity: { '@id': ID.terms } }),
  })
  graph.push(breadcrumbs(path))
  // a model's or a chip's four short answers, as the questions people search
  const model = modelForPath(path)
  const device = deviceForPath(path)
  const faq = model ? modelAnswers(model) : device ? deviceAnswers(device) : null
  if (faq) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    })
  }
  if (path === '/glossary') graph.push(termSet(true))
  if (term) {
    graph.push({
      '@type': 'DefinedTerm',
      '@id': `${url}#term`,
      name: term.headline,
      description: glossaryDefFor(term),
      url,
      inDefinedTermSet: termSet(false),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

/** everything that goes in a page's <head> besides the shared charset/fonts/icons */
export function headTags(path: string): string {
  const known = ROUTES.includes(path)
  const meta = known ? pageMeta(path) : NOT_FOUND_META
  const url = canonicalUrl(path)
  const image = known ? ogImage(path) : SITE.ogImage
  const alt = known ? ogAlt(path) : `${SITE.name}: ${SITE.tagline}`
  const t = esc(meta.title)
  const d = esc(meta.description)
  const tags = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    known
      ? `<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1" />`
      : `<meta name="robots" content="noindex,follow" />`,
    known && `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${path === '/' || !known ? 'website' : 'article'}" />`,
    `<meta property="og:site_name" content="${SITE.name}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    known && `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="${OG_SIZE.width}" />`,
    `<meta property="og:image:height" content="${OG_SIZE.height}" />`,
    `<meta property="og:image:alt" content="${esc(alt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<meta name="twitter:image:alt" content="${esc(alt)}" />`,
    known && `<script type="application/ld+json" id="ld" data-path="${esc(path)}">${json(jsonLd(path))}</script>`,
  ]
  return tags.filter(Boolean).join('\n    ')
}

/** sitemap.xml: every indexable page and the month its content last changed */
export function sitemapXml(): string {
  const urls = ROUTES.map((r) => {
    const mod = lastRevised(r)
    return `  <url><loc>${canonicalUrl(r)}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

/** /llms.txt (llmstxt.org): a plain map of the site for language models */
export function llmsTxt(): string {
  const line = (path: string, name: string) => {
    const lesson = LESSONS[path]
    const answers = lesson ? ` Answers: ${lesson.asks.join(' ')}` : ''
    return `- [${name}](${canonicalUrl(path)}): ${pageMeta(path).description}${answers}`
  }
  const groups: GuideGroup[] = ['How it works', 'What exists', 'The industry']
  const out = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `A free, interactive field guide in ${STOPS.length} stops, meant to be read in order: first the physics of one chip, then the hardware that exists, then the industry around it. Every number on the site is worked out from published specs, and each guide page says when its data was last revised.`,
    '',
    '## Start here',
    '',
    line('/', 'Overview'),
  ]
  for (const g of groups) {
    out.push('', `## ${g}`, '')
    for (const s of GUIDE.filter((x) => x.group === g)) out.push(line(s.path, s.label))
  }
  out.push('', '## Models', '', 'One page per open-weights model: memory needed, which chips hold it, speed and cost.', '')
  for (const m of LLMS) out.push(line(modelPath(m.id), m.name))
  out.push('', '## Hardware', '', 'One page per chip or desk-side machine: which open-weights models it runs, how fast and at what cost.', '')
  for (const d of DEVICES) out.push(line(hardwarePath(d.id), fullName(d)))
  out.push('', '## Reference', '', line('/glossary', 'Glossary'))
  for (const p of GLOSSARY_PAGES) out.push(line(`/glossary/${p.slug}`, p.headline))
  return out.join('\n') + '\n'
}


export interface OgCard {
  file: string
  eyebrow: string
  sub: string
  accent: string
  /** the guide's stops along the bottom of the card, this page's lit */
  stops: { label: string; accent: string; on: boolean }[]
}

const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)).replace(/[,;:—–-]\s*$/, '') + '…')

/** what scripts/og-images.mjs draws for a page (the headline is the page's own <h1>) */
export function ogCard(path: string): OgCard {
  const accentOf = (g: GuideGroup | null) => GUIDE_GROUPS.find((x) => x.name === g)?.accent ?? '#00e5ff'
  const step = guideStep(path)
  const term = termPage(path)
  const i = STOPS.findIndex((s) => s.path === path)
  const stops = STOPS.map((s) => ({ label: s.label, accent: accentOf(s.group), on: path === '/' || s.path === path }))
  if (path === '/')
    return {
      file: ogFile(path),
      eyebrow: SITE.tagline,
      sub: 'Take the chip apart in 3D, then follow it up to the rack, the datacenter and the industry.',
      accent: '#00e5ff',
      stops,
    }
  if (term)
    return { file: ogFile(path), eyebrow: 'Glossary', sub: clip(glossaryDefFor(term), 150), accent: '#ff2d9b', stops }
  const model = modelForPath(path)
  if (model) {
    const at = STOPS.findIndex((s) => s.path === '/models')
    return {
      file: ogFile(path),
      eyebrow: `Models × Hardware · ${model.developer}`,
      sub: `${sizeLine(model)}. How much memory it needs, which chips hold it, how fast it runs and what that costs.`,
      accent: accentOf(guideStep('/models')?.group ?? null),
      stops: stops.map((s, j) => ({ ...s, on: j === at })),
    }
  }
  const device = deviceForPath(path)
  if (device) {
    const at = STOPS.findIndex((s) => s.path === '/silicon')
    return {
      file: ogFile(path),
      eyebrow: `Hardware · ${device.vendor} · ${device.family}`,
      sub: `${device.memGB} GB at ${fmtBW(device.bwTBs)}. Which open-weights models fit on one, how fast they run and what a token costs.`,
      accent: accentOf(guideStep('/silicon')?.group ?? null),
      stops: stops.map((s, j) => ({ ...s, on: j === at })),
    }
  }
  if (path === '/glossary')
    return {
      file: ogFile(path),
      eyebrow: 'Glossary · A to Z',
      sub: `${GLOSSARY.length} terms of AI hardware jargon in plain English, each linked to where the guide shows it.`,
      accent: '#ff2d9b',
      stops,
    }
  return {
    file: ogFile(path),
    eyebrow: `${step?.group ?? ''} · Stop ${i + 1} of ${STOPS.length}`,
    sub: step?.thesis ?? pageMeta(path).description,
    accent: accentOf(step?.group ?? null),
    stops,
  }
}
