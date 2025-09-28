import type { ContextMenuItemType } from '/@/renderer/features/context-menu';

import { ColDef } from '@ag-grid-community/core';
import isElectron from 'is-electron';
import { generatePath } from 'react-router';
import { devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { shallow } from 'zustand/shallow';
import { createWithEqualityFn } from 'zustand/traditional';

// AutoPlay Pipeline Configuration Types
export enum AutoPlayStageType {
    SIMILAR_FULL = 'similar-full', // Similar songs with artist constraints
    SIMILAR_NO_ARTIST = 'similar-no-artist', // Similar songs without artist constraints
    SIMILAR_WIDEN = 'similar-widen', // Similar songs with high count for variety
    GENRE_BASED = 'genre-based', // Genre-informed recommendations
    RANDOM_LIBRARY = 'random-library', // Random songs from library
    RANDOM_GENRE = 'random-genre', // Random songs from current genres
    ARTIST_RADIO = 'artist-radio', // More songs from current artists
    ALBUM_RADIO = 'album-radio', // More songs from current albums
}

export interface AutoPlayStageParameters {
    fetchCount?: number; // number of songs to fetch (overrides base calculation)
    fetchMultiplier?: number; // multiplier for base fetch count
    maxCount?: number; // maximum songs this stage can contribute
    seedStrategy?: 'current' | 'recent' | 'random' | 'oldest'; // which songs to use as seeds
    seedCount?: number; // how many seed songs to use
    includeArtistConstraints?: boolean; // for similar-type stages
    genreMatchStrength?: 'exact' | 'loose' | 'any'; // for genre-based stages
    randomScope?: 'library' | 'recent-genres' | 'recent-artists'; // for random stages
}

export interface AutoPlayStageConfig {
    id: string; // unique identifier for the stage
    name: string; // display name
    description: string; // description of what this stage does
    enabled: boolean; // whether this stage is active
    weight: number; // importance weight (0-1, affects song selection ratio)
    order: number; // execution order (lower numbers run first)
    type: AutoPlayStageType; // type of recommendation strategy
    parameters: AutoPlayStageParameters; // type-specific configuration
}

import i18n from '/@/i18n/i18n';
import { AppRoute } from '/@/renderer/router/routes';
import { usePlayerStore } from '/@/renderer/store/player.store';
import { mergeOverridingColumns } from '/@/renderer/store/utils';
import { randomString } from '/@/renderer/utils';
import { AppTheme } from '/@/shared/themes/app-theme-types';
import { LibraryItem, LyricSource } from '/@/shared/types/domain-types';
import {
    CrossfadeStyle,
    FontType,
    Platform,
    Play,
    PlaybackStyle,
    PlaybackType,
    TableColumn,
    TableType,
    visualizerType,
    visualizerColorMode,
    visualizerFreqScale,
    visualizerMode,
} from '/@/shared/types/types';

export type SidebarItemType = {
    disabled: boolean;
    id: string;
    label: string;
    route: AppRoute | string;
};

export const sidebarItems: SidebarItemType[] = [
    {
        disabled: true,
        id: 'Now Playing',
        label: i18n.t('page.sidebar.nowPlaying'),
        route: AppRoute.NOW_PLAYING,
    },
    {
        disabled: true,
        id: 'Search',
        label: i18n.t('page.sidebar.search'),
        route: generatePath(AppRoute.SEARCH, { itemType: LibraryItem.SONG }),
    },
    { disabled: false, id: 'Home', label: i18n.t('page.sidebar.home'), route: AppRoute.HOME },
    {
        disabled: false,
        id: 'Albums',
        label: i18n.t('page.sidebar.albums'),
        route: AppRoute.LIBRARY_ALBUMS,
    },
    {
        disabled: false,
        id: 'Tracks',
        label: i18n.t('page.sidebar.tracks'),
        route: AppRoute.LIBRARY_SONGS,
    },
    {
        disabled: false,
        id: 'Artists',
        label: i18n.t('page.sidebar.albumArtists'),
        route: AppRoute.LIBRARY_ALBUM_ARTISTS,
    },
    {
        disabled: false,
        id: 'Artists-all',
        label: i18n.t('page.sidebar.artists'),
        route: AppRoute.LIBRARY_ARTISTS,
    },
    {
        disabled: false,
        id: 'Genres',
        label: i18n.t('page.sidebar.genres'),
        route: AppRoute.LIBRARY_GENRES,
    },
    {
        disabled: true,
        id: 'Playlists',
        label: i18n.t('page.sidebar.playlists'),
        route: AppRoute.PLAYLISTS,
    },
    {
        disabled: false,
        id: 'visualizer',
        label: i18n.t('page.sidebar.visualizer'),
        route: AppRoute.VISUALIZER,
    },
    {
        disabled: true,
        id: 'Settings',
        label: i18n.t('page.sidebar.settings'),
        route: AppRoute.SETTINGS,
    },
];

export enum HomeItem {
    MOST_PLAYED = 'mostPlayed',
    RANDOM = 'random',
    RECENTLY_ADDED = 'recentlyAdded',
    RECENTLY_PLAYED = 'recentlyPlayed',
}

export type SortableItem<T> = {
    disabled: boolean;
    id: T;
};

const homeItems = Object.values(HomeItem).map((item) => ({
    disabled: false,
    id: item,
}));

export enum ArtistItem {
    BIOGRAPHY = 'biography',
    COMPILATIONS = 'compilations',
    RECENT_ALBUMS = 'recentAlbums',
    SIMILAR_ARTISTS = 'similarArtists',
    TOP_SONGS = 'topSongs',
}

const artistItems = Object.values(ArtistItem).map((item) => ({
    disabled: false,
    id: item,
}));

export enum BindingActions {
    BROWSER_BACK = 'browserBack',
    BROWSER_FORWARD = 'browserForward',
    FAVORITE_CURRENT_ADD = 'favoriteCurrentAdd',
    FAVORITE_CURRENT_REMOVE = 'favoriteCurrentRemove',
    FAVORITE_CURRENT_TOGGLE = 'favoriteCurrentToggle',
    FAVORITE_PREVIOUS_ADD = 'favoritePreviousAdd',
    FAVORITE_PREVIOUS_REMOVE = 'favoritePreviousRemove',
    FAVORITE_PREVIOUS_TOGGLE = 'favoritePreviousToggle',
    GLOBAL_SEARCH = 'globalSearch',
    LOCAL_SEARCH = 'localSearch',
    MUTE = 'volumeMute',
    NAVIGATE_HOME = 'navigateHome',
    NEXT = 'next',
    PAUSE = 'pause',
    PLAY = 'play',
    PLAY_PAUSE = 'playPause',
    PREVIOUS = 'previous',
    RATE_0 = 'rate0',
    RATE_1 = 'rate1',
    RATE_2 = 'rate2',
    RATE_3 = 'rate3',
    RATE_4 = 'rate4',
    RATE_5 = 'rate5',
    SHUFFLE = 'toggleShuffle',
    SKIP_BACKWARD = 'skipBackward',
    SKIP_FORWARD = 'skipForward',
    STOP = 'stop',
    TOGGLE_FULLSCREEN_PLAYER = 'toggleFullscreenPlayer',
    TOGGLE_QUEUE = 'toggleQueue',
    TOGGLE_REPEAT = 'toggleRepeat',
    VOLUME_DOWN = 'volumeDown',
    VOLUME_UP = 'volumeUp',
    ZOOM_IN = 'zoomIn',
    ZOOM_OUT = 'zoomOut',
}

export enum DiscordDisplayType {
    ARTIST_NAME = 'artist',
    FEISHIN = 'feishin',
    SONG_NAME = 'song',
}

export enum GenreTarget {
    ALBUM = 'album',
    TRACK = 'track',
}

export type DataTableProps = {
    autoFit: boolean;
    columns: PersistedTableColumn[];
    followCurrentSong?: boolean;
    rowHeight: number;
};

export type PersistedTableColumn = {
    column: TableColumn;
    extraProps?: Partial<ColDef>;
    width: number;
};

export interface SettingsSlice extends SettingsState {
    actions: {
        reset: () => void;
        resetSampleRate: () => void;
        setArtistItems: (item: SortableItem<ArtistItem>[]) => void;
        setGenreBehavior: (target: GenreTarget) => void;
        setHomeItems: (item: SortableItem<HomeItem>[]) => void;
        setSettings: (data: Partial<SettingsState>) => void;
        setSidebarItems: (items: SidebarItemType[]) => void;
        setTable: (type: TableType, data: DataTableProps) => void;
        setTranscodingConfig: (config: TranscodingConfig) => void;
        toggleContextMenuItem: (item: ContextMenuItemType) => void;
        toggleSidebarCollapseShare: () => void;
    };
}

export interface SettingsState {
    css: {
        content: string;
        enabled: boolean;
    };
    discord: {
        clientId: string;
        displayType: DiscordDisplayType;
        enabled: boolean;
        showAsListening: boolean;
        showPaused: boolean;
        showServerImage: boolean;
    };
    font: {
        builtIn: string;
        custom: null | string;
        system: null | string;
        type: FontType;
    };
    general: {
        accent: string;
        albumArtRes?: null | number;
        albumBackground: boolean;
        albumBackgroundBlur: number;
        artistItems: SortableItem<ArtistItem>[];
        buttonSize: number;
        disabledContextMenu: { [k in ContextMenuItemType]?: boolean };
        doubleClickQueueAll: boolean;
        externalLinks: boolean;
        followSystemTheme: boolean;
        genreTarget: GenreTarget;
        homeFeature: boolean;
        homeItems: SortableItem<HomeItem>[];
        language: string;
        lastFM: boolean;
        lastfmApiKey: string;
        musicBrainz: boolean;
        nativeAspectRatio: boolean;
        passwordStore?: string;
        playButtonBehavior: Play;
        playerbarOpenDrawer: boolean;
        resume: boolean;
        showQueueDrawerButton: boolean;
        sidebarCollapsedNavigation: boolean;
        sidebarCollapseShared: boolean;
        sidebarItems: SidebarItemType[];
        sidebarPlaylistList: boolean;
        sideQueueType: SideQueueType;
        skipButtons: {
            enabled: boolean;
            skipBackwardSeconds: number;
            skipForwardSeconds: number;
        };
        theme: AppTheme;
        themeDark: AppTheme;
        themeLight: AppTheme;
        volumeWheelStep: number;
        volumeWidth: number;
        zoomFactor: number;
    };
    hotkeys: {
        bindings: Record<
            BindingActions,
            { allowGlobal: boolean; hotkey: string; isGlobal: boolean }
        >;
        globalMediaHotkeys: boolean;
    };
    lyrics: {
        alignment: 'center' | 'left' | 'right';
        delayMs: number;
        enableNeteaseTranslation: boolean;
        fetch: boolean;
        follow: boolean;
        fontSize: number;
        fontSizeUnsync: number;
        gap: number;
        gapUnsync: number;
        preferLocalLyrics: boolean;
        showMatch: boolean;
        showProvider: boolean;
        sources: LyricSource[];
        translationApiKey: string;
        translationApiProvider: null | string;
        translationTargetLanguage: null | string;
    };
    playback: {
        audioDeviceId?: null | string;
        crossfadeDuration: number;
        crossfadeStyle: CrossfadeStyle;
        mpvExtraParameters: string[];
        mpvProperties: MpvSettings;
        muted: boolean;
        preservePitch: boolean;
        scrobble: {
            enabled: boolean;
            notify: boolean;
            scrobbleAtDuration: number;
            scrobbleAtPercentage: number;
        };
        style: PlaybackStyle;
        transcode: TranscodingConfig;
        type: PlaybackType;
        webAudio: boolean;
    };
    remote: {
        enabled: boolean;
        password: string;
        port: number;
        username: string;
    };
    tab: 'general' | 'hotkeys' | 'playback' | 'window' | string;
    tables: {
        albumDetail: DataTableProps;
        fullScreen: DataTableProps;
        nowPlaying: DataTableProps;
        sideDrawerQueue: DataTableProps;
        sideQueue: DataTableProps;
        songs: DataTableProps;
    };
    window: {
        exitToTray: boolean;
        minimizeToTray: boolean;
        preventSleepOnPlayback: boolean;
        startMinimized: boolean;
        tray: boolean;
        windowBarStyle: Platform;
    };
    modshin: ModshinSettings;
}

export type SideQueueType = 'sideDrawerQueue' | 'sideQueue';

export type TranscodingConfig = {
    bitrate?: number;
    enabled: boolean;
    format?: string;
};

type MpvSettings = {
    audioExclusiveMode: 'no' | 'yes';
    audioFormat?: 'float' | 's16' | 's32';
    audioSampleRateHz?: number;
    gaplessAudio: 'no' | 'weak' | 'yes';
    replayGainClip: boolean;
    replayGainFallbackDB?: number;
    replayGainMode: 'album' | 'no' | 'track';
    replayGainPreampDB?: number;
};

// Determines the default/initial windowBarStyle value based on the current platform.
const getPlatformDefaultWindowBarStyle = (): Platform => {
    // Prefer native window bar
    return Platform.LINUX;
};

const platformDefaultWindowBarStyle: Platform = getPlatformDefaultWindowBarStyle();

const initialState: SettingsState = {
    css: {
        content: '',
        enabled: false,
    },
    discord: {
        clientId: '1165957668758900787',
        displayType: DiscordDisplayType.FEISHIN,
        enabled: false,
        showAsListening: false,
        showPaused: true,
        showServerImage: false,
    },
    font: {
        builtIn: 'Poppins',
        custom: null,
        system: null,
        type: FontType.BUILT_IN,
    },
    general: {
        accent: 'rgb(53, 116, 252)',
        albumArtRes: undefined,
        albumBackground: false,
        albumBackgroundBlur: 6,
        artistItems,
        buttonSize: 15,
        disabledContextMenu: {},
        doubleClickQueueAll: true,
        externalLinks: true,
        followSystemTheme: false,
        genreTarget: GenreTarget.TRACK,
        homeFeature: true,
        homeItems,
        language: 'en',
        lastFM: true,
        lastfmApiKey: '',
        musicBrainz: true,
        nativeAspectRatio: false,
        passwordStore: undefined,
        playButtonBehavior: Play.NOW,
        playerbarOpenDrawer: false,
        resume: true,
        showQueueDrawerButton: false,
        sidebarCollapsedNavigation: true,
        sidebarCollapseShared: false,
        sidebarItems,
        sidebarPlaylistList: true,
        sideQueueType: 'sideQueue',
        skipButtons: {
            enabled: false,
            skipBackwardSeconds: 5,
            skipForwardSeconds: 10,
        },
        theme: AppTheme.DEFAULT_DARK,
        themeDark: AppTheme.DEFAULT_DARK,
        themeLight: AppTheme.DEFAULT_LIGHT,
        volumeWheelStep: 5,
        volumeWidth: 70,
        zoomFactor: 100,
    },
    hotkeys: {
        bindings: {
            browserBack: { allowGlobal: false, hotkey: '', isGlobal: false },
            browserForward: { allowGlobal: false, hotkey: '', isGlobal: false },
            favoriteCurrentAdd: { allowGlobal: true, hotkey: '', isGlobal: false },
            favoriteCurrentRemove: { allowGlobal: true, hotkey: '', isGlobal: false },
            favoriteCurrentToggle: { allowGlobal: true, hotkey: '', isGlobal: false },
            favoritePreviousAdd: { allowGlobal: true, hotkey: '', isGlobal: false },
            favoritePreviousRemove: { allowGlobal: true, hotkey: '', isGlobal: false },
            favoritePreviousToggle: { allowGlobal: true, hotkey: '', isGlobal: false },
            globalSearch: { allowGlobal: false, hotkey: 'mod+k', isGlobal: false },
            localSearch: { allowGlobal: false, hotkey: 'mod+f', isGlobal: false },
            navigateHome: { allowGlobal: false, hotkey: '', isGlobal: false },
            next: { allowGlobal: true, hotkey: '', isGlobal: false },
            pause: { allowGlobal: true, hotkey: '', isGlobal: false },
            play: { allowGlobal: true, hotkey: '', isGlobal: false },
            playPause: { allowGlobal: true, hotkey: 'space', isGlobal: false },
            previous: { allowGlobal: true, hotkey: '', isGlobal: false },
            rate0: { allowGlobal: true, hotkey: '', isGlobal: false },
            rate1: { allowGlobal: true, hotkey: '', isGlobal: false },
            rate2: { allowGlobal: true, hotkey: '', isGlobal: false },
            rate3: { allowGlobal: true, hotkey: '', isGlobal: false },
            rate4: { allowGlobal: true, hotkey: '', isGlobal: false },
            rate5: { allowGlobal: true, hotkey: '', isGlobal: false },
            skipBackward: { allowGlobal: true, hotkey: '', isGlobal: false },
            skipForward: { allowGlobal: true, hotkey: '', isGlobal: false },
            stop: { allowGlobal: true, hotkey: '', isGlobal: false },
            toggleFullscreenPlayer: { allowGlobal: false, hotkey: '', isGlobal: false },
            toggleQueue: { allowGlobal: false, hotkey: '', isGlobal: false },
            toggleRepeat: { allowGlobal: true, hotkey: '', isGlobal: false },
            toggleShuffle: { allowGlobal: true, hotkey: '', isGlobal: false },
            volumeDown: { allowGlobal: true, hotkey: '', isGlobal: false },
            volumeMute: { allowGlobal: true, hotkey: '', isGlobal: false },
            volumeUp: { allowGlobal: true, hotkey: '', isGlobal: false },
            zoomIn: { allowGlobal: true, hotkey: '', isGlobal: false },
            zoomOut: { allowGlobal: true, hotkey: '', isGlobal: false },
        },
        globalMediaHotkeys: false,
    },
    lyrics: {
        alignment: 'center',
        delayMs: 0,
        enableNeteaseTranslation: false,
        fetch: false,
        follow: true,
        fontSize: 24,
        fontSizeUnsync: 24,
        gap: 24,
        gapUnsync: 24,
        preferLocalLyrics: true,
        showMatch: true,
        showProvider: true,
        sources: [LyricSource.NETEASE, LyricSource.LRCLIB],
        translationApiKey: '',
        translationApiProvider: '',
        translationTargetLanguage: 'en',
    },
    playback: {
        audioDeviceId: undefined,
        crossfadeDuration: 5,
        crossfadeStyle: CrossfadeStyle.EQUALPOWER,
        mpvExtraParameters: [],
        mpvProperties: {
            audioExclusiveMode: 'no',
            audioFormat: undefined,
            audioSampleRateHz: 0,
            gaplessAudio: 'weak',
            replayGainClip: true,
            replayGainFallbackDB: undefined,
            replayGainMode: 'no',
            replayGainPreampDB: 0,
        },
        muted: false,
        preservePitch: true,
        scrobble: {
            enabled: true,
            notify: false,
            scrobbleAtDuration: 240,
            scrobbleAtPercentage: 75,
        },
        style: PlaybackStyle.GAPLESS,
        transcode: {
            enabled: false,
        },
        type: PlaybackType.WEB,
        webAudio: true,
    },
    remote: {
        enabled: false,
        password: randomString(8),
        port: 4333,
        username: 'feishin',
    },
    tab: 'general',
    tables: {
        albumDetail: {
            autoFit: true,
            columns: [
                {
                    column: TableColumn.TRACK_NUMBER,
                    width: 50,
                },
                {
                    column: TableColumn.TITLE_COMBINED,
                    width: 500,
                },
                {
                    column: TableColumn.DURATION,
                    width: 100,
                },
                {
                    column: TableColumn.PLAY_COUNT,
                    width: 100,
                },
                {
                    column: TableColumn.LAST_PLAYED,
                    width: 100,
                },
                {
                    column: TableColumn.USER_FAVORITE,
                    width: 100,
                },
            ],
            rowHeight: 60,
        },
        fullScreen: {
            autoFit: true,
            columns: [
                {
                    column: TableColumn.ROW_INDEX,
                    width: 80,
                },
                {
                    column: TableColumn.TITLE_COMBINED,
                    width: 500,
                },
                {
                    column: TableColumn.DURATION,
                    width: 100,
                },
                {
                    column: TableColumn.USER_FAVORITE,
                    width: 100,
                },
            ],
            followCurrentSong: true,
            rowHeight: 60,
        },
        nowPlaying: {
            autoFit: true,
            columns: [
                {
                    column: TableColumn.ROW_INDEX,
                    width: 80,
                },
                {
                    column: TableColumn.TITLE,
                    width: 500,
                },
                {
                    column: TableColumn.DURATION,
                    width: 100,
                },
                {
                    column: TableColumn.ALBUM,
                    width: 100,
                },
                {
                    column: TableColumn.ALBUM_ARTIST,
                    width: 100,
                },
                {
                    column: TableColumn.GENRE,
                    width: 100,
                },
                {
                    column: TableColumn.YEAR,
                    width: 100,
                },
            ],
            followCurrentSong: true,
            rowHeight: 30,
        },
        sideDrawerQueue: {
            autoFit: true,
            columns: [
                {
                    column: TableColumn.TITLE_COMBINED,
                    width: 500,
                },
                {
                    column: TableColumn.DURATION,
                    width: 100,
                },
            ],
            followCurrentSong: true,
            rowHeight: 60,
        },
        sideQueue: {
            autoFit: true,
            columns: [
                {
                    column: TableColumn.ROW_INDEX,
                    width: 50,
                },
                {
                    column: TableColumn.TITLE_COMBINED,
                    width: 500,
                },
                {
                    column: TableColumn.DURATION,
                    width: 100,
                },
            ],
            followCurrentSong: true,
            rowHeight: 60,
        },
        songs: {
            autoFit: true,
            columns: [
                {
                    column: TableColumn.ROW_INDEX,
                    width: 50,
                },
                {
                    column: TableColumn.TITLE_COMBINED,
                    width: 500,
                },
                {
                    column: TableColumn.DURATION,
                    width: 100,
                },
                {
                    column: TableColumn.ALBUM,
                    width: 300,
                },
                {
                    column: TableColumn.ARTIST,
                    width: 100,
                },
                {
                    column: TableColumn.YEAR,
                    width: 100,
                },
            ],
            rowHeight: 60,
        },
    },
    window: {
        exitToTray: false,
        minimizeToTray: false,
        preventSleepOnPlayback: false,
        startMinimized: false,
        tray: true,
        windowBarStyle: platformDefaultWindowBarStyle,
    },
    modshin: {
        visualizer: 'BAR_GRAPH',
        visualizerColorMode: 'GRADIENT',
        visualizerFreqScale: 'LINEAR',
        visualizerMode: 'THREE',
        autoPlay: true,
        autoPlayTargetCount: 5, // desired trailing auto-added songs
        autoPlayOverfetch: 50, // multiplier for recommendation fetch (dedupe buffer)
        autoPlayIntervalSeconds: 15, // periodic background fill interval
        autoPlayShowAddToast: true, // show toast when songs added
        autoPlayShowErrorToast: true, // show toast on fetch error
        autoPlayMaxStages: 6, // maximum recommendation stages per fill
        autoPlayMaxPerStage: 60, // maximum songs to fetch per stage
        autoPlayUseGenres: true, // use genre information for recommendations
        autoPlayPreferSimilar: true, // prefer similar songs over random
        autoPlayMinDuration: 0, // minimum song duration in seconds (0 = no limit)
        autoPlayMaxDuration: 0, // maximum song duration in seconds (0 = no limit)
        // Pipeline configuration defaults
        autoPlayPipelineStages: [
            {
                id: 'similar-full',
                name: 'Similar with Artists',
                description: 'Find similar songs respecting artist preferences',
                enabled: true,
                weight: 0.35,
                order: 1,
                type: AutoPlayStageType.SIMILAR_FULL,
                parameters: {
                    fetchMultiplier: 1.0,
                    maxCount: 8,
                    seedStrategy: 'recent',
                    seedCount: 2,
                    includeArtistConstraints: true,
                }
            },
            {
                id: 'similar-no-artist',
                name: 'Similar (Broader)',
                description: 'Find similar songs without artist constraints',
                enabled: true,
                weight: 0.25,
                order: 2,
                type: AutoPlayStageType.SIMILAR_NO_ARTIST,
                parameters: {
                    fetchMultiplier: 1.5,
                    maxCount: 6,
                    seedStrategy: 'recent',
                    seedCount: 1,
                    includeArtistConstraints: false,
                }
            },
            {
                id: 'genre-based',
                name: 'Genre Match',
                description: 'Songs from similar genres',
                enabled: true,
                weight: 0.20,
                order: 3,
                type: AutoPlayStageType.GENRE_BASED,
                parameters: {
                    fetchMultiplier: 1.0,
                    maxCount: 4,
                    seedStrategy: 'recent',
                    seedCount: 3,
                    genreMatchStrength: 'loose',
                }
            },
            {
                id: 'artist-radio',
                name: 'Artist Radio',
                description: 'More songs from current artists',
                enabled: false,
                weight: 0.15,
                order: 4,
                type: AutoPlayStageType.ARTIST_RADIO,
                parameters: {
                    fetchMultiplier: 0.8,
                    maxCount: 3,
                    seedStrategy: 'current',
                    seedCount: 1,
                }
            },
            {
                id: 'random-genre',
                name: 'Random from Genres',
                description: 'Random songs from current genres',
                enabled: true,
                weight: 0.10,
                order: 5,
                type: AutoPlayStageType.RANDOM_GENRE,
                parameters: {
                    fetchMultiplier: 2.0,
                    maxCount: 2,
                    randomScope: 'recent-genres',
                }
            },
            {
                id: 'random-fallback',
                name: 'Random Fallback',
                description: 'Random songs as last resort',
                enabled: true,
                weight: 0.05,
                order: 6,
                type: AutoPlayStageType.RANDOM_LIBRARY,
                parameters: {
                    fetchMultiplier: 3.0,
                    maxCount: 5,
                    randomScope: 'library',
                }
            }
        ],
        // Legacy priority system (deprecated but kept for migration)
        autoPlayPriorities: ['similar-artist', 'same-genre', 'related-album', 'popular', 'random', 'fallback'],
        autoPlayStageWeights: {
            'similar-artist': 1.0,
            'same-genre': 0.8,
            'related-album': 0.9,
            'popular': 0.6,
            'random': 0.4,
            'fallback': 0.2
        },
        // Quality filter defaults
        autoPlayMinPlayCount: 0, // no minimum play count
        autoPlayMinRating: 0, // no minimum rating
        autoPlayAvoidRecentlyPlayed: true, // avoid recently played
        autoPlayRecentlyPlayedHours: 24, // last 24 hours
        // Advanced option defaults
        autoPlayAllowExplicit: true, // allow explicit content
        autoPlayRequireCompleteTracks: true, // prefer complete tracks
        autoPlayBalanceArtists: true, // balance different artists
        autoPlayMaxSameArtist: 3, // max 3 consecutive from same artist
        autoPlayPreferHigherBitrate: false, // don't prioritize bitrate
        autoPlayAvoidDuplicateAlbums: false, // allow multiple from same album
        // Discovery setting defaults
        autoPlayDiscoveryWeight: 0.3, // 30% discovery, 70% familiar
        autoPlayRecommendationSampleSize: 5, // use last 5 songs for recommendations
        lyricAnimationStyle: 'scale',
        lyricGlowStrength: 0.8, // 0.0 - 1.0 user adjustable intensity multiplier
        steelseriesPort: 0,
    },
};

export const useSettingsStore = createWithEqualityFn<SettingsSlice>()(
    persist(
        devtools(
            immer((set, get) => ({
                actions: {
                    reset: () => {
                        if (!isElectron()) {
                            set({
                                ...initialState,
                                playback: {
                                    ...initialState.playback,
                                    type: PlaybackType.WEB,
                                },
                            });
                        } else {
                            set(initialState);
                        }
                    },
                    resetSampleRate: () => {
                        set((state) => {
                            state.playback.mpvProperties.audioSampleRateHz = 0;
                        });
                    },
                    setArtistItems: (items) => {
                        set((state) => {
                            state.general.artistItems = items;
                        });
                    },
                    setGenreBehavior: (target: GenreTarget) => {
                        set((state) => {
                            state.general.genreTarget = target;
                        });
                    },
                    setHomeItems: (items: SortableItem<HomeItem>[]) => {
                        set((state) => {
                            state.general.homeItems = items;
                        });
                    },
                    setSettings: (data) => {
                        set({ ...get(), ...data });
                    },
                    setSidebarItems: (items: SidebarItemType[]) => {
                        set((state) => {
                            state.general.sidebarItems = items;
                        });
                    },
                    setTable: (type: TableType, data: DataTableProps) => {
                        set((state) => {
                            state.tables[type] = data;
                        });
                    },
                    setTranscodingConfig: (config) => {
                        set((state) => {
                            state.playback.transcode = config;
                        });
                    },
                    toggleContextMenuItem: (item: ContextMenuItemType) => {
                        set((state) => {
                            state.general.disabledContextMenu[item] =
                                !state.general.disabledContextMenu[item];
                        });
                    },
                    toggleSidebarCollapseShare: () => {
                        set((state) => {
                            state.general.sidebarCollapseShared =
                                !state.general.sidebarCollapseShared;
                        });
                    },
                },
                ...initialState,
            })),
            { name: 'store_settings' },
        ),
        {
            merge: mergeOverridingColumns,
            migrate(persistedState, version) {
                if (version === 8) {
                    const state = persistedState as SettingsSlice;
                    state.general.sidebarItems = state.general.sidebarItems.filter(
                        (item) => item.id !== 'Folders',
                    );
                    state.general.sidebarItems.push({
                        disabled: false,
                        id: 'Artists-all',
                        label: i18n.t('page.sidebar.artists'),
                        route: AppRoute.LIBRARY_ARTISTS,
                    });
                }
                // Modshin: ensure single Settings item and presence of visualizer
                try {
                    const s = persistedState as SettingsSlice;
                    if (s?.general?.sidebarItems) {
                        let seenSettings = false;
                        s.general.sidebarItems = s.general.sidebarItems.filter((item) => {
                            if (item.id === 'Settings') {
                                if (seenSettings) return false;
                                seenSettings = true;
                            }
                            return true;
                        });
                        // Ensure visualizer present right after Now Playing (if exists) otherwise at start
                        if (!s.general.sidebarItems.find((i) => i.id === 'visualizer')) {
                            const nowPlayingIndex = s.general.sidebarItems.findIndex(
                                (i) => i.id === 'Now Playing',
                            );
                            const insertAt = nowPlayingIndex >= 0 ? nowPlayingIndex + 1 : 0;
                            s.general.sidebarItems.splice(insertAt, 0, {
                                disabled: false,
                                id: 'visualizer',
                                label: i18n.t('page.sidebar.visualizer'),
                                route: AppRoute.VISUALIZER,
                            });
                        }
                    }
                } catch (e) {
                    // swallow migration errors to avoid breaking load
                }

                // Version 10 migration: normalize Modshin visualizer settings to enum VALUE labels
                try {
                    const st = persistedState as SettingsSlice;
                    if (st.modshin) {
                        const mapEnum = (enu: Record<string, string>, raw: string | undefined) => {
                            if (!raw) return raw as any;
                            const values = Object.values(enu);
                            if (values.includes(raw)) return raw; // already a value
                            if ((enu as any)[raw]) return (enu as any)[raw]; // key -> value
                            return raw; // leave unknowns
                        };
                        st.modshin.visualizer = mapEnum((visualizerType as any), st.modshin.visualizer);
                        st.modshin.visualizerColorMode = mapEnum((visualizerColorMode as any), st.modshin.visualizerColorMode);
                        st.modshin.visualizerFreqScale = mapEnum((visualizerFreqScale as any), st.modshin.visualizerFreqScale);
                        st.modshin.visualizerMode = mapEnum((visualizerMode as any), st.modshin.visualizerMode);
                    }
                } catch (e) {
                    // ignore migration errors
                }

                // Version 11 migration: lyricAnimations (boolean) -> lyricAnimationStyle (enum)
                try {
                    const st = persistedState as SettingsSlice;
                    if (st.modshin) {
                        const anyMod: any = st.modshin;
                        if (anyMod.lyricAnimations !== undefined && anyMod.lyricAnimationStyle === undefined) {
                            const enabled = !!anyMod.lyricAnimations;
                            anyMod.lyricAnimationStyle = enabled ? 'chars' : 'none';
                            delete anyMod.lyricAnimations;
                        }
                        if (!anyMod.lyricAnimationStyle) {
                            anyMod.lyricAnimationStyle = 'scale';
                        }
                    }
                } catch (e) {
                    // ignore migration errors
                }

                // Version 12 migration: introduce lyricGlowStrength (default 0.8)
                try {
                    const st = persistedState as SettingsSlice;
                    if (st.modshin && (st.modshin as any).lyricGlowStrength === undefined) {
                        (st.modshin as any).lyricGlowStrength = 0.8;
                    }
                } catch (e) {}

                // Version 13 migration: introduce autoPlayTargetCount (default 5) & autoPlayOverfetch (default 3)
                try {
                    const st = persistedState as SettingsSlice;
                    if (st.modshin) {
                        const anyMod: any = st.modshin;
                        if (anyMod.autoPlayTargetCount === undefined) anyMod.autoPlayTargetCount = 5;
                        if (anyMod.autoPlayOverfetch === undefined) anyMod.autoPlayOverfetch = 3;
                    }
                } catch (e) {}

                // Version 14 migration: introduce autoPlayIntervalSeconds (default 60)
                try {
                    const st = persistedState as SettingsSlice;
                    if (st.modshin) {
                        const anyMod: any = st.modshin;
                        if (anyMod.autoPlayIntervalSeconds === undefined) anyMod.autoPlayIntervalSeconds = 60;
                    }
                } catch (e) {}

                // Version 15 migration: introduce autoPlayShowAddToast & autoPlayShowErrorToast (both default true)
                try {
                    const st = persistedState as SettingsSlice;
                    if (st.modshin) {
                        const anyMod: any = st.modshin;
                        if (anyMod.autoPlayShowAddToast === undefined) anyMod.autoPlayShowAddToast = true;
                        if (anyMod.autoPlayShowErrorToast === undefined) anyMod.autoPlayShowErrorToast = true;
                    }
                } catch (e) {}

                // Version 16 migration: introduce comprehensive AutoPlay configuration options
                try {
                    const st = persistedState as SettingsSlice;
                    if (st.modshin) {
                        const anyMod: any = st.modshin;
                        // Priority system defaults
                        if (anyMod.autoPlayPriorities === undefined) {
                            anyMod.autoPlayPriorities = ['similar-artist', 'same-genre', 'related-album', 'popular', 'random', 'fallback'];
                        }
                        if (anyMod.autoPlayStageWeights === undefined) {
                            anyMod.autoPlayStageWeights = {
                                'similar-artist': 1.0,
                                'same-genre': 0.8,
                                'related-album': 0.9,
                                'popular': 0.6,
                                'random': 0.4,
                                'fallback': 0.2
                            };
                        }
                        // Quality filter defaults
                        if (anyMod.autoPlayMinPlayCount === undefined) anyMod.autoPlayMinPlayCount = 0;
                        if (anyMod.autoPlayMinRating === undefined) anyMod.autoPlayMinRating = 0;
                        if (anyMod.autoPlayAvoidRecentlyPlayed === undefined) anyMod.autoPlayAvoidRecentlyPlayed = true;
                        if (anyMod.autoPlayRecentlyPlayedHours === undefined) anyMod.autoPlayRecentlyPlayedHours = 24;
                        // Advanced option defaults
                        if (anyMod.autoPlayAllowExplicit === undefined) anyMod.autoPlayAllowExplicit = true;
                        if (anyMod.autoPlayRequireCompleteTracks === undefined) anyMod.autoPlayRequireCompleteTracks = true;
                        if (anyMod.autoPlayBalanceArtists === undefined) anyMod.autoPlayBalanceArtists = true;
                        if (anyMod.autoPlayMaxSameArtist === undefined) anyMod.autoPlayMaxSameArtist = 3;
                        if (anyMod.autoPlayPreferHigherBitrate === undefined) anyMod.autoPlayPreferHigherBitrate = false;
                        if (anyMod.autoPlayAvoidDuplicateAlbums === undefined) anyMod.autoPlayAvoidDuplicateAlbums = false;
                        // Discovery setting defaults
                        if (anyMod.autoPlayDiscoveryWeight === undefined) anyMod.autoPlayDiscoveryWeight = 0.3;
                        // Version 17 migration: introduce autoPlayRecommendationSampleSize (default 5)
                        if (anyMod.autoPlayRecommendationSampleSize === undefined) anyMod.autoPlayRecommendationSampleSize = 5;
                        
                        // Version 18 migration: introduce configurable pipeline stages
                        if (anyMod.autoPlayPipelineStages === undefined) {
                            anyMod.autoPlayPipelineStages = [
                                {
                                    id: 'similar-full',
                                    name: 'Similar with Artists',
                                    description: 'Find similar songs respecting artist preferences',
                                    enabled: true,
                                    weight: 0.35,
                                    order: 1,
                                    type: 'similar-full' as any,
                                    parameters: {
                                        fetchMultiplier: 1.0,
                                        maxCount: 8,
                                        seedStrategy: 'recent' as any,
                                        seedCount: 2,
                                        includeArtistConstraints: true,
                                    }
                                },
                                {
                                    id: 'similar-no-artist',
                                    name: 'Similar (Broader)',
                                    description: 'Find similar songs without artist constraints',
                                    enabled: true,
                                    weight: 0.25,
                                    order: 2,
                                    type: 'similar-no-artist' as any,
                                    parameters: {
                                        fetchMultiplier: 1.5,
                                        maxCount: 6,
                                        seedStrategy: 'recent' as any,
                                        seedCount: 1,
                                        includeArtistConstraints: false,
                                    }
                                },
                                {
                                    id: 'genre-based',
                                    name: 'Genre Match',
                                    description: 'Songs from similar genres',
                                    enabled: true,
                                    weight: 0.20,
                                    order: 3,
                                    type: 'genre-based' as any,
                                    parameters: {
                                        fetchMultiplier: 1.0,
                                        maxCount: 4,
                                        seedStrategy: 'recent' as any,
                                        seedCount: 3,
                                        genreMatchStrength: 'loose' as any,
                                    }
                                },
                                {
                                    id: 'artist-radio',
                                    name: 'Artist Radio',
                                    description: 'More songs from current artists',
                                    enabled: false,
                                    weight: 0.15,
                                    order: 4,
                                    type: 'artist-radio' as any,
                                    parameters: {
                                        fetchMultiplier: 0.8,
                                        maxCount: 3,
                                        seedStrategy: 'current' as any,
                                        seedCount: 1,
                                    }
                                },
                                {
                                    id: 'random-genre',
                                    name: 'Random from Genres',
                                    description: 'Random songs from current genres',
                                    enabled: true,
                                    weight: 0.10,
                                    order: 5,
                                    type: 'random-genre' as any,
                                    parameters: {
                                        fetchMultiplier: 2.0,
                                        maxCount: 2,
                                        randomScope: 'recent-genres' as any,
                                    }
                                },
                                {
                                    id: 'random-fallback',
                                    name: 'Random Fallback',
                                    description: 'Random songs as last resort',
                                    enabled: true,
                                    weight: 0.05,
                                    order: 6,
                                    type: 'random-library' as any,
                                    parameters: {
                                        fetchMultiplier: 3.0,
                                        maxCount: 5,
                                        randomScope: 'library' as any,
                                    }
                                }
                            ];
                        }
                    }
                } catch (e) {}

                return persistedState;
            },
            name: 'store_settings',
            version: 18,
        },
    ),
);

export const useSettingsStoreActions = () => useSettingsStore((state) => state.actions);

export const usePlaybackSettings = () => useSettingsStore((state) => state.playback, shallow);

export const useTableSettings = (type: TableType) =>
    useSettingsStore((state) => state.tables[type]);

export const useGeneralSettings = () => useSettingsStore((state) => state.general, shallow);

export const usePlaybackType = () =>
    useSettingsStore((state) => {
        const isFallback = usePlayerStore.getState().fallback;

        if (isFallback) {
            return PlaybackType.WEB;
        }

        return state.playback.type;
    });

export const usePlayButtonBehavior = () =>
    useSettingsStore((state) => state.general.playButtonBehavior, shallow);

export const useWindowSettings = () => useSettingsStore((state) => state.window, shallow);

export const useHotkeySettings = () => useSettingsStore((state) => state.hotkeys, shallow);

export const useMpvSettings = () =>
    useSettingsStore((state) => state.playback.mpvProperties, shallow);

export const useLyricsSettings = () => useSettingsStore((state) => state.lyrics, shallow);

export const useRemoteSettings = () => useSettingsStore((state) => state.remote, shallow);

export const useFontSettings = () => useSettingsStore((state) => state.font, shallow);

export const useDiscordSettings = () => useSettingsStore((state) => state.discord, shallow);

export const useCssSettings = () => useSettingsStore((state) => state.css, shallow);

export interface ModshinSettings {
    visualizer: string;
    visualizerColorMode: string;
    visualizerFreqScale: string;
    visualizerMode: string;
    autoPlay: boolean;
    autoPlayTargetCount?: number; // desired number of trailing auto-added songs
    autoPlayOverfetch?: number; // multiplier for fetch count vs needed
    autoPlayIntervalSeconds?: number; // periodic fill interval seconds
    autoPlayShowAddToast?: boolean; // show success toast
    autoPlayShowErrorToast?: boolean; // show error toast
    autoPlayMaxStages?: number; // maximum recommendation stages per fill
    autoPlayMaxPerStage?: number; // maximum songs to fetch per stage
    autoPlayUseGenres?: boolean; // use genre information for recommendations
    autoPlayPreferSimilar?: boolean; // prefer similar songs over random
    autoPlayMinDuration?: number; // minimum song duration in seconds
    autoPlayMaxDuration?: number; // maximum song duration in seconds
    // Pipeline configuration system
    autoPlayPipelineStages?: AutoPlayStageConfig[]; // configurable recommendation pipeline
    autoPlayPriorities?: string[]; // ordered list of recommendation priorities (deprecated - use pipeline)
    autoPlayStageWeights?: Record<string, number>; // weight multipliers per stage (deprecated - use pipeline)
    // Quality filters
    autoPlayMinPlayCount?: number; // minimum play count filter
    autoPlayMinRating?: number; // minimum rating filter (0-5)
    autoPlayAvoidRecentlyPlayed?: boolean; // avoid recently played tracks
    autoPlayRecentlyPlayedHours?: number; // hours to consider "recently played"
    // Advanced options
    autoPlayAllowExplicit?: boolean; // allow explicit content
    autoPlayRequireCompleteTracks?: boolean; // only add complete (non-preview) tracks
    autoPlayBalanceArtists?: boolean; // try to balance different artists
    autoPlayMaxSameArtist?: number; // max consecutive tracks from same artist
    autoPlayPreferHigherBitrate?: boolean; // prefer higher quality audio
    autoPlayAvoidDuplicateAlbums?: boolean; // avoid multiple tracks from same album
    // Discovery settings
    autoPlayDiscoveryWeight?: number; // 0-1, how much to favor new/undiscovered content
    autoPlayRecommendationSampleSize?: number; // number of recent songs to use for recommendations (default 5)
    lyricAnimationStyle?: string; // none | scale | chars | karaoke
    lyricGlowStrength?: number; // 0-1 multiplier for glow intensity
    steelseriesPort?: number;
}

export const useModshinSettings = () => useSettingsStore((s) => s.modshin, shallow);
