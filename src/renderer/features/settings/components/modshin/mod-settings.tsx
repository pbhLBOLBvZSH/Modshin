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
