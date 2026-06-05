export class ProviderRegistry {
    metaProviders = new Map();
    streamProviders = new Map();
    subtitleProviders = new Map();
    registerMetadata(provider) {
        this.metaProviders.set(provider.name, provider);
        console.log(`[ProviderRegistry] Metadata provider registered: ${provider.name} v${provider.version}`);
    }
    registerStream(provider) {
        this.streamProviders.set(provider.name, provider);
        console.log(`[ProviderRegistry] Stream provider registered: ${provider.name} v${provider.version}`);
    }
    registerSubtitles(provider) {
        this.subtitleProviders.set(provider.name, provider);
        console.log(`[ProviderRegistry] Subtitle provider registered: ${provider.name} v${provider.version}`);
    }
    async getMeta(type, id) {
        for (const [, provider] of this.metaProviders) {
            try {
                const result = await provider.getMeta(type, id);
                if (result)
                    return result;
            }
            catch (err) {
                console.warn(`[ProviderRegistry] Meta provider ${provider.name} failed:`, err);
            }
        }
        return null;
    }
    async search(query, type) {
        const results = [];
        for (const [, provider] of this.metaProviders) {
            try {
                const items = await provider.search(query, type);
                results.push(...items);
            }
            catch (err) {
                console.warn(`[ProviderRegistry] Search provider ${provider.name} failed:`, err);
            }
        }
        return results;
    }
    async getStreams(type, id) {
        const results = [];
        for (const [, provider] of this.streamProviders) {
            try {
                const streams = await provider.getStreams(type, id);
                if (streams.length > 0) {
                    results.push({ providerName: provider.name, streams });
                }
            }
            catch (err) {
                console.warn(`[ProviderRegistry] Stream provider ${provider.name} failed:`, err);
            }
        }
        return results;
    }
    async getSubtitles(type, id) {
        const results = [];
        for (const [, provider] of this.subtitleProviders) {
            try {
                const subs = await provider.getSubtitles(type, id);
                if (subs.length > 0) {
                    results.push({ providerName: provider.name, subtitles: subs });
                }
            }
            catch (err) {
                console.warn(`[ProviderRegistry] Subtitle provider ${provider.name} failed:`, err);
            }
        }
        return results;
    }
    getMetadataProviders() {
        return Array.from(this.metaProviders.values());
    }
    getStreamProviders() {
        return Array.from(this.streamProviders.values());
    }
    getSubtitleProviders() {
        return Array.from(this.subtitleProviders.values());
    }
}
//# sourceMappingURL=registry.js.map