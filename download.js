// Keeps the page in step with the newest DiskFrame release on GitHub, with no rebuild or redeploy:
// download links, version, file names and sizes, the release history and the version count.
// The page ships with the last known values, so it still works with script off, offline,
// rate-limited (60 requests an hour per visitor) or when GitHub is down; this only updates them.
const REPO = 'NSBforever/DiskFrame-releases'
const API = `https://api.github.com/repos/${REPO}/releases?per_page=20`

// Versions shipped before the releases repo existed (1.6.0 was its first release).
const EARLIER = ['1.0.0', '1.0.1', '1.1.0', '1.2.1', '1.3.0', '1.4.0', '1.4.1', '1.5.0']
// Installer and portable downloads of 1.0.1 to 1.6.1 from the source repo, counted on 2026-12-10
// because the browser can't read them there once it goes private.
const EARLIER_DOWNLOADS = 58
const SETUP = /^diskframe-\d+\.\d+\.\d+-setup\.exe$/i
const PORTABLE = /^diskframe[ .]\d+\.\d+\.\d+\.exe$/i

const ver = (tag) => String(tag || '').replace(/^v/, '')
const isVer = (v) => /^\d+\.\d+\.\d+$/.test(v)
const cmp = (a, b) => {
  const x = a.split('.').map(Number),
    y = b.split('.').map(Number)
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]
}

/** Picks the installer and portable exe from a GitHub release JSON. Pure, so it can be tested. */
export function pickAssets(release) {
  if (!release || !Array.isArray(release.assets)) return null
  const version = ver(release.tag_name)
  if (!isVer(version)) return null
  const find = (re) =>
    release.assets.find(
      (a) => re.test(a.name) && /^https:\/\/github\.com\//.test(a.browser_download_url)
    )
  const setup = find(SETUP)
  const portable = find(PORTABLE)
  if (!setup) return null
  return { version, setup, portable }
}

export const mb = (bytes) => `${Math.round(bytes / 1048576)} MB`

/** A release's one-line summary: its first "### " heading that names a change, else its title. */
export function headline(release) {
  const skip = /^(updating|fixes|known limitations|privacy|security)$/i
  for (const m of String(release.body || '').matchAll(/^###\s+(.+)$/gm)) {
    const h = m[1].trim()
    if (!skip.test(h)) return h
  }
  return (
    String(release.name || '').replace(/^DiskFrame\s+v?[\d.]+\s*[:\-–]?\s*/i, '') || 'Release notes'
  )
}

/**
 * Merges the history the page shipped with ({v, d, t}) with GitHub's releases, newest first.
 * The page's own wording wins for a version it already lists. Pure, so it can be tested.
 */
export function mergeHistory(known, releases) {
  const byV = new Map(known.map((k) => [k.v, k]))
  for (const r of releases) {
    const v = ver(r.tag_name)
    if (r.draft || r.prerelease || !isVer(v) || byV.has(v)) continue
    const d = new Date(r.published_at).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    })
    byV.set(v, { v, d, t: headline(r) })
  }
  return [...byV.values()].sort((a, b) => cmp(a.v, b.v))
}

/** How many versions have shipped: the earlier ones plus every published release. */
export function countVersions(releases) {
  const all = new Set(EARLIER)
  for (const r of releases)
    if (!r.draft && !r.prerelease && isVer(ver(r.tag_name))) all.add(ver(r.tag_name))
  return all.size
}

/** Every download of an installer or portable exe (update checks and blockmaps left out). */
export function countDownloads(releases) {
  let n = EARLIER_DOWNLOADS
  for (const r of releases)
    if (!r.draft)
      for (const a of r.assets || [])
        if (SETUP.test(a.name) || PORTABLE.test(a.name)) n += a.download_count || 0
  return n
}

const WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
  'Twenty'
]

async function run() {
  let list
  try {
    const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
    if (!r.ok) return
    list = await r.json()
  } catch {
    return
  }
  if (!Array.isArray(list)) return
  const set = (sel, text) => {
    for (const el of document.querySelectorAll(sel)) el.textContent = text
  }

  // the newest published release that carries an installer
  const rel = list
    .filter((r) => !r.draft && !r.prerelease)
    .map(pickAssets)
    .find(Boolean)
  if (rel) {
    for (const a of document.querySelectorAll('[data-dl="setup"]'))
      a.href = rel.setup.browser_download_url
    set('[data-dl-version]', rel.version)
    set('[data-dl-size="setup"]', mb(rel.setup.size))
    set('[data-dl-name="setup"]', rel.setup.name)
    if (rel.portable) {
      for (const a of document.querySelectorAll('[data-dl="portable"]'))
        a.href = rel.portable.browser_download_url
      set('[data-dl-size="portable"]', mb(rel.portable.size))
      set('[data-dl-name="portable"]', rel.portable.name)
    }
  }

  const n = countVersions(list)
  set('[data-release-count]', WORDS[n] || String(n))
  set('[data-downloads]', countDownloads(list).toLocaleString('en-US'))

  // the release history: the page's rows, plus any newer release, newest six shown
  for (const ol of document.querySelectorAll('ol[data-releases]')) {
    const known = [...ol.children].map((li) => {
      const [v, d, t] = [...li.children].map((s) => s.textContent)
      return { v, d, t }
    })
    const rows = mergeHistory(known, list).slice(0, known.length)
    ol.replaceChildren(
      ...rows.map((row) => {
        const li = document.createElement('li')
        for (const [cls, text] of [
          ['v', row.v],
          ['d', row.d],
          ['', row.t]
        ]) {
          const s = document.createElement('span')
          if (cls) s.className = cls
          s.textContent = text
          li.append(s)
        }
        return li
      })
    )
  }
}

if (typeof document !== 'undefined') run()
