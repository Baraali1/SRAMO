import { Router, type Request, type Response } from 'express'
import type { AddonManager } from '@sramo/core'
import type { AppDatabase } from '@sramo/core'
import type { ContentType } from '@sramo/core'
import type { ProviderRegistry } from '@sramo/core'
import { streamTorrentHandler } from '../streaming/torrent.js'

function p(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] : (val ?? '')
}

function convertSrtToVtt(srt: string): string {
  const vtt = srt
    .replace(/\r\n/g, '\n')
    .replace(/(\d{2}:\d{2}:\d{2})[,.](\d{3})/g, '$1.$2')
  return `WEBVTT\n\n${vtt}`
}

export function createApiRouter(addonManager: AddonManager, db: AppDatabase, registry?: ProviderRegistry): Router {
  const router = Router()

  // --- Library ---
  router.get('/library', (_req: Request, res: Response) => {
    res.json(db.getLibrary())
  })

  router.post('/library', (req: Request, res: Response) => {
    const { id, type, name, poster } = req.body
    if (!id || !type || !name) {
      res.status(400).json({ error: 'Missing required fields' })
      return
    }
    db.addToLibrary({ id, type, name, poster, added_at: Date.now(), updated_at: Date.now() })
    res.json({ success: true })
  })

  router.delete('/library/:id', (req: Request, res: Response) => {
    db.removeFromLibrary(p(req.params.id))
    res.json({ success: true })
  })

  router.get('/library/:id', (req: Request, res: Response) => {
    res.json({ inLibrary: db.isInLibrary(p(req.params.id)) })
  })

  // --- Watch History ---
  router.get('/history', (_req: Request, res: Response) => {
    res.json(db.getHistory())
  })

  router.post('/history', (req: Request, res: Response) => {
    const { item_id, type, name, poster, progress = 0, duration = 0, video_id, stream_info_hash, stream_file_idx } = req.body
    db.addToHistory({
      item_id,
      type,
      name,
      poster,
      watched_at: Date.now(),
      progress,
      duration,
      video_id,
      stream_info_hash,
      stream_file_idx: stream_file_idx != null ? Number(stream_file_idx) : undefined,
    })
    res.json({ success: true })
  })

  router.put('/history/:itemId/progress', (req: Request, res: Response) => {
    const { progress, video_id } = req.body
    db.updateProgress(p(req.params.itemId), video_id, progress)
    res.json({ success: true })
  })

  router.get('/history/:itemId/progress', (req: Request, res: Response) => {
    const progress = db.getProgress(p(req.params.itemId))
    res.json(progress ?? { progress: 0, duration: 0 })
  })

  // --- Bookmarks ---
  router.get('/bookmarks', (_req: Request, res: Response) => {
    res.json(db.getBookmarks())
  })

  router.post('/bookmarks', (req: Request, res: Response) => {
    const { id, type, name, poster } = req.body
    if (!id || !type || !name) {
      res.status(400).json({ error: 'Missing required fields' })
      return
    }
    db.addBookmark(id, type, name, poster)
    res.json({ success: true })
  })

  router.delete('/bookmarks/:id', (req: Request, res: Response) => {
    db.removeBookmark(p(req.params.id))
    res.json({ success: true })
  })

  router.get('/bookmarks/:id', (req: Request, res: Response) => {
    res.json({ bookmarked: db.isBookmarked(p(req.params.id)) })
  })

  // --- Addons ---
  router.get('/addons', (_req: Request, res: Response) => {
    const addons = addonManager.getInstalledAddons()
    res.json(addons.map((a) => ({ ...a.manifest, system: a.system || false })))
  })

  router.post('/addons/install', async (req: Request, res: Response) => {
    const { url } = req.body
    if (!url) {
      res.status(400).json({ error: 'URL is required' })
      return
    }
    try {
      const manifest = await addonManager.installRemote(url)
      db.saveAddon(addonManager.getAddon(manifest.id)!)
      res.json({ success: true, manifest })
    } catch (err) {
      console.error('Install addon failed:', url, err)
      res.status(500).json({ error: String(err) })
    }
  })

  router.delete('/addons/:id', (req: Request, res: Response) => {
    const id = p(req.params.id)
    if (addonManager.isSystemAddon(id)) {
      res.status(403).json({ error: 'Cannot uninstall system addon' })
      return
    }
    addonManager.uninstall(id)
    db.removeAddon(id)
    res.json({ success: true })
  })

  // --- Streams ---
  router.get('/streams/:type/:id', async (req: Request, res: Response) => {
    try {
      const streams = await addonManager.getStreams(p(req.params.type) as ContentType, p(req.params.id))
      res.json({ streams })
    } catch (err) {
      console.error('Get streams failed:', p(req.params.type), p(req.params.id), err)
      res.status(500).json({ error: 'Failed to get streams' })
    }
  })

  // --- Smart stream grouping: best per quality tier ---
  router.get('/streams/best/:type/:id', async (req: Request, res: Response) => {
    try {
      const all = await addonManager.getStreams(p(req.params.type) as ContentType, p(req.params.id))
      const flat = all.flatMap((g: any) => (g.streams || []).map((s: any) => ({ ...s, _addon: g.addonName })))

      const qualityRegex = { uhd: /\b(2160p|4k|uhd)\b/i, hd: /\b(1080p|fhd)\b/i, sd: /\b(720p|hd|480p|sd|360p)\b/i, hdr: /\b(hdr|dolby.?vision|dv)\b/i }
      const sizeRegex = /\b(\d+(?:[.,]\d+)?)\s*(GB|GiB|MB|MiB)\b/i
      const seedRegex = /(?:👤|seeds?|☠|↑)\s*:?\s*(\d+)/i

      function parseMeta(s: any) {
        const text = [s.name, s.description, s.source, s.behaviorHints?.filename].filter(Boolean).join(' ')
        const size = text.match(sizeRegex)
        const seeds = text.match(seedRegex)
        return {
          ...s,
          _size: size ? `${size[1]}${size[2]}` : null,
          _seeds: seeds ? parseInt(seeds[1]) : 0,
          _is4K: qualityRegex.uhd.test(text),
          _isHD: qualityRegex.hd.test(text),
          _isHDR: qualityRegex.hdr.test(text),
        }
      }

      const parsed = flat.map(parseMeta).filter((s: any) => s.infoHash || s.url)

      const pick = (filter: (s: any) => boolean) => {
        const candidates = parsed.filter(filter).sort((a: any, b: any) => b._seeds - a._seeds)
        return candidates[0] || null
      }

      const result: Record<string, any> = { streams: [] }

      const uhd = pick((s: any) => s._is4K)
      if (uhd) result.uhd = { infoHash: uhd.infoHash, fileIdx: uhd.fileIdx, url: uhd.url, name: uhd.name, quality: uhd._isHDR ? '4K HDR' : '4K', size: uhd._size, seeds: uhd._seeds, addon: uhd._addon }

      const hd = pick((s: any) => s._isHD && !s._is4K)
      if (hd) result.hd = { infoHash: hd.infoHash, fileIdx: hd.fileIdx, url: hd.url, name: hd.name, quality: '1080p', size: hd._size, seeds: hd._seeds, addon: hd._addon }

      const sd = pick((s: any) => !s._is4K && !s._isHD)
      if (sd) result.sd = { infoHash: sd.infoHash, fileIdx: sd.fileIdx, url: sd.url, name: sd.name, quality: '720p', size: sd._size, seeds: sd._seeds, addon: sd._addon }

      result.streams = parsed.slice(0, 20).map((s: any) => ({
        infoHash: s.infoHash, fileIdx: s.fileIdx, url: s.url, name: s.name, quality: s._is4K ? '4K' : s._isHD ? '1080p' : '720p',
        size: s._size, seeds: s._seeds, addon: s._addon,
      }))

      res.json(result)
    } catch (err) {
      console.error('Best streams failed:', err)
      res.status(500).json({ error: 'Failed to get streams' })
    }
  })

  // --- Subtitles ---
  router.get('/subtitles/:type/:id', async (req: Request, res: Response) => {
    try {
      const subtitles = await addonManager.getSubtitles(p(req.params.type) as ContentType, p(req.params.id))
      res.json({ subtitles })
    } catch (err) {
      console.error('Get subtitles failed:', p(req.params.type), p(req.params.id), err)
      res.status(500).json({ error: 'Failed to get subtitles' })
    }
  })

  // --- Subtitle Proxy (convert subtitle provider URLs to local) ---
  router.get('/subtitle-file', async (req: Request, res: Response) => {
    const url = String(req.query.url ?? '')
    if (!url) { res.status(400).json({ error: 'Missing url' }); return }
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 15000)
      const response = await fetch(url, { signal: controller.signal })
      clearTimeout(timer)
      if (!response.ok) { res.status(502).json({ error: 'Failed to fetch subtitle' }); return }
      const text = await response.text()
      res.set('Content-Type', 'text/vtt; charset=utf-8')
      res.set('Access-Control-Allow-Origin', '*')
      res.send(text.startsWith('WEBVTT') ? text : convertSrtToVtt(text))
    } catch (err) {
      res.status(502).json({ error: String(err) })
    }
  })

  // --- Provider-based endpoints ---
  if (registry) {
    router.get('/providers/subtitles/:type/:id', async (req: Request, res: Response) => {
      try {
        const subs = await registry.getSubtitles(p(req.params.type) as ContentType, p(req.params.id))
        const flat = subs.flatMap((s) => s.subtitles.map((sub: any) => ({
          ...sub,
          url: sub.url.startsWith('http')
            ? `/api/subtitle-file?url=${encodeURIComponent(sub.url)}`
            : sub.url,
        })))
        res.json({ subtitles: flat })
      } catch (err) {
        console.error('Provider subtitles failed:', p(req.params.type), p(req.params.id), err)
        res.status(500).json({ error: 'Failed to fetch subtitles' })
      }
    })

    router.get('/providers/meta/:type/:id', async (req: Request, res: Response) => {
      try {
        const meta = await registry.getMeta(p(req.params.type) as ContentType, p(req.params.id))
        res.json({ meta })
      } catch (err) {
        console.error('Provider meta failed:', p(req.params.type), p(req.params.id), err)
        res.status(500).json({ error: 'Failed to fetch metadata' })
      }
    })

    router.get('/providers/streams/:type/:id', async (req: Request, res: Response) => {
      try {
        const results = await registry.getStreams(p(req.params.type) as ContentType, p(req.params.id))
        const flat = results.flatMap((r: any) => r.streams)
        res.json({ streams: flat })
      } catch (err) {
        console.error('Provider streams failed:', p(req.params.type), p(req.params.id), err)
        res.status(500).json({ error: 'Failed to fetch streams' })
      }
    })

    router.get('/providers/search', async (req: Request, res: Response) => {
      const query = String(req.query.q ?? '')
      if (!query || query.length < 2) { res.json({ results: [] }); return }
      try {
        const results = await registry.search(query)
        res.json({ results })
      } catch (err) {
        console.error('Provider search failed:', query, err)
        res.status(500).json({ error: 'Search failed' })
      }
    })
  }

  // --- Continue Watching ---
  router.get('/continue-watching', (_req: Request, res: Response) => {
    try {
      const history = db.getHistory(50)
      const continueWatching = history
        .filter((h) => {
          if (h.duration <= 0 || h.progress <= 0) return false
          if (h.duration < 60) return false
          if (h.progress < 30) return false
          if (h.progress / h.duration < 0.01) return false
          if (h.progress >= Math.max(h.duration - 60, h.duration * 0.95)) return false
          return true
        })
        .slice(0, 20)
      res.json(continueWatching)
    } catch (err) {
      console.error('Failed to load continue watching:', err)
      res.status(500).json({ error: 'Failed to load continue watching' })
    }
  })

  // --- Torrent Streaming ---
  router.get('/stream/torrent/:infoHash', async (req: Request, res: Response) => {
    try {
      await streamTorrentHandler(req, res)
    } catch (err: any) {
      console.error('[Torrent] Route handler error:', err?.message || err)
      if (!res.headersSent) {
        res.status(500).json({ error: 'Torrent streaming failed: ' + (err?.message || 'unknown error') })
      }
    }
  })

  // --- Search ---
  router.get('/search', async (req: Request, res: Response) => {
    const query = String(req.query.q ?? '')
    if (!query || query.length < 2) {
      res.json({ results: [] })
      return
    }
    try {
      const results = await addonManager.searchAll(query)
      res.json({ results })
    } catch (err) {
      console.error('Search failed:', query, err)
      res.status(500).json({ error: 'Search failed' })
    }
  })

  // --- TMDB Proxy (routes TMDB API calls through the server, adding API key server-side) ---
  // Client calls: /api/tmdb-proxy?path=trending/movie/day
  router.get('/tmdb-proxy', async (req: Request, res: Response) => {
    const path = String(req.query.path || '')
    if (!path) {
      res.status(400).json({ error: 'Missing path query parameter (e.g. trending/movie/day)' })
      return
    }
    const key = process.env.TMDB_API_KEY
    if (!key) {
      console.error('[TMDB-Proxy] API key not configured')
      res.status(500).json({ error: 'TMDB API key not configured' })
      return
    }

    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(req.query)) {
      if (k === 'path') continue
      if (Array.isArray(v)) v.forEach(item => qs.append(k, String(item)))
      else if (v !== undefined) qs.append(k, String(v))
    }
    qs.set('api_key', key)

    const sep = path.includes('?') ? '&' : '?'
    const targetUrl = `https://api.themoviedb.org/3/${path}${sep}${qs.toString()}`
    console.log('[TMDB-Proxy] Fetching:', targetUrl.replace(key, '***'))

    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 10000)
      const response = await fetch(targetUrl, { signal: controller.signal })
      clearTimeout(timer)
      if (!response.ok) {
        console.error('[TMDB-Proxy] HTTP', response.status, 'from TMDB')
        res.status(response.status).json({ error: `TMDB API error: ${response.status}` })
        return
      }
      const data = await response.json()
      res.json(data)
    } catch (err) {
      console.error('[TMDB-Proxy] Failed:', err)
      res.status(502).json({ error: 'TMDB proxy failed', detail: String(err) })
    }
  })

  // --- Addon Proxy (routes browser addon fetches through the server to avoid CORS) ---
  // Client calls: /api/addon-proxy?url=https://torrentio.strem.fun/stream/series/tt1234567.json
  router.get('/addon-proxy', async (req: Request, res: Response) => {
    const targetUrl = String(req.query.url || '')
    if (!targetUrl) {
      res.status(400).json({ error: 'Missing url parameter' })
      return
    }

    console.log('[Addon-Proxy] Fetching:', targetUrl)

    // Try with fallback: add `?` query to bypass CDN caching if needed
    const fetchUrl = targetUrl.includes('?') ? targetUrl : targetUrl

    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 15000)
      const response = await fetch(fetchUrl, { signal: controller.signal })
      clearTimeout(timer)
      if (!response.ok) {
        const body = await response.text().catch(() => '')
        console.error('[Addon-Proxy] HTTP', response.status, 'from addon — body:', body.slice(0, 200))
        res.status(response.status).json({ error: `Addon proxy error: ${response.status}`, url: targetUrl, detail: body.slice(0, 200) })
        return
      }
      const data = await response.json()
      res.json(data)
    } catch (err) {
      console.error('[Addon-Proxy] Failed:', targetUrl, err)
      res.status(502).json({ error: 'Addon proxy failed', url: targetUrl, detail: String(err) })
    }
  })

  // --- Diagnostics ---
  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      uptime: process.uptime(),
      addons: addonManager.getInstalledAddons().length,
      providers: registry ? {
        metadata: registry.getMetadataProviders().map(p => p.name),
        streams: registry.getStreamProviders().map(p => p.name),
        subtitles: registry.getSubtitleProviders().map(p => p.name),
      } : null,
      memory: process.memoryUsage(),
    })
  })

  // --- Settings ---
  router.get('/settings', (_req: Request, res: Response) => {
    const keys = ['language', 'theme', 'streaming_quality', 'downloads_path']
    const settings: Record<string, string | undefined> = {}
    for (const key of keys) {
      settings[key] = db.getSetting(key)
    }
    res.json(settings)
  })

  router.put('/settings/:key', (req: Request, res: Response) => {
    db.setSetting(p(req.params.key), String(req.body.value))
    res.json({ success: true })
  })

  return router
}
