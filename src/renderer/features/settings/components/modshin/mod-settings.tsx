import { useModshinSettings, useSettingsStoreActions } from '../../../../store/settings.store';
import { SettingsSection } from '/@/renderer/features/settings/components/settings-section';
import { useTranslation } from 'react-i18next';
import { Select, Switch, NumberInput, Slider } from '@mantine/core';
import { visualizerType, visualizerColorMode, visualizerFreqScale, visualizerMode } from '/@/shared/types/types';


export const ModSettings = () => {
    const { t } = useTranslation();
    const settings = useModshinSettings();
    const { setSettings } = useSettingsStoreActions();

    const modshinOptions = [
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlay}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        if (!e) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlay: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: t('setting.autoPlay', {
                context: 'description',
                postProcess: 'sentenceCase',
            }),
            title: t('setting.autoPlay', { postProcess: 'sentenceCase' }),
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayShowAddToast ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayShowAddToast: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Show toast listing songs appended by AutoPlay.',
            title: 'AutoPlay Added Toast',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayShowErrorToast ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayShowErrorToast: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Show toast when AutoPlay fails to fetch songs.',
            title: 'AutoPlay Error Toast',
        },
        {
            control: (
                <NumberInput
                    min={0}
                    max={25}
                    step={1}
                    defaultValue={settings.autoPlayTargetCount ?? 5}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayTargetCount: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Desired trailing similar songs to keep queued (0 disables filling).',
            title: 'AutoPlay Target Count',
        },
        {
            control: (
                <NumberInput
                    min={1}
                    max={10}
                    step={1}
                    defaultValue={settings.autoPlayOverfetch ?? 50}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 999);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayOverfetch: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Multiplier for recommendations fetched vs needed (improves dedupe).',
            title: 'AutoPlay Overfetch Multiplier',
        },
        {
            control: (
                <NumberInput
                    min={0}
                    max={600}
                    step={5}
                    defaultValue={settings.autoPlayIntervalSeconds ?? 60}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayIntervalSeconds: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Interval (seconds) for periodic AutoPlay fill (0 = off).',
            title: 'AutoPlay Fill Interval',
        },
        {
            control: (
                <NumberInput
                    min={1}
                    max={6}
                    step={1}
                    defaultValue={settings.autoPlayMaxStages ?? 6}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayMaxStages: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Maximum recommendation stages per fill attempt (1-6).',
            title: 'AutoPlay Max Stages',
        },
        {
            control: (
                <NumberInput
                    min={10}
                    max={200}
                    step={10}
                    defaultValue={settings.autoPlayMaxPerStage ?? 60}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayMaxPerStage: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Maximum songs to fetch per recommendation stage.',
            title: 'AutoPlay Max Per Stage',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayUseGenres ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayUseGenres: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Use genre information for better recommendations.',
            title: 'AutoPlay Use Genres',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayPreferSimilar ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayPreferSimilar: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Prefer similar songs over random selection.',
            title: 'AutoPlay Prefer Similar',
        },
        {
            control: (
                <NumberInput
                    min={0}
                    max={30}
                    step={1}
                    defaultValue={settings.autoPlayMinDuration ?? 0}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayMinDuration: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Minimum song duration in seconds (0 = no limit).',
            title: 'AutoPlay Min Duration',
        },
        {
            control: (
                <NumberInput
                    min={0}
                    max={3600}
                    step={30}
                    defaultValue={settings.autoPlayMaxDuration ?? 0}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayMaxDuration: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Maximum song duration in seconds (0 = no limit).',
            title: 'AutoPlay Max Duration',
        },
        // Priority and Weighting Settings
        {
            control: (
                <NumberInput
                    min={0}
                    max={10}
                    step={1}
                    defaultValue={settings.autoPlayMinPlayCount ?? 0}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayMinPlayCount: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Minimum play count for AutoPlay recommendations (0 = no limit).',
            title: 'Min Play Count Filter',
        },
        {
            control: (
                <NumberInput
                    min={0}
                    max={5}
                    step={1}
                    defaultValue={settings.autoPlayMinRating ?? 0}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayMinRating: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Minimum star rating for AutoPlay recommendations (0 = no limit).',
            title: 'Min Rating Filter',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayAvoidRecentlyPlayed ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayAvoidRecentlyPlayed: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Avoid tracks played recently when recommending new songs.',
            title: 'Avoid Recently Played',
        },
        {
            control: (
                <NumberInput
                    min={1}
                    max={168}
                    step={1}
                    defaultValue={settings.autoPlayRecentlyPlayedHours ?? 24}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayRecentlyPlayedHours: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Hours to consider a track "recently played" (1-168 hours).',
            title: 'Recently Played Timeframe',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayBalanceArtists ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayBalanceArtists: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Try to balance different artists in AutoPlay recommendations.',
            title: 'Balance Artists',
        },
        {
            control: (
                <NumberInput
                    min={1}
                    max={10}
                    step={1}
                    defaultValue={settings.autoPlayMaxSameArtist ?? 3}
                    onBlur={(e) => {
                        const value = parseInt(e.currentTarget.value, 10);
                        if (Number.isNaN(value)) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayMaxSameArtist: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Maximum consecutive tracks from the same artist.',
            title: 'Max Consecutive Same Artist',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayAllowExplicit ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayAllowExplicit: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Allow explicit content in AutoPlay recommendations.',
            title: 'Allow Explicit Content',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayRequireCompleteTracks ?? true}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayRequireCompleteTracks: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Only add complete tracks (avoid previews/samples).',
            title: 'Require Complete Tracks',
        },
        {
            control: (
                <Switch
                    defaultChecked={settings.autoPlayAvoidDuplicateAlbums ?? false}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayAvoidDuplicateAlbums: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: 'Avoid multiple tracks from the same album in recommendations.',
            title: 'Avoid Duplicate Albums',
        },
        {
            control: (
                <Slider
                    style={{ minWidth: '240px', width: '100%' }}
                    defaultValue={Math.round((settings.autoPlayDiscoveryWeight ?? 0.3) * 100)}
                    min={0}
                    max={100}
                    step={5}
                    marks={[
                        { value: 0, label: '0% (Familiar)' },
                        { value: 50, label: '50%' },
                        { value: 100, label: '100% (Discovery)' },
                    ]}
                    onChange={(value) => {
                        if (typeof value !== 'number') return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayDiscoveryWeight: value / 100,
                            },
                        });
                    }}
                />
            ),
            description: 'Balance between familiar content (0%) and new discoveries (100%).',
            title: 'Discovery vs Familiar Balance',
        },
        {
            control: (
                <Slider
                    style={{ minWidth: '240px', width: '100%' }}
                    defaultValue={settings.autoPlayRecommendationSampleSize ?? 5}
                    min={1}
                    max={20}
                    step={1}
                    marks={[
                        { value: 1, label: '1 Song' },
                        { value: 5, label: '5 Songs' },
                        { value: 10, label: '10 Songs' },
                        { value: 20, label: '20 Songs' },
                    ]}
                    onChange={(value) => {
                        if (typeof value !== 'number') return;
                        setSettings({
                            modshin: {
                                ...settings,
                                autoPlayRecommendationSampleSize: value,
                            },
                        });
                    }}
                />
            ),
            description: 'Number of recent songs to analyze when generating recommendations (instead of just the current song).',
            title: 'Recommendation Sample Size',
        },
        {
            control: (
                <Select
                    defaultValue={settings.lyricAnimationStyle || 'scale'}
                    data={[
                        { value: 'none', label: 'None' },
                        { value: 'scale', label: 'Scale' },
                        { value: 'chars', label: 'Per Characters' },
                        { value: 'karaoke', label: 'Karaoke Fill' },
                    ]}
                    onChange={(value: string | null) => {
                        if (!value) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                lyricAnimationStyle: value,
                            },
                        });
                    }}
                />
            ),
            description: t('setting.lyricAnimations', {
                context: 'description',
                postProcess: 'sentenceCase',
            }),
            title: t('setting.lyricAnimations', { postProcess: 'sentenceCase' }),
        },
        {
            control: (
                <Slider
                    style={{ minWidth: '240px', width: '100%' }}
                    defaultValue={Math.round((settings.lyricGlowStrength ?? 0.8) * 100)}
                    min={0}
                    max={100}
                    step={1}
                    marks={[
                        { value: 0, label: '0%' },
                        { value: 50, label: '50%' },
                        { value: 100, label: '100%' },
                    ]}
                    onChange={(value) => {
                        if (typeof value !== 'number') return;
                        setSettings({
                            modshin: {
                                ...settings,
                                lyricGlowStrength: value / 100,
                            },
                        });
                    }}
                />
            ),
            description: 'Halo glow intensity for animated lyrics (live, 0-100%)',
            title: 'Lyric Glow Intensity',
        },
        {
            control: (
                <NumberInput
                    defaultValue={settings.steelseriesPort}
                    onBlur={(e) => {
                        setSettings({
                            modshin: {
                                ...settings,
                                steelseriesPort: parseInt(e.currentTarget.value, 10),
                            },
                        });
                    }}
                />
            ),
            description: t('setting.steelseries', {
                context: 'description',
                postProcess: 'sentenceCase',
            }),
            title: t('setting.steelseries', { postProcess: 'sentenceCase' }),
        },
        {
            control: (
                <Select
                    defaultValue={settings.visualizer}
                    data={Object.values(visualizerType)}
                    onChange={(value: string | null) => {
                        if (!value) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                visualizer: value,
                            },
                        });
                    }}
                />
            ),
            description: t('setting.visualizer', {
                context: 'description',
                postProcess: 'sentenceCase',
            }),
            title: t('setting.visualizer', { postProcess: 'sentenceCase' }),
        },
        {
            control: (
                <Select
                    defaultValue={settings.visualizerColorMode}
                    data={Object.values(visualizerColorMode)}
                    onChange={(value: string | null) => {
                        if (!value) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                visualizerColorMode: value,
                            },
                        });
                    }}
                />
            ),
            description: t('setting.visualizerColorMode', {
                context: 'description',
                postProcess: 'sentenceCase',
            }),
            title: t('setting.visualizerColorMode', { postProcess: 'sentenceCase' }),
        },
        {
            control: (
                <Select
                    defaultValue={settings.visualizerFreqScale}
                    data={Object.values(visualizerFreqScale)}
                    onChange={(value: string | null) => {
                        if (!value) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                visualizerFreqScale: value,
                            },
                        });
                    }}
                />
            ),
            description: t('setting.visualizerFreqScale', {
                context: 'description',
                postProcess: 'sentenceCase',
            }),
            title: t('setting.visualizerFreqScale', { postProcess: 'sentenceCase' }),
        },
        {
            control: (
                <Select
                    defaultValue={settings.visualizerMode}
                    data={Object.values(visualizerMode)}
                    onChange={(value: string | null) => {
                        if (!value) return;
                        setSettings({
                            modshin: {
                                ...settings,
                                visualizerMode: value,
                            },
                        });
                    }}
                />
            ),
            description: t('setting.visualizerMode', {
                context: 'description',
                postProcess: 'sentenceCase',
            }),
            title: t('setting.visualizerMode', { postProcess: 'sentenceCase' }),
        }
    ];

    return <SettingsSection options={modshinOptions} />;
};
