import WebTorrent from 'webtorrent'
const client = new WebTorrent({ tracker: { wrtc: false } })
const infoHash = 'a086ce4afabbd8ab949662e30134a49e22d1f0c7'
const magnet = 'magnet:?xt=urn:btih:' + infoHash +
  '&tr=' + encodeURIComponent('wss://tracker.btorrent.xyz') +
  '&tr=' + encodeURIComponent('wss://tracker.openwebtorrent.com') +
  '&tr=' + encodeURIComponent('udp://tracker.opentrackr.org:1337/announce') +
  '&tr=' + encodeURIComponent('udp://tracker.openbittorrent.com:6969/announce')
console.log('Adding torrent...')
const torrent = client.add(magnet)
torrent.on('metadata', () => {
  console.log('Metadata! Files:', torrent.files.length, 'Peers:', torrent.numPeers)
})
torrent.on('error', e => console.error('Torrent error:', e.message))
torrent.on('warning', w => console.log('Torrent warning:', typeof w === 'string' ? w : w.message))
setTimeout(() => {
  const peers = torrent.numPeers + (torrent.wires ? torrent.wires.filter(w => w.amChoking).length : 0)
  console.log('After 25s - Peers:', peers, 'Ready:', torrent.ready, 'Files:', torrent.files ? torrent.files.length : 0)
  client.destroy(() => process.exit())
}, 25000)
