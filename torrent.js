let client = null;
let initPromise = null;
const MAX_ACTIVE_TORRENTS = 20;
async function ensureClient() {
    if (client)
        return;
    if (initPromise)
        return initPromise;
    initPromise = (async () => {
        const wt = await import('webtorrent');
        const WebTorrent = wt.default || wt;
        client = new WebTorrent({
            dht: {
                bootstrap: ['router.bittorrent.com:6881', 'dht.transmissionbt.com:6881', 'router.utorrent.com:6881']
            }
        });
        client.on('error', (e) => console.error('[WebTorrent] Client error:', e.message));
    })();
    return initPromise;
}
const activeTorrents = new Map();
const torrentAccessTime = new Map();
const TRACKERS = [
    'wss://tracker.btorrent.xyz',
    'wss://tracker.openwebtorrent.com',
    'wss://tracker.fastcast.nz',
    'wss://tracker.henker.com',
    'wss://tracker.bear.sh',
    'wss://tracker.nickkolok.com',
    'wss://tracker.files.fm:7073/announce',
    'wss://tracker.webtorrent.dev',
    'wss://tracker.frosty.kiwi:443/announce',
    'wss://tracker.currant.io:443/announce',
    'wss://tracker.leechers-paradise.org:443/announce',
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://tracker.openbittorrent.com:6969/announce',
    'udp://tracker.torrent.eu.org:451/announce',
    'udp://exodus.desync.com:6969/announce',
    'udp://tracker.moeking.me:6969/announce',
    'udp://tracker.coppersurfer.tk:6969/announce',
    'udp://tracker.leechers-paradise.org:6969/announce',
    'udp://tracker.pirateparty.gr:6969/announce',
    'udp://tracker.cyberia.is:6969/announce',
    'udp://tracker.dler.org:6969/announce',
];
function magnetURI(infoHash, filename) {
    let uri = `magnet:?xt=urn:btih:${infoHash}`;
    if (filename)
        uri += `&dn=${encodeURIComponent(filename)}`;
    for (const tr of TRACKERS) {
        uri += `&tr=${encodeURIComponent(tr)}`;
    }
    return uri;
}
function evictLRU() {
    if (activeTorrents.size < MAX_ACTIVE_TORRENTS)
        return;
    let oldest = '';
    let oldestTime = Infinity;
    for (const [hash, _time] of torrentAccessTime) {
        if (_time < oldestTime) {
            oldestTime = _time;
            oldest = hash;
        }
    }
    if (oldest && activeTorrents.has(oldest)) {
        try {
            activeTorrents.get(oldest).destroy();
        }
        catch { }
        activeTorrents.delete(oldest);
        torrentAccessTime.delete(oldest);
    }
}
const MIME_TYPES = {
    mp4: 'video/mp4',
    mkv: 'video/x-matroska',
    webm: 'video/webm',
    avi: 'video/x-msvideo',
    mov: 'video/quicktime',
    m4v: 'video/mp4',
    ts: 'video/mp2t',
    ogv: 'video/ogg',
    wmv: 'video/x-ms-wmv',
    flv: 'video/x-flv',
    mpg: 'video/mpeg',
    mpeg: 'video/mpeg',
};
function mimeType(filename) {
    if (!filename)
        return 'video/mp4';
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    return MIME_TYPES[ext] || 'video/mp4';
}
function extractInfoHash(magnet) {
    if (!magnet)
        return '';
    const match = magnet.match(/xt=urn:btih:([a-fA-F0-9]+)/);
    return match ? match[1].toLowerCase() : '';
}
function pickBestFile(files, preferredIdx) {
    if (files.length === 0)
        return { file: null, idx: -1 };
    if (preferredIdx >= 0 && preferredIdx < files.length) {
        const f = files[preferredIdx];
        if (f.length > 1024 * 1024)
            return { file: f, idx: preferredIdx };
    }
    let best = files[0];
    let bestIdx = 0;
    for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (f.length > best.length) {
            best = f;
            bestIdx = i;
        }
    }
    return { file: best, idx: bestIdx };
}
function peerCount(torrent) {
    return torrent.numPeers ?? (torrent.wires?.length ?? 0);
}
export async function streamTorrentHandler(req, res) {
    const magnetParam = req.query.magnet;
    let infoHash = String(req.params.infoHash ?? '').toLowerCase();
    if (!infoHash && magnetParam) {
        infoHash = extractInfoHash(magnetParam);
    }
    let fileIdx = parseInt(req.query.fileIdx) || 0;
    if (!infoHash) {
        res.status(400).json({ error: 'Missing infoHash or magnet query parameter' });
        return;
    }
    const logId = infoHash.slice(0, 8);
    try {
        await ensureClient();
        let torrent = activeTorrents.get(infoHash);
        if (!torrent) {
            evictLRU();
            const uri = magnetURI(infoHash, req.query.filename);
            console.log(`[Torrent ${logId}] Adding new torrent: ${uri.slice(0, 80)}...`);
            try {
                torrent = client.add(uri);
                torrent.once('error', (e) => console.error(`[Torrent ${logId}] Torrent error:`, e?.message || e));
            }
            catch (addErr) {
                console.error(`[Torrent ${logId}] client.add() threw:`, addErr);
                res.status(500).json({ error: 'Failed to add torrent: ' + String(addErr) });
                return;
            }
            activeTorrents.set(infoHash, torrent);
        }
        torrentAccessTime.set(infoHash, Date.now());
        let settled = false;
        let peerLogInterval = null;
        const failWithError = (status, msg) => {
            settled = true;
            if (peerLogInterval)
                clearInterval(peerLogInterval);
            console.error(`[Torrent ${logId}] ${msg}`);
            if (!res.headersSent) {
                res.status(status).json({ error: msg });
            }
        };
        const peerTimeout = setTimeout(() => {
            if (settled)
                return;
            failWithError(504, 'No peers found after 30 seconds. The torrent may be dead or the file is unavailable.');
        }, 30000);
        peerLogInterval = setInterval(() => {
            if (torrent.ready && peerCount(torrent) > 0 && !settled) {
                clearTimeout(peerTimeout);
                clearInterval(peerLogInterval);
                settled = true;
                proceedStream();
            }
        }, 2000);
        function cleanup() {
            if (settled)
                return;
            settled = true;
            if (peerLogInterval)
                clearInterval(peerLogInterval);
            clearTimeout(peerTimeout);
        }
        function proceedStream() {
            if (res.destroyed)
                return;
            const { file, idx } = pickBestFile(torrent.files, fileIdx);
            if (!file) {
                if (!res.headersSent)
                    res.status(404).json({ error: 'No suitable video file found in torrent' });
                return;
            }
            if (idx !== fileIdx) {
                fileIdx = idx;
            }
            const range = req.headers.range;
            const fileSize = file.length;
            const filename = file.name || req.query.filename || '';
            const mime = mimeType(filename);
            if (range) {
                const parts = range.replace(/bytes=/, '').split('-');
                const start = parseInt(parts[0], 10);
                const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
                const chunkSize = end - start + 1;
                if (chunkSize <= 1) {
                    const stream = file.createReadStream({ start: 0, end: 0 });
                    let probeSettled = false;
                    const probeDone = () => {
                        if (probeSettled)
                            return;
                        probeSettled = true;
                        clearTimeout(probeTimeout);
                        stream.destroy();
                        cleanup();
                    };
                    const probeTimeout = setTimeout(() => {
                        if (probeSettled)
                            return;
                        console.log(`[Torrent ${logId}] Probe timed out after 10s`);
                        probeDone();
                        if (!res.headersSent)
                            res.status(504).json({ error: 'Probe timed out' });
                    }, 10000);
                    stream.once('data', (chunk) => {
                        if (probeSettled)
                            return;
                        probeDone();
                        if (!res.headersSent) {
                            res.writeHead(206, {
                                'Content-Range': `bytes 0-0/${fileSize}`,
                                'Accept-Ranges': 'bytes',
                                'Content-Length': 1,
                                'Content-Type': mime,
                            });
                        }
                        res.end(chunk.slice(0, 1));
                    });
                    stream.once('end', () => {
                        if (probeSettled)
                            return;
                        probeDone();
                        if (!res.headersSent) {
                            res.writeHead(206, {
                                'Content-Range': `bytes 0-0/${fileSize}`,
                                'Accept-Ranges': 'bytes',
                                'Content-Length': 1,
                                'Content-Type': mime,
                            });
                        }
                        res.end(Buffer.alloc(1));
                    });
                    stream.once('error', () => {
                        if (probeSettled)
                            return;
                        probeDone();
                        if (!res.headersSent)
                            res.status(500).json({ error: 'Stream read error' });
                    });
                    res.on('close', () => {
                        stream.destroy();
                        if (!probeSettled) {
                            probeSettled = true;
                            clearTimeout(probeTimeout);
                            cleanup();
                        }
                    });
                    return;
                }
                if (!res.headersSent) {
                    res.writeHead(206, {
                        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                        'Accept-Ranges': 'bytes',
                        'Content-Length': chunkSize,
                        'Content-Type': mime,
                    });
                }
                const stream = file.createReadStream({ start, end });
                stream.pipe(res);
                stream.on('error', (err) => {
                    console.error(`[Torrent ${logId}] Stream error (range):`, err.message);
                    if (!res.destroyed)
                        res.destroy();
                });
                res.on('close', () => {
                    stream.destroy();
                    cleanup();
                });
            }
            else {
                if (!res.headersSent) {
                    res.writeHead(200, {
                        'Content-Length': fileSize,
                        'Content-Type': mime,
                        'Accept-Ranges': 'bytes',
                    });
                }
                const stream = file.createReadStream();
                stream.pipe(res);
                stream.on('error', (err) => {
                    console.error(`[Torrent ${logId}] Stream error (full):`, err.message);
                    if (!res.destroyed)
                        res.destroy();
                });
                res.on('close', () => {
                    stream.destroy();
                    cleanup();
                });
            }
        }
        req.on('close', () => {
            if (settled)
                return;
            cleanup();
            console.log(`[Torrent ${logId}] Client disconnected`);
        });
        const onError = (err) => {
            if (settled)
                return;
            cleanup();
            console.error(`[Torrent ${logId}] Error:`, err.message);
            if (!res.headersSent) {
                res.status(500).json({ error: String(err) });
            }
        };
        const onMetadata = () => {
            if (settled)
                return;
            if (peerCount(torrent) > 0) {
                clearTimeout(peerTimeout);
                clearInterval(peerLogInterval);
                settled = true;
                proceedStream();
            }
        };
        if (torrent.ready) {
            onMetadata();
        }
        else {
            torrent.once('metadata', onMetadata);
        }
        torrent.once('error', onError);
    }
    catch (err) {
        console.error(`[Torrent ${logId}] Stream handler error:`, err);
        if (!res.headersSent) {
            res.status(500).json({ error: 'Streaming failed' });
        }
    }
}
setInterval(() => {
    const now = Date.now();
    for (const [hash, lastAccess] of torrentAccessTime) {
        if (now - lastAccess > 600000) {
            try {
                activeTorrents.get(hash)?.destroy();
            }
            catch { }
            activeTorrents.delete(hash);
            torrentAccessTime.delete(hash);
        }
    }
}, 300000);
//# sourceMappingURL=torrent.js.map