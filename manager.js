export class HttpAddonClient {
    baseUrl;
    constructor(baseUrl) {
        this.baseUrl = baseUrl;
    }
    async fetchJson(path) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
            const res = await fetch(`${this.baseUrl}${path}`, { signal: controller.signal });
            if (!res.ok)
                throw new Error(`Addon error: ${res.status} ${res.statusText}`);
            return res.json();
        }
        finally {
            clearTimeout(timer);
        }
    }
    async getManifest() {
        return this.fetchJson('/manifest.json');
    }
    async getCatalog(type, id, extra) {
        let path = `/catalog/${type}/${id}.json`;
        if (extra && Object.keys(extra).length > 0) {
            const qs = new URLSearchParams(extra).toString();
            path += `?${qs}`;
        }
        return this.fetchJson(path);
    }
    async getMeta(type, id) {
        return this.fetchJson(`/meta/${type}/${id}.json`);
    }
    async getStream(type, id) {
        return this.fetchJson(`/stream/${type}/${id}.json`);
    }
    async getSubtitles(type, id) {
        return this.fetchJson(`/subtitles/${type}/${id}.json`);
    }
}
export class AddonManager {
    addons = new Map();
    clients = new Map();
    getInstalledAddons() {
        return Array.from(this.addons.values());
    }
    getAddon(id) {
        return this.addons.get(id);
    }
    registerFromManifest(manifest, transport, system = false) {
        const resourceNames = manifest.resources.map((r) => typeof r === 'string' ? r : r.name);
        const cleanTransport = transport.type === 'http'
            ? { ...transport, url: transport.url.replace(/\/manifest\.json$/i, '').replace(/\/$/, '') }
            : transport;
        console.log(`[AddonManager] Registered manifest — ID: ${manifest.id}, Name: ${manifest.name}, Resources: [${resourceNames.join(', ')}], Types: [${manifest.types.join(', ')}]`);
        this.addons.set(manifest.id, { manifest, transport: cleanTransport, installedAt: Date.now(), system });
        if (cleanTransport.type === 'http') {
            this.clients.set(manifest.id, new HttpAddonClient(cleanTransport.url));
            console.log(`[AddonManager] Client created for ${manifest.id} -> ${cleanTransport.url}`);
        }
    }
    async installRemote(url) {
        const cleanUrl = url.replace(/\/manifest\.json$/i, '').replace(/\/$/, '');
        const client = new HttpAddonClient(cleanUrl);
        const manifest = await client.getManifest();
        const resourceNames = manifest.resources.map((r) => typeof r === 'string' ? r : r.name);
        console.log(`[AddonManager] Installed remote — ID: ${manifest.id}, Name: ${manifest.name}, Resources: [${resourceNames.join(', ')}], URL: ${url}`);
        this.addons.set(manifest.id, {
            manifest,
            transport: { type: 'http', url: client['baseUrl'] },
            installedAt: Date.now(),
        });
        this.clients.set(manifest.id, client);
        return manifest;
    }
    uninstall(id) {
        const addon = this.addons.get(id);
        if (addon?.system)
            return false;
        this.addons.delete(id);
        this.clients.delete(id);
        return true;
    }
    isSystemAddon(id) {
        return this.addons.get(id)?.system === true;
    }
    getClientFor(id) {
        return this.clients.get(id);
    }
    hasResource(manifest, resource) {
        return manifest.resources.some((r) => typeof r === 'string' ? r === resource : r.name === resource);
    }
    async getStreams(type, id) {
        const results = [];
        for (const [addonId, addon] of this.addons) {
            if (!this.hasResource(addon.manifest, 'stream'))
                continue;
            if (!addon.manifest.types.includes(type))
                continue;
            try {
                const client = this.clients.get(addonId);
                if (!client)
                    continue;
                const { streams } = await client.getStream(type, id);
                if (streams && streams.length > 0) {
                    results.push({ addonName: addon.manifest.name, streams });
                }
            }
            catch {
                // Silently skip addons that error
            }
        }
        return results;
    }
    async getSubtitles(type, id) {
        const results = [];
        for (const [addonId, addon] of this.addons) {
            if (!this.hasResource(addon.manifest, 'subtitles'))
                continue;
            if (!addon.manifest.types.includes(type))
                continue;
            try {
                const client = this.clients.get(addonId);
                if (!client)
                    continue;
                const { subtitles } = await client.getSubtitles(type, id);
                if (subtitles && subtitles.length > 0) {
                    results.push({ addonName: addon.manifest.name, subtitles });
                }
            }
            catch {
                // silently skip
            }
        }
        return results;
    }
    async searchAll(query) {
        const results = [];
        for (const [addonId, addon] of this.addons) {
            if (!this.hasResource(addon.manifest, 'catalog'))
                continue;
            const client = this.clients.get(addonId);
            if (!client)
                continue;
            const searchable = addon.manifest.catalogs.find((c) => c.extra?.some((e) => e.name === 'search'));
            const catalogs = searchable ? [searchable] : addon.manifest.catalogs.slice(0, 2);
            for (const cat of catalogs) {
                try {
                    const { metas } = await client.getCatalog(cat.type, cat.id, { search: query });
                    if (metas && metas.length > 0) {
                        results.push({ addonName: addon.manifest.name, results: metas });
                        break;
                    }
                }
                catch {
                    continue;
                }
            }
        }
        return results;
    }
}
//# sourceMappingURL=manager.js.map