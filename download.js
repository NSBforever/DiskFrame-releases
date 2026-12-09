// Points every download link at the latest DiskFrame release's files.
// Links ship pointing at the releases page, so they work with script off, offline, rate-limited,
// or before a release exists; this only upgrades them when GitHub answers with matching assets.
const REPO = 'NSBforever/DiskFrame-releases'
const API = `https://api.github.com/repos/${REPO}/releases/latest`

/** Picks the installer and portable exe from a GitHub release JSON. Pure, so it can be tested. */
export function pickAssets(release) {
  if (!release || !Array.isArray(release.assets)) return null
  const version = String(release.tag_name || '').replace(/^v/, '')
  if (!/^\d+\.\d+\.\d+/.test(version)) return null
  const find = (re) =>
    release.assets.find(
      (a) => re.test(a.name) && /^https:\/\/github\.com\//.test(a.browser_download_url)
    )
  const setup = find(/^diskframe-\d+\.\d+\.\d+-setup\.exe$/i)
  const portable = find(/^diskframe[ .]\d+\.\d+\.\d+\.exe$/i)
  if (!setup) return null
  return { version, setup, portable }
}

export const mb = (bytes) => `${Math.round(bytes / 1048576)} MB`

async function run() {
  let rel
  try {
    const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
    if (!r.ok) return
    rel = pickAssets(await r.json())
  } catch {
    return
  }
  if (!rel) return
  for (const a of document.querySelectorAll('[data-dl="setup"]'))
    a.href = rel.setup.browser_download_url
  if (rel.portable)
    for (const a of document.querySelectorAll('[data-dl="portable"]'))
      a.href = rel.portable.browser_download_url
  const set = (sel, text) => {
    for (const el of document.querySelectorAll(sel)) el.textContent = text
  }
  set('[data-dl-version]', rel.version)
  set('[data-dl-size="setup"]', mb(rel.setup.size))
  if (rel.portable) set('[data-dl-size="portable"]', mb(rel.portable.size))
}

if (typeof document !== 'undefined') run()
