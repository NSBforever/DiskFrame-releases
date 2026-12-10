// node website/download.test.mjs
import assert from 'node:assert/strict'
import { pickAssets, mb, headline, mergeHistory, countVersions, countDownloads } from './download.js'

const url = (n) => `https://github.com/NSBforever/DiskFrame-releases/releases/download/v1.6.0/${encodeURIComponent(n)}`
const rel = {
  tag_name: 'v1.6.0',
  assets: [
    { name: 'diskframe-1.6.0-setup.exe.blockmap', size: 1, browser_download_url: url('diskframe-1.6.0-setup.exe.blockmap') },
    { name: 'latest.yml', size: 1, browser_download_url: url('latest.yml') },
    { name: 'diskframe-1.6.0-setup.exe', size: 304379434, browser_download_url: url('diskframe-1.6.0-setup.exe') },
    { name: 'diskframe.1.6.0.exe', size: 261554040, browser_download_url: url('diskframe.1.6.0.exe') }
  ]
}
const got = pickAssets(rel)
assert.equal(got.version, '1.6.0')
assert.equal(got.setup.name, 'diskframe-1.6.0-setup.exe')
assert.equal(got.portable.name, 'diskframe.1.6.0.exe') // GitHub turns the space in "diskframe 1.6.0.exe" into a dot
assert.equal(pickAssets({ ...rel, assets: [{ ...rel.assets[3], name: 'diskframe 1.6.0.exe' }, rel.assets[2]] }).portable.name, 'diskframe 1.6.0.exe')
assert.equal(pickAssets({ message: 'Not Found' }), null) // no release yet: links keep the releases page
assert.equal(pickAssets({ tag_name: 'v1.6.0', assets: [rel.assets[3]] }), null) // no installer: keep the page
assert.equal(pickAssets({ ...rel, assets: [{ ...rel.assets[2], browser_download_url: 'https://evil.example/x.exe' }] }), null)
assert.equal(mb(304379434), '290 MB')
assert.equal(mb(261554040), '249 MB')
// a future 2.4.0 joins the history and the count with no change to the page
const known = [{ v: '1.6.1', d: 'Dec 9', t: 'A new drive page' }, { v: '1.6.0', d: 'Dec 9', t: 'Music, Recycle Bin, signed updates' }]
const gh = [
  { tag_name: 'v2.4.0', name: 'DiskFrame 2.4.0', published_at: '2027-03-14T10:00:00Z', body: '## DiskFrame 2.4.0\r\n### Faster thumbnails\r\n- x\r\n### Updating\r\n- y' },
  { tag_name: 'v2.5.0-beta.1', prerelease: true, published_at: '2027-04-01T10:00:00Z' },
  { tag_name: 'v1.6.1', name: 'DiskFrame 1.6.1', published_at: '2026-12-09T13:19:19Z', body: '### A new drive page' },
  { tag_name: 'v1.6.0', name: 'DiskFrame 1.6.0', published_at: '2026-12-09T11:33:42Z', body: '### Music and voice recordings' }
]
const h = mergeHistory(known, gh)
assert.deepEqual(h.map((r) => r.v), ['2.4.0', '1.6.1', '1.6.0'])
assert.deepEqual(h[0], { v: '2.4.0', d: 'Mar 14', t: 'Faster thumbnails' })
assert.equal(h[2].t, 'Music, Recycle Bin, signed updates') // the page's wording wins
assert.equal(countVersions(gh), 11) // 8 earlier + 1.6.0, 1.6.1, 2.4.0; the beta is left out
assert.equal(countVersions([]), 8)
assert.equal(headline({ name: 'DiskFrame 2.4.0: Faster search', body: '' }), 'Faster search')
assert.deepEqual(mergeHistory([], [{ tag_name: 'v1.10.0', published_at: '2027-01-01T00:00:00Z' }, { tag_name: 'v1.9.0', published_at: '2026-12-31T00:00:00Z' }]).map((r) => r.v), ['1.10.0', '1.9.0'])
// downloads: installers and portables only, plus the 58 from the source repo
const dl = (name, download_count) => ({ name, download_count, browser_download_url: url(name) })
assert.equal(countDownloads([]), 58)
assert.equal(countDownloads([
  { tag_name: 'v2.4.0', assets: [dl('diskframe-2.4.0-setup.exe', 100), dl('diskframe.2.4.0.exe', 20), dl('latest.yml', 900), dl('diskframe-2.4.0-setup.exe.blockmap', 50)] },
  { tag_name: 'v2.5.0', draft: true, assets: [dl('diskframe-2.5.0-setup.exe', 7)] }
]), 178)
console.log('download.js: all checks pass')
