// node website/download.test.mjs
import assert from 'node:assert/strict'
import { pickAssets, mb } from './download.js'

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
console.log('download.js: all checks pass')
