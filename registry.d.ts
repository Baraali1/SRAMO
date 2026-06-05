import type { MetadataProvider, StreamProvider, SubtitleProvider } from './types.js';
import type { MetaItem, Stream, Subtitle, ContentType } from '../addons/types.js';
export declare class ProviderRegistry {
    private metaProviders;
    private streamProviders;
    private subtitleProviders;
    registerMetadata(provider: MetadataProvider): void;
    registerStream(provider: StreamProvider): void;
    registerSubtitles(provider: SubtitleProvider): void;
    getMeta(type: ContentType, id: string): Promise<MetaItem | null>;
    search(query: string, type?: ContentType): Promise<MetaItem[]>;
    getStreams(type: ContentType, id: string): Promise<{
        providerName: string;
        streams: Stream[];
    }[]>;
    getSubtitles(type: ContentType, id: string): Promise<{
        providerName: string;
        subtitles: Subtitle[];
    }[]>;
    getMetadataProviders(): MetadataProvider[];
    getStreamProviders(): StreamProvider[];
    getSubtitleProviders(): SubtitleProvider[];
}
//# sourceMappingURL=registry.d.ts.map