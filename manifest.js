const DEFAULT_RESOURCES = ['catalog', 'meta', 'stream'];
const DEFAULT_TYPES = ['movie', 'series'];
export function createManifest(partial) {
    return {
        description: '',
        logo: '',
        background: '',
        resources: DEFAULT_RESOURCES,
        types: DEFAULT_TYPES,
        catalogs: [],
        ...partial,
    };
}
//# sourceMappingURL=manifest.js.map