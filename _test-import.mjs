console.log('Testing dynamic import of torrent.ts...')
try {
  const mod = await import('./packages/server/src/streaming/torrent.js')
  console.log('Import succeeded. Exports:', Object.keys(mod))
} catch (e) {
  console.error('Import failed:', e.message)
}
