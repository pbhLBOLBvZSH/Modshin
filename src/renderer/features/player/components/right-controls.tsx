import type { Edge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import {
    attachClosestEdge,
    extractClosestEdge,
} from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { combine } from '@atlaskit/pragmatic-drag-and-drop/combine';
import {
    draggable,
    dropTargetForElements,
} from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import { disableNativeDragPreview } from '@atlaskit/pragmatic-drag-and-drop/element/disable-native-drag-preview';
import { useHotkeys, useMediaQuery } from '@mantine/hooks';
import isElectron from 'is-electron';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PlayerbarSlider } from '/@/renderer/features/player/components/playerbar-slider';
import { useRightControls } from '/@/renderer/features/player/hooks/use-right-controls';
import { useAutoPlayStatus } from '/@/renderer/features/player/hooks/use-autoplay-status';
import { useCreateFavorite, useDeleteFavorite, useSetRating } from '/@/renderer/features/shared';
import {
    useAppStoreActions,
    useCurrentServer,
    useCurrentSong,
    useHotkeySettings,
    useMuted,
    usePreviousSong,
    useSettingsStore,
    useSidebarStore,
    useSpeed,
    useVolume,
} from '/@/renderer/store';
import { useModshinSettings, useSettingsStoreActions, AutoPlayStageType } from '/@/renderer/store/settings.store';
import { ActionIcon } from '/@/shared/components/action-icon/action-icon';
import { DropdownMenu } from '/@/shared/components/dropdown-menu/dropdown-menu';
import { Flex } from '/@/shared/components/flex/flex';
import { Group } from '/@/shared/components/group/group';
import { Rating } from '/@/shared/components/rating/rating';
import { Slider } from '/@/shared/components/slider/slider';
import { Switch } from '/@/shared/components/switch/switch';


import { Divider } from '/@/shared/components/divider/divider';
import { Text } from '/@/shared/components/text/text';
import { Stack } from '/@/shared/components/stack/stack';
import { Button } from '/@/shared/components/button/button';
import { ScrollArea } from '/@/shared/components/scroll-area/scroll-area';
import { LibraryItem, QueueSong, ServerType, Song } from '/@/shared/types/domain-types';
import { dndUtils, DragData, DragOperation, DragTarget } from '/@/shared/types/drag-and-drop';

const ipc = isElectron() ? window.api.ipc : null;
const remote = isElectron() ? window.api.remote : null;

interface DraggablePipelineStageProps {
    stage: any;
    index: number;
    stages: any[];
    onReorder: (newStages: any[]) => void;
    onUpdate: (newStages: any[]) => void;
    t: (key: string) => string;
}

function DraggablePipelineStage({ stage, index, stages, onReorder, onUpdate, t }: DraggablePipelineStageProps) {
    const ref = useRef<HTMLDivElement | null>(null);
    const dragHandleRef = useRef<HTMLButtonElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isDraggedOver, setIsDraggedOver] = useState<Edge | null>(null);

    useEffect(() => {
        if (!ref.current || !dragHandleRef.current) {
            return;
        }

        return combine(
            draggable({
                element: dragHandleRef.current,
                getInitialData: () => {
                    const data = dndUtils.generateDragData({
                        id: [stage.id],
                        operation: [DragOperation.REORDER],
                        type: DragTarget.GENERIC,
                    });
                    return data;
                },
                onDragStart: () => {
                    setIsDragging(true);
                },
                onDrop: () => {
                    setIsDragging(false);
                },
                onGenerateDragPreview: (data) => {
                    disableNativeDragPreview({ nativeSetDragImage: data.nativeSetDragImage });
                },
            }),
            dropTargetForElements({
                canDrop: (args) => {
                    const data = args.source.data as unknown as DragData;
                    const isSelf = (args.source.data.id as string[])[0] === stage.id;
                    return dndUtils.isDropTarget(data.type, [DragTarget.GENERIC]) && !isSelf;
                },
                element: ref.current,
                getData: ({ element, input }) => {
                    const data = dndUtils.generateDragData({
                        id: [stage.id],
                        operation: [DragOperation.REORDER],
                        type: DragTarget.GENERIC,
                    });

                    return attachClosestEdge(data, {
                        allowedEdges: ['top', 'bottom'],
                        element,
                        input,
                    });
                },
                onDrag: (args) => {
                    const closestEdgeOfTarget: Edge | null = extractClosestEdge(args.self.data);
                    setIsDraggedOver(closestEdgeOfTarget);
                },
                onDragLeave: () => {
                    setIsDraggedOver(null);
                },
                onDrop: (args) => {
                    const closestEdgeOfTarget: Edge | null = extractClosestEdge(args.self.data);

                    const fromId = (args.source.data.id as string[])[0];
                    const toId = (args.self.data.id as string[])[0];
                    
                    const stageIds = stages.map(s => s.id);
                    const newOrder = dndUtils.reorderById({
                        edge: closestEdgeOfTarget,
                        idFrom: fromId,
                        idTo: toId,
                        list: stageIds,
                    });

                    // Reorder stages based on new ID order
                    const reorderedStages = newOrder.map(id => stages.find(s => s.id === id)!);
                    
                    // Update order property to match new positions
                    const updatedStages = reorderedStages.map((stage, idx) => ({
                        ...stage,
                        order: idx + 1
                    }));

                    onReorder(updatedStages);
                    setIsDraggedOver(null);
                },
            }),
        );
    }, [stages, stage.id, onReorder]);

    return (
        <div 
            key={stage.id} 
            ref={ref}
            style={{ 
                border: '1px solid var(--mantine-color-gray-3)', 
                borderRadius: 4, 
                padding: 8,
                opacity: isDragging ? 0.6 : 1,
                borderColor: isDraggedOver === 'top' ? 'var(--mantine-color-blue-5)' : 
                            isDraggedOver === 'bottom' ? 'var(--mantine-color-blue-5)' : 
                            'var(--mantine-color-gray-3)',
                borderTopWidth: isDraggedOver === 'top' ? 2 : 1,
                borderBottomWidth: isDraggedOver === 'bottom' ? 2 : 1,
            }}
        >
            <Group justify="space-between" align="center" mb="xs">
                <Group gap="xs" align="center">
                    <ActionIcon
                        ref={dragHandleRef}
                        icon="dragVertical"
                        size="xs"
                        variant="subtle"
                        style={{ cursor: 'grab' }}
                    />
                    <Text size="sm" fw={500}>{index + 1}. {stage.name}</Text>
                    <Switch
                        checked={stage.enabled}
                        onChange={(event) => {
                            const newStages = [...stages];
                            newStages[index] = { ...stage, enabled: event.currentTarget.checked };
                            onUpdate(newStages);
                        }}
                        size="xs"
                    />
                </Group>
                <Text size="xs" c="dimmed">{stage.type}</Text>
            </Group>
            {stage.enabled && (
                <Group gap="sm">
                    <div style={{ flex: 1 }}>
                        <Text size="xs" mb={8}>{t('player.autoPlay.weight')}: {stage.weight.toFixed(1)}</Text>
                        <div style={{ padding: '25px' }}>
                            <Slider
                                value={stage.weight}
                                onChange={(value) => {
                                    const newStages = [...stages];
                                    newStages[index] = { ...stage, weight: value };
                                    onUpdate(newStages);
                                }}
                                min={0.1}
                                max={3.0}
                                step={0.1}
                                size="xs"
                                marks={[
                                    { value: 0.5, label: '0.5' },
                                    { value: 1.0, label: '1.0' },
                                    { value: 2.0, label: '2.0' }
                                ]}
                            />
                        </div>
                    </div>
                    <div style={{ flex: 1 }}>
                        <Text size="xs" mb={8}>{t('player.autoPlay.fetch')}: {stage.parameters?.fetchCount || 20}</Text>
                        <div style={{ padding: '25px' }}>
                            <Slider
                                value={stage.parameters?.fetchCount || 20}
                                onChange={(value) => {
                                    const newStages = [...stages];
                                    newStages[index] = { 
                                        ...stage, 
                                        parameters: { 
                                            ...stage.parameters, 
                                            fetchCount: value 
                                        } 
                                    };
                                    onUpdate(newStages);
                                }}
                                min={10}
                                max={150}
                                step={10}
                                size="xs"
                                marks={[
                                    { value: 20, label: '20' },
                                    { value: 50, label: '50' },
                                    { value: 100, label: '100' }
                                ]}
                            />
                        </div>
                    </div>
                </Group>
            )}
        </div>
    );
}

