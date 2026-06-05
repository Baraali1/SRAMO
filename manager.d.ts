import type { InstalledAddon, Manifest, AddonTransport, MetaItem, Stream, Subtitle, ContentType } from './types.js';
export interface AddonProtocolClient {
    getManifest(): Promise<Manifest>;
    getCatalog(type: ContentType, id: string, extra?: Record<string, string>): Promise<{
        metas: MetaItem[];
    }>;
    getMeta(type: ContentType, id: string): Promise<{
        meta: MetaItem;
    }>;
    getStream(type: ContentType, id: string): Promise<{
        streams: Stream[];
    }>;
    getSubtitles(type: ContentType, id: string): Promise<{
        subtitles: Subtitle[];
    }>;
}
export declare class HttpAddonClient implements AddonProtocolClient {
    private baseUrl;
    constructor(baseUrl: string);
    private fetchJson;
    getManifest(): Promise<Manifest>;
    getCatalog(type: ContentType, id: string, extra?: Record<string, string>): Promise<{
        metas: MetaItem[];
    }>;
    getMeta(type: ContentType, id: string): Promise<{
        meta: MetaItem;
    }>;
    getStream(type: ContentType, id: string): Promise<{
        streams: Stream[];
    }>;
    getSubtitles(type: ContentType, id: string): Promise<{
        subtitles: Subtitle[];
    }>;
}
export declare class AddonManager {
    private addons;
    private clients;
    getInstalledAddons(): InstalledAddon[];
    getAddon(id: string): InstalledAddon | undefined;
    registerFromManifest(manifest: Manifest, transport: AddonTransport, system?: boolean): void;
    installRemote(url: string): Promise<Manifest>;
    uninstall(id: string): boolean;
    isSystemAddon(id: string): boolean;
    getClientFor(id: string): AddonProtocolClient | undefined;
    private hasResource;
    getStreams(type: ContentType, id: string): Promise<{
        addonName: string;
        streams: Stream[];
    }[]>;
    getSubtitles(type: ContentType, id: string): Promise<{
        addonName: string;
        subtitles: Subtitle[];
    }[]>;
    searchAll(query: string): Promise<{
        addonName: string;
        results: MetaItem[];
    }[]>;
}
//# sourceMappingURL=manager.d.ts.map