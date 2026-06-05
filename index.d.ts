export interface SramoServerOpts {
    port?: number;
    dbPath?: string;
    webDistPath?: string;
}
export declare class SramoServer {
    private app;
    private port;
    private server;
    private addonManager;
    private db;
    private providerRegistry;
    constructor(opts?: SramoServerOpts);
    private restoreAddons;
    private ensureDefaultAddons;
    start(): Promise<void>;
    stop(): void;
}
//# sourceMappingURL=index.d.ts.map