// Simulate what the server does - dynamic import
try {
  const { streamTorrentHandler } = await import('./packages/server/src/streaming/torrent.js')
  console.log('streamTorrentHandler:', typeof streamTorrentHandler)
} catch(e) {
  console.error('FAILED:', e.message)
}