export const RightControls = () => {
    const { t } = useTranslation();
    const isMinWidth = useMediaQuery('(max-width: 480px)');
    const volume = useVolume();
    const muted = useMuted();
    const server = useCurrentServer();
    const currentSong = useCurrentSong();
    const previousSong = usePreviousSong();
    const { setSideBar } = useAppStoreActions();
    const { rightExpanded: isQueueExpanded } = useSidebarStore();
    const { bindings } = useHotkeySettings();
    const {
        handleMute,
        handleSpeed,
        handleVolumeDown,
        handleVolumeSlider,
        handleVolumeUp,
        handleVolumeWheel,
    } = useRightControls();

    const speed = useSpeed();
    const volumeWidth = useSettingsStore((state) => state.general.volumeWidth);
    const modshinSettings = useModshinSettings();
    const { setSettings } = useSettingsStoreActions();
    const { autoPlayStatus } = useAutoPlayStatus();

    const updateRatingMutation = useSetRating({});
    const addToFavoritesMutation = useCreateFavorite({});
    const removeFromFavoritesMutation = useDeleteFavorite({});

    const handleAddToFavorites = (song: QueueSong | undefined) => {
        if (!song?.id) return;

        addToFavoritesMutation.mutate({
            query: {
                id: [song.id],
                type: LibraryItem.SONG,
            },
            serverId: song?.serverId,
        });
    };

    const handleUpdateRating = (rating: number) => {
        if (!currentSong) return;

        updateRatingMutation.mutate({
            query: {
                item: [currentSong],
                rating,
            },
            serverId: currentSong?.serverId,
        });
    };

    const handleRemoveFromFavorites = (song: QueueSong | undefined) => {
        if (!song?.id) return;

        removeFromFavoritesMutation.mutate({
            query: {
                id: [song.id],
                type: LibraryItem.SONG,
            },
            serverId: song?.serverId,
        });
    };

    const handleToggleFavorite = (song: QueueSong | undefined) => {
        if (!song?.id) return;

        if (song.userFavorite) {
            handleRemoveFromFavorites(song);
        } else {
            handleAddToFavorites(song);
        }
    };

    const handleToggleQueue = () => {
        setSideBar({ rightExpanded: !isQueueExpanded });
    };

    const formatPlaybackSpeedSliderLabel = (value: number) => {
        const bpm = Number(currentSong?.bpm);
        if (bpm > 0) {
            return `${value} x / ${(bpm * value).toFixed(1)} BPM`;
        }
        return `${value} x`;
    };

    const isSongDefined = Boolean(currentSong?.id);
    const showRating =
        isSongDefined &&
        (server?.type === ServerType.NAVIDROME || server?.type === ServerType.SUBSONIC);

    useHotkeys([
        [bindings.volumeDown.isGlobal ? '' : bindings.volumeDown.hotkey, handleVolumeDown],
        [bindings.volumeUp.isGlobal ? '' : bindings.volumeUp.hotkey, handleVolumeUp],
        [bindings.volumeMute.isGlobal ? '' : bindings.volumeMute.hotkey, handleMute],
        [bindings.toggleQueue.isGlobal ? '' : bindings.toggleQueue.hotkey, handleToggleQueue],
        [
            bindings.favoriteCurrentAdd.isGlobal ? '' : bindings.favoriteCurrentAdd.hotkey,
            () => handleAddToFavorites(currentSong),
        ],
        [
            bindings.favoriteCurrentRemove.isGlobal ? '' : bindings.favoriteCurrentRemove.hotkey,
            () => handleRemoveFromFavorites(currentSong),
        ],
        [
            bindings.favoriteCurrentToggle.isGlobal ? '' : bindings.favoriteCurrentToggle.hotkey,
            () => handleToggleFavorite(currentSong),
        ],
        [
            bindings.favoritePreviousAdd.isGlobal ? '' : bindings.favoritePreviousAdd.hotkey,
            () => handleAddToFavorites(previousSong),
        ],
        [
            bindings.favoritePreviousRemove.isGlobal ? '' : bindings.favoritePreviousRemove.hotkey,
            () => handleRemoveFromFavorites(previousSong),
        ],
        [
            bindings.favoritePreviousToggle.isGlobal ? '' : bindings.favoritePreviousToggle.hotkey,
            () => handleToggleFavorite(previousSong),
        ],
        [bindings.rate0.isGlobal ? '' : bindings.rate0.hotkey, () => handleUpdateRating(0)],
        [bindings.rate1.isGlobal ? '' : bindings.rate1.hotkey, () => handleUpdateRating(1)],
        [bindings.rate2.isGlobal ? '' : bindings.rate2.hotkey, () => handleUpdateRating(2)],
        [bindings.rate3.isGlobal ? '' : bindings.rate3.hotkey, () => handleUpdateRating(3)],
        [bindings.rate4.isGlobal ? '' : bindings.rate4.hotkey, () => handleUpdateRating(4)],
        [bindings.rate5.isGlobal ? '' : bindings.rate5.hotkey, () => handleUpdateRating(5)],
    ]);

    useEffect(() => {
        if (remote) {
            remote.requestFavorite((_event, { favorite, id, serverId }) => {
                const mutator = favorite ? addToFavoritesMutation : removeFromFavoritesMutation;
                mutator.mutate({
                    query: {
                        id: [id],
                        type: LibraryItem.SONG,
                    },
                    serverId,
                });
            });

            remote.requestRating((_event, { id, rating, serverId }) => {
                updateRatingMutation.mutate({
                    query: {
                        item: [
                            {
                                id,
                                itemType: LibraryItem.SONG,
                                serverId,
                            } as Song, // This is not a type-safe cast, but it works because those are all the prop
                        ],
                        rating,
                    },
                    serverId,
                });
            });

            return () => {
                ipc?.removeAllListeners('request-favorite');
                ipc?.removeAllListeners('request-rating');
            };
        }

        return () => {};
    }, [addToFavoritesMutation, removeFromFavoritesMutation, updateRatingMutation]);

    return (
        <Flex align="flex-end" direction="column" h="100%" px="1rem" py="0.5rem">
            <Group h="calc(100% / 3)">
                {showRating && (
                    <Rating
                        onChange={handleUpdateRating}
                        size="xs"
                        value={currentSong?.userRating || 0}
                    />
                )}
            </Group>
            <Group align="center" gap="xs" wrap="nowrap">
                <DropdownMenu arrowOffset={12} offset={0} position="top-end" width={480} withArrow>
                    <DropdownMenu.Target>
                        <ActionIcon
                            icon="settings"
                            iconProps={{
                                size: 'lg',
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                            }}
                            size="sm"
                            tooltip={{
                                label: 'AutoPlay & Player Settings',
                                openDelay: 0,
                            }}
                            variant="subtle"
                        />
                    </DropdownMenu.Target>
                    <DropdownMenu.Dropdown>
                        <ScrollArea style={{ maxHeight: '40vh' }} scrollHideDelay={1500}>
                            <Stack gap="md" style={{ padding: '17px' }}>
                            {/* Playback Speed */}
                            <div>
                                <Text size="sm" fw={500} mb="xs">{t('player.autoPlay.playbackSpeed')}</Text>
                                <Slider
                                    label={formatPlaybackSpeedSliderLabel}
                                    marks={[
                                        { label: '0.5', value: 0.5 },
                                        { label: '0.75', value: 0.75 },
                                        { label: '1', value: 1 },
                                        { label: '1.25', value: 1.25 },
                                        { label: '1.5', value: 1.5 },
                                    ]}
                                    max={1.5}
                                    min={0.5}
                                    onChange={handleSpeed}
                                    onDoubleClick={() => handleSpeed(1)}
                                    step={0.01}
                                    styles={{
                                        markLabel: {
                                            paddingTop: '0.5rem',
                                        },
                                        root: {
                                            paddingBottom: '1rem',
                                        },
                                    }}
                                    value={speed}
                                />
                            </div>

                            <Divider />

                            {/* Sample Size Slider - moved above toast toggles as requested */}
                            <div>
                                <Text size="sm" fw={500} mb="xs">Recommendation Sample Size</Text>
                                <Slider
                                    defaultValue={modshinSettings.autoPlayRecommendationSampleSize ?? 5}
                                    min={1}
                                    max={20}
                                    step={1}
                                    marks={[
                                        { value: 1, label: '1' },
                                        { value: 5, label: '5' },
                                        { value: 10, label: '10' },
                                        { value: 20, label: '20' },
                                    ]}
                                    onChange={(value) => {
                                        if (typeof value !== 'number') return;
                                        setSettings({
                                            modshin: {
                                                ...modshinSettings,
                                                autoPlayRecommendationSampleSize: value,
                                            },
                                        });
                                    }}
                                    styles={{
                                        markLabel: {
                                            paddingTop: '0.5rem',
                                        },
                                        root: {
                                            paddingBottom: '1rem',
                                        },
                                    }}
                                />
                            </div>

                            <Divider />

                            {/* AutoPlay Status Display */}
                            <div>
                                <Text size="sm" fw={500} mb="xs">AutoPlay Status</Text>
                                <Group gap="xs" align="center">
                                    <Switch
                                        checked={modshinSettings.autoPlay ?? false}
                                        onChange={(event) => {
                                            setSettings({
                                                modshin: {
                                                    ...modshinSettings,
                                                    autoPlay: event.currentTarget.checked,
                                                },
                                            });
                                        }}
                                        size="sm"
                                    />
                                    <Text size="sm" c={autoPlayStatus.isEnabled ? 'green' : 'dimmed'}>
                                        {autoPlayStatus.statusText}
                                    </Text>
                                </Group>
                                {autoPlayStatus.isEnabled && (
                                    <Text size="xs" c="dimmed" mt="xs">
                                        {autoPlayStatus.currentTrailing}/{autoPlayStatus.targetCount} queued • 
                                        Status: {autoPlayStatus.status}
                                    </Text>
                                )}
                            </div>

                            {/* Toast Settings - moved below sample size as requested */}
                            <div>
                                <Text size="sm" fw={500} mb="sm">Toast Settings</Text>
                                <Stack gap="sm">
                                    <Group justify="space-between" align="center">
                                        <Text size="sm">Show Added Toast</Text>
                                        <Switch
                                            checked={modshinSettings.autoPlayShowAddToast ?? true}
                                            onChange={(event) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayShowAddToast: event.currentTarget.checked,
                                                    },
                                                });
                                            }}
                                            size="sm"
                                        />
                                    </Group>
                                    <Group justify="space-between" align="center">
                                        <Text size="sm">Show Error Toast</Text>
                                        <Switch
                                            checked={modshinSettings.autoPlayShowErrorToast ?? true}
                                            onChange={(event) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayShowErrorToast: event.currentTarget.checked,
                                                    },
                                                });
                                            }}
                                            size="sm"
                                        />
                                    </Group>
                                </Stack>
                            </div>

                            <Divider />

                            {/* AutoPlay Configuration */}
                            <div>
                                <Text size="sm" fw={500} mb="sm">{t('player.autoPlay.configuration')}</Text>
                                <Stack gap="sm">
                                    <div>
                                        <Text size="sm" mb="md">{t('player.autoPlay.targetCount')}: {modshinSettings.autoPlayTargetCount ?? 5}</Text>
                                        <div style={{ padding: '25px' }}>
                                            <Slider
                                                value={modshinSettings.autoPlayTargetCount ?? 5}
                                                onChange={(value) => {
                                                    setSettings({
                                                        modshin: {
                                                            ...modshinSettings,
                                                            autoPlayTargetCount: value,
                                                        },
                                                    });
                                                }}
                                                min={1}
                                                max={25}
                                                step={1}
                                                marks={[
                                                    { value: 1, label: '1' },
                                                    { value: 5, label: '5' },
                                                    { value: 10, label: '10' },
                                                    { value: 15, label: '15' },
                                                    { value: 25, label: '25' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Text size="sm" mb="md">{t('player.autoPlay.fillInterval')}: {Math.floor((modshinSettings.autoPlayIntervalSeconds ?? 60) / 60)}m {(modshinSettings.autoPlayIntervalSeconds ?? 60) % 60}s</Text>
                                        <div style={{ padding: '25px' }}>
                                            <Slider
                                                value={modshinSettings.autoPlayIntervalSeconds ?? 60}
                                                onChange={(value) => {
                                                    setSettings({
                                                        modshin: {
                                                            ...modshinSettings,
                                                            autoPlayIntervalSeconds: value,
                                                        },
                                                    });
                                                }}
                                                min={10}
                                                max={600}
                                                step={10}
                                                marks={[
                                                    { value: 30, label: '30s' },
                                                    { value: 60, label: '1m' },
                                                    { value: 180, label: '3m' },
                                                    { value: 300, label: '5m' },
                                                    { value: 600, label: '10m' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                    <Group justify="space-between" align="center">
                                        <Text size="sm">{t('player.autoPlay.useGenres')}</Text>
                                        <Switch
                                            checked={modshinSettings.autoPlayUseGenres ?? true}
                                            onChange={(event) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayUseGenres: event.currentTarget.checked,
                                                    },
                                                });
                                            }}
                                            size="sm"
                                        />
                                    </Group>
                                    <Group justify="space-between" align="center">
                                        <Text size="sm">{t('player.autoPlay.preferSimilar')}</Text>
                                        <Switch
                                            checked={modshinSettings.autoPlayPreferSimilar ?? true}
                                            onChange={(event) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayPreferSimilar: event.currentTarget.checked,
                                                    },
                                                });
                                            }}
                                            size="sm"
                                        />
                                    </Group>
                                </Stack>
                            </div>

                            <Divider />

                            {/* Quality Filters */}
                            <div>
                                <Text size="sm" fw={500} mb="sm">{t('player.autoPlay.qualityFilters')}</Text>
                                <Stack gap="sm">
                                    <div>
                                        <Text size="sm" mb="md">{t('player.autoPlay.minRating')}: {modshinSettings.autoPlayMinRating ?? 0} {(modshinSettings.autoPlayMinRating ?? 0) > 0 ? '★' : `(${t('player.autoPlay.any')})`}</Text>
                                        <div style={{ padding: '25px' }}>
                                            <Slider
                                                value={modshinSettings.autoPlayMinRating ?? 0}
                                                onChange={(value) => {
                                                    setSettings({
                                                        modshin: {
                                                            ...modshinSettings,
                                                            autoPlayMinRating: value,
                                                        },
                                                    });
                                                }}
                                                min={0}
                                                max={5}
                                                step={1}
                                                marks={[
                                                    { value: 0, label: t('player.autoPlay.any') },
                                                    { value: 1, label: '1★' },
                                                    { value: 3, label: '3★' },
                                                    { value: 5, label: '5★' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Text size="sm" mb="md">{t('player.autoPlay.minDuration')}: {(modshinSettings.autoPlayMinDuration ?? 0) === 0 ? t('player.autoPlay.any') : `${Math.floor((modshinSettings.autoPlayMinDuration ?? 0) / 60)}:${String((modshinSettings.autoPlayMinDuration ?? 0) % 60).padStart(2, '0')}`}</Text>
                                        <div style={{ padding: '25px' }}>
                                            <Slider
                                                value={modshinSettings.autoPlayMinDuration ?? 0}
                                                onChange={(value) => {
                                                    setSettings({
                                                        modshin: {
                                                            ...modshinSettings,
                                                            autoPlayMinDuration: value,
                                                        },
                                                    });
                                                }}
                                                min={0}
                                                max={1800}
                                                step={30}
                                                marks={[
                                                    { value: 0, label: t('player.autoPlay.any') },
                                                    { value: 60, label: '1m' },
                                                    { value: 180, label: '3m' },
                                                    { value: 300, label: '5m' },
                                                    { value: 600, label: '10m' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Text size="sm" mb="md">{t('player.autoPlay.maxDuration')}: {(modshinSettings.autoPlayMaxDuration ?? 0) === 0 ? t('player.autoPlay.any') : `${Math.floor((modshinSettings.autoPlayMaxDuration ?? 0) / 60)}:${String((modshinSettings.autoPlayMaxDuration ?? 0) % 60).padStart(2, '0')}`}</Text>
                                        <div style={{ padding: '25px' }}>
                                            <Slider
                                                value={modshinSettings.autoPlayMaxDuration ?? 0}
                                                onChange={(value) => {
                                                    setSettings({
                                                        modshin: {
                                                            ...modshinSettings,
                                                            autoPlayMaxDuration: value,
                                                        },
                                                    });
                                                }}
                                                min={0}
                                                max={3600}
                                                step={30}
                                                marks={[
                                                    { value: 0, label: t('player.autoPlay.any') },
                                                    { value: 180, label: '3m' },
                                                    { value: 300, label: '5m' },
                                                    { value: 600, label: '10m' },
                                                    { value: 1800, label: '30m' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                </Stack>
                            </div>

                            <Divider />

                            {/* Advanced Options */}
                            <div>
                                <Text size="sm" fw={500} mb="sm">{t('player.autoPlay.advancedOptions')}</Text>
                                <Stack gap="sm">
                                    <Group justify="space-between" align="center">
                                        <Text size="sm">{t('player.autoPlay.balanceArtists')}</Text>
                                        <Switch
                                            checked={modshinSettings.autoPlayBalanceArtists ?? true}
                                            onChange={(event) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayBalanceArtists: event.currentTarget.checked,
                                                    },
                                                });
                                            }}
                                            size="sm"
                                        />
                                    </Group>
                                    <Group justify="space-between" align="center">
                                        <Text size="sm">{t('player.autoPlay.avoidRecent')}</Text>
                                        <Switch
                                            checked={modshinSettings.autoPlayAvoidRecentlyPlayed ?? true}
                                            onChange={(event) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayAvoidRecentlyPlayed: event.currentTarget.checked,
                                                    },
                                                });
                                            }}
                                            size="sm"
                                        />
                                    </Group>
                                    <Group justify="space-between" align="center">
                                        <Text size="sm">{t('player.autoPlay.allowExplicit')}</Text>
                                        <Switch
                                            checked={modshinSettings.autoPlayAllowExplicit ?? true}
                                            onChange={(event) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayAllowExplicit: event.currentTarget.checked,
                                                    },
                                                });
                                            }}
                                            size="sm"
                                        />
                                    </Group>
                                </Stack>
                            </div>

                            <Divider />

                            {/* Pipeline Configuration */}
                            <div>
                                <Text size="sm" fw={500} mb="sm">{t('player.autoPlay.recommendationPipeline')}</Text>
                                <Stack gap="xs">
                                    <Text size="xs" c="dimmed">{t('player.autoPlay.pipelineDescription')}</Text>
                                    {(modshinSettings.autoPlayPipelineStages || []).map((stage, index) => (
                                        <DraggablePipelineStage
                                            key={stage.id}
                                            stage={stage}
                                            index={index}
                                            stages={modshinSettings.autoPlayPipelineStages || []}
                                            onReorder={(newStages) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayPipelineStages: newStages,
                                                    },
                                                });
                                            }}
                                            onUpdate={(newStages) => {
                                                setSettings({
                                                    modshin: {
                                                        ...modshinSettings,
                                                        autoPlayPipelineStages: newStages,
                                                    },
                                                });
                                            }}
                                            t={t}
                                        />
                                    ))}
                                    <Button
                                        variant="light"
                                        size="xs"
                                        onClick={() => {
                                            // Reset to default pipeline
                                            const defaultStages = [
                                                {
                                                    id: 'similar-full-1',
                                                    name: t('player.autoPlay.similarFullContext'),
                                                    description: t('player.autoPlay.similarFullContextDesc'),
                                                    type: AutoPlayStageType.SIMILAR_FULL,
                                                    enabled: true,
                                                    weight: 1.5,
                                                    order: 1,
                                                    parameters: {
                                                        fetchCount: 30,
                                                        fetchMultiplier: 1.5,
                                                        seedStrategy: 'recent' as const,
                                                        seedCount: 1,
                                                        includeArtistConstraints: true,
                                                        maxCount: 15
                                                    }
                                                },
                                                {
                                                    id: 'similar-no-artist-2',
                                                    name: t('player.autoPlay.similarNoArtistFilter'),
                                                    description: t('player.autoPlay.similarNoArtistFilterDesc'),
                                                    type: AutoPlayStageType.SIMILAR_NO_ARTIST,
                                                    enabled: true,
                                                    weight: 1.2,
                                                    order: 2,
                                                    parameters: {
                                                        fetchCount: 40,
                                                        fetchMultiplier: 2.0,
                                                        seedStrategy: 'recent' as const,
                                                        seedCount: 1,
                                                        includeArtistConstraints: false,
                                                        maxCount: 10
                                                    }
                                                },
                                                {
                                                    id: 'similar-widen-3',
                                                    name: t('player.autoPlay.similarWideNet'),
                                                    description: t('player.autoPlay.similarWideNetDesc'),
                                                    type: AutoPlayStageType.SIMILAR_WIDEN,
                                                    enabled: true,
                                                    weight: 1.0,
                                                    order: 3,
                                                    parameters: {
                                                        fetchCount: 100,
                                                        fetchMultiplier: 1.0,
                                                        seedStrategy: 'recent' as const,
                                                        seedCount: 1,
                                                        includeArtistConstraints: false,
                                                        maxCount: 8
                                                    }
                                                },
                                                {
                                                    id: 'genre-based-4',
                                                    name: t('player.autoPlay.genreExploration'),
                                                    description: t('player.autoPlay.genreExplorationDesc'),
                                                    type: AutoPlayStageType.GENRE_BASED,
                                                    enabled: true,
                                                    weight: 0.8,
                                                    order: 4,
                                                    parameters: {
                                                        fetchCount: 25,
                                                        fetchMultiplier: 1.0,
                                                        seedStrategy: 'recent' as const,
                                                        seedCount: 2,
                                                        includeArtistConstraints: false,
                                                        maxCount: 6
                                                    }
                                                },
                                                {
                                                    id: 'artist-radio-5',
                                                    name: t('player.autoPlay.artistRadio'),
                                                    description: t('player.autoPlay.artistRadioDesc'),
                                                    type: AutoPlayStageType.ARTIST_RADIO,
                                                    enabled: true,
                                                    weight: 0.6,
                                                    order: 5,
                                                    parameters: {
                                                        fetchCount: 30,
                                                        fetchMultiplier: 1.0,
                                                        seedStrategy: 'random' as const,
                                                        seedCount: 1,
                                                        includeArtistConstraints: true,
                                                        maxCount: 5
                                                    }
                                                },
                                                {
                                                    id: 'random-library-6',
                                                    name: t('player.autoPlay.randomDiscovery'),
                                                    description: t('player.autoPlay.randomDiscoveryDesc'),
                                                    type: AutoPlayStageType.RANDOM_LIBRARY,
                                                    enabled: true,
                                                    weight: 0.4,
                                                    order: 6,
                                                    parameters: {
                                                        fetchCount: 50,
                                                        fetchMultiplier: 1.0,
                                                        seedStrategy: 'current' as const,
                                                        seedCount: 1,
                                                        includeArtistConstraints: false,
                                                        maxCount: 4
                                                    }
                                                }
                                            ];
                                            setSettings({
                                                modshin: {
                                                    ...modshinSettings,
                                                    autoPlayPipelineStages: defaultStages,
                                                },
                                            });
                                        }}
                                    >
                                        {t('player.autoPlay.resetToDefault')}
                                    </Button>
                                </Stack>
                            </div>
                            </Stack>
                        </ScrollArea>
                    </DropdownMenu.Dropdown>
                </DropdownMenu>
                <ActionIcon
                    icon="favorite"
                    iconProps={{
                        fill: currentSong?.userFavorite ? 'primary' : undefined,
                        size: 'lg',
                    }}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(currentSong);
                    }}
                    size="sm"
                    tooltip={{
                        label: currentSong?.userFavorite
                            ? t('player.unfavorite', { postProcess: 'titleCase' })
                            : t('player.favorite', { postProcess: 'titleCase' }),
                        openDelay: 0,
                    }}
                    variant="subtle"
                />
                <ActionIcon
                    icon={isQueueExpanded ? 'panelRightClose' : 'panelRightOpen'}
                    iconProps={{
                        size: 'lg',
                    }}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleToggleQueue();
                    }}
                    size="sm"
                    tooltip={{
                        label: t('player.viewQueue', { postProcess: 'titleCase' }),
                        openDelay: 0,
                    }}
                    variant="subtle"
                />
                <ActionIcon
                    icon={muted ? 'volumeMute' : volume > 50 ? 'volumeMax' : 'volumeNormal'}
                    iconProps={{
                        color: muted ? 'muted' : undefined,
                        size: 'xl',
                    }}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleMute();
                    }}
                    onWheel={handleVolumeWheel}
                    size="sm"
                    tooltip={{
                        label: muted ? t('player.muted', { postProcess: 'titleCase' }) : volume,
                        openDelay: 0,
                    }}
                    variant="subtle"
                />
                {!isMinWidth ? (
                    <PlayerbarSlider
                        max={100}
                        min={0}
                        onChange={handleVolumeSlider}
                        onWheel={handleVolumeWheel}
                        size={6}
                        value={volume}
                        w={volumeWidth}
                    />
                ) : null}
            </Group>
            <Group h="calc(100% / 3)" />
        </Flex>
    );
};
