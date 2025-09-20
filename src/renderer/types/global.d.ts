// Ambient declarations for Electron preload-exposed APIs used in renderer
// This keeps the web tsconfig isolated from main/preload source files while
// still allowing type-checking of window.api references.

interface Window {
    api: {
        localSettings?: any;
        mpvPlayer?: any;
        mpvPlayerListener?: any;
        ipc?: any;
        remote?: any;
        utils?: any;
        mpris?: any;
        browser?: any;
        discordRpc?: any;
        lyrics?: any;
    };
    SERVER_LOCK?: boolean;
    SERVER_TYPE?: string;
    SERVER_NAME?: string;
    SERVER_URL?: string;
    queryLocalFonts?: () => Promise<any[]>;
    electron: { webUtils?: any };
}
