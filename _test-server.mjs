import WebTorrent from 'webtorrent'
const client = new WebTorrent()

const TRACKERS = [
  'wss://tracker.btorrent.xyz',
  'wss://tracker.openwebtorrent.com',
  'wss://tracker.fastcast.nz',
  'wss://tracker.henker.com',
  'wss://tracker.bear.sh',
  'wss://tracker.nickkolok.com',
  'udp://tracker.opentrackr.org:1337/announce',
  'udp://tracker.openbittorrent.com:6969/announce',
  'udp://tracker.torrent.eu.org:451/announce',
  'udp://exodus.desync.com:6969/announce',
  'udp://tracker.moeking.me:6969/announce',
]

function magnetURI(infoHash) {
  let uri = `magnet:?xt=urn:btih:${infoHash}`
  for (const tr of TRACKERS) {
    uri += `&tr=${encodeURIComponent(tr)}`
  }
  return uri
}

const infoHash = 'a086ce4afabbd8ab949662e30134a49e22d1f0c7'
const uri = magnetURI(infoHash)
console.log('Magnet:', uri.slice(0, 120) + '...')
console.log('Adding torrent...')

const torrent = client.add(uri)

torrent.on('metadata', () => {
  console.log('Metadata! Files:', torrent.files.length, 'Peers:', torrent.numPeers, 'Ready:', torrent.ready)
})

torrent.on('error', e => { console.error('Torrent error:', e.message) })
torrent.on('warning', w => { console.log('Torrent warning:', typeof w === 'string' ? w : w.message) })

let checkCount = 0
const interval = setInterval(() => {
  checkCount++
  const peers = torrent.numPeers + (torrent.wires ? torrent.wires.filter(w => w.amChoking).length : 0)
  console.log(`Check #${checkCount} - Peers: ${peers}, Ready: ${torrent.ready}, Wires: ${torrent.wires?.length || 0}`)
  if (torrent.ready && peers > 0 && checkCount >= 5) {
    clearInterval(interval)
    clearTimeout(timeout)
    console.log('SUCCESS: Found peers!')
    client.destroy(() => process.exit(0))
  }
}, 5000)

const timeout = setTimeout(() => {
  clearInterval(interval)
  const peers = torrent.numPeers + (torrent.wires ? torrent.wires.filter(w => w.amChoking).length : 0)
  console.log(`TIMEOUT - Peers: ${peers}, Ready: ${torrent.ready}`)
  client.destroy(() => process.exit(1))
}, 30000)
