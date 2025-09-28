import isElectron from 'is-electron';
import debounce from 'lodash/debounce';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useScrobble } from '/@/renderer/features/player/hooks/use-scrobble';
import { updateSong } from '/@/renderer/features/player/update-remote-song';
import {
    useCurrentPlayer,
    useCurrentStatus,
    useDefaultQueue,
    usePlayerControls,
    usePlayerStore,
    useRepeatStatus,
    useSetCurrentTime,
    useShuffleStatus,
} from '/@/renderer/store';
import { usePlaybackType } from '/@/renderer/store/settings.store';
import { setAutoNext, setQueue, setQueueNext } from '/@/renderer/utils/set-transcoded-queue-data';
import { toast } from '/@/shared/components/toast/toast';
import { PlaybackType, PlayerRepeat, PlayerShuffle, PlayerStatus } from '/@/shared/types/types';
import { api } from '/@/renderer/api';
import { getServerById } from '/@/renderer/store';
import { nanoid } from 'nanoid';
import { useModshinSettings } from '/@/renderer/store/settings.store';
import { Play } from '/@/shared/types/types';
import { useRef } from 'react';

const mpvPlayer = isElectron() ? window.api.mpvPlayer : null;
const mpvPlayerListener = isElectron() ? window.api.mpvPlayerListener : null;
const ipc = isElectron() ? window.api.ipc : null;
const utils = isElectron() ? window.api.utils : null;
const mpris = isElectron() && utils?.isLinux() ? window.api.mpris : null;
const remote = isElectron() ? window.api.remote : null;
const mediaSession = navigator.mediaSession;

export const useCenterControls = (args: { playersRef: any }) => {
    const { t } = useTranslation();
    const { playersRef } = args;

    const currentPlayer = useCurrentPlayer();
    const { autoNext, next, pause, play, previous, setCurrentIndex, setRepeat, setShuffle } =
        usePlayerControls();
    const setCurrentTime = useSetCurrentTime();
    const queue = useDefaultQueue();
    const playerStatus = useCurrentStatus();
    const repeatStatus = useRepeatStatus();
    const shuffleStatus = useShuffleStatus();
    const playbackType = usePlaybackType();
    const modshin = useModshinSettings();
    const player1Ref = playersRef?.current?.player1;
    const player2Ref = playersRef?.current?.player2;
    const currentPlayerRef = currentPlayer === 1 ? player1Ref : player2Ref;
    const nextPlayerRef = currentPlayer === 1 ? player2Ref : player1Ref;

    const { handleScrobbleFromSeek, handleScrobbleFromSongRestart } = useScrobble();

    useEffect(() => {
        if (mediaSession) {
            mediaSession.playbackState =
                playerStatus === PlayerStatus.PLAYING ? 'playing' : 'paused';
        }

        remote?.updatePlayback(playerStatus);
    }, [playerStatus]);

    useEffect(() => {
        remote?.updateRepeat(repeatStatus);
    }, [repeatStatus]);

    useEffect(() => {
        remote?.updateShuffle(shuffleStatus !== PlayerShuffle.NONE);
    }, [shuffleStatus]);

    const resetPlayers = useCallback(() => {
        try {
            const p1 = player1Ref?.getInternalPlayer?.();
            if (p1) {
                p1.currentTime = 0;
                p1.pause();
            }
        } catch (_) {}

        try {
            const p2 = player2Ref?.getInternalPlayer?.();
            if (p2) {
                p2.currentTime = 0;
                p2.pause();
            }
        } catch (_) {}
    }, [player1Ref, player2Ref]);

    const resetNextPlayer = useCallback(() => {
        try {
            const currentP = currentPlayerRef?.getInternalPlayer?.();
            if (currentP) currentP.volume = 0.1;
        } catch (_) {}

        try {
            const nextP = nextPlayerRef?.getInternalPlayer?.();
            if (nextP) {
                nextP.currentTime = 0;
                nextP.pause();
            }
        } catch (_) {}
    }, [currentPlayerRef, nextPlayerRef]);

    const stopPlayback = useCallback(() => {
        try { player1Ref?.getInternalPlayer?.()?.pause?.(); } catch (_) {}
        try { player2Ref?.getInternalPlayer?.()?.pause?.(); } catch (_) {}
        resetPlayers();
    }, [player1Ref, player2Ref, resetPlayers]);

    const isMpvPlayer = isElectron() && playbackType === PlaybackType.LOCAL;

    const handlePlay = useCallback(() => {
        if (isMpvPlayer) {
            mpvPlayer?.volume(usePlayerStore.getState().volume);
            mpvPlayer!.play();
        } else {
            currentPlayerRef?.getInternalPlayer?.()
                ?.play()
                .catch(() => {});
        }

        play();
    }, [currentPlayerRef, isMpvPlayer, play]);

    const handlePause = useCallback(() => {
        if (isMpvPlayer) {
            mpvPlayer!.pause();
        }

        pause();
    }, [isMpvPlayer, pause]);

    const handleStop = useCallback(() => {
        if (isMpvPlayer) {
            mpvPlayer!.stop();
        } else {
            stopPlayback();
        }

        setCurrentTime(0);
        pause();
    }, [isMpvPlayer, pause, setCurrentTime, stopPlayback]);

    const handleToggleShuffle = useCallback(() => {
        if (shuffleStatus === PlayerShuffle.NONE) {
            const playerData = setShuffle(PlayerShuffle.TRACK);
            remote?.updateShuffle(true);
            return setQueueNext(playerData);
        }

        const playerData = setShuffle(PlayerShuffle.NONE);
        remote?.updateShuffle(false);
        return setQueueNext(playerData);
    }, [setShuffle, shuffleStatus]);

    const handleToggleRepeat = useCallback(() => {
        if (repeatStatus === PlayerRepeat.NONE) {
            const playerData = setRepeat(PlayerRepeat.ALL);
            remote?.updateRepeat(PlayerRepeat.ALL);
            return setQueueNext(playerData);
        }

        if (repeatStatus === PlayerRepeat.ALL) {
            const playerData = setRepeat(PlayerRepeat.ONE);
            remote?.updateRepeat(PlayerRepeat.ONE);
            return setQueueNext(playerData);
        }

        const playerData = setRepeat(PlayerRepeat.NONE);
        remote?.updateRepeat(PlayerRepeat.NONE);
        return setQueueNext(playerData);
    }, [repeatStatus, setRepeat]);

    const checkIsLastTrack = useCallback(() => {
        return usePlayerStore.getState().actions.checkIsLastTrack();
    }, []);

    const checkIsFirstTrack = useCallback(() => {
        return usePlayerStore.getState().actions.checkIsFirstTrack();
    }, []);

    const autoPlayInFlightRef = useRef(false);
    const lastAutoPlayAttemptRef = useRef(0);
    const autoPlayEmptyHitRef = useRef(0);

    const fillAutoPlayRecommendations = useCallback(() => {
        try {
            if (!modshin?.autoPlay) return;
            const state = usePlayerStore.getState();
            const current = state.current.song;
            if (!current) return;
            const now = Date.now();
            const intervalSec = Math.max(0, modshin.autoPlayIntervalSeconds ?? 0);
            if (intervalSec > 0 && now - lastAutoPlayAttemptRef.current < intervalSec * 1000) {
                return;
            }
            const queueList = state.queue.default;
            const currentIndex = state.current.index;
            const target = Math.max(0, modshin.autoPlayTargetCount ?? 5);
            if (target === 0) return;
            const trailing = queueList.slice(currentIndex + 1).filter((s) => s.autoAdded);
            if (trailing.length >= target) return;
            if (autoPlayInFlightRef.current) return;
            autoPlayInFlightRef.current = true;
            lastAutoPlayAttemptRef.current = now;
            const needed = target - trailing.length;
            const overfetchMultiplier = Math.max(1, modshin.autoPlayOverfetch ?? 3);
            const serverId = current.serverId;
            const server = getServerById(serverId || '');
            if (!server) { autoPlayInFlightRef.current = false; return; }
            console.log('[AutoPlay] Fill attempt. Needed', needed, 'target', target, 'intervalSec', intervalSec);
            // TODO (AutoPlay Broadening Roadmap): Replace the ad-hoc broaden pass below with
            // a staged expansion pipeline:
            //   Stage 1: similar by songId + albumArtistIds (current implementation)
            //   Stage 2: similar by songId only (drop albumArtistIds) [current broaden]
            //   Stage 3: genre-based (top 1-2 genres of current song) if available
            //   Stage 4: hybrid: genre + random seed (increase count)
            //   Stage 5: pure random within library filtered by duration constraints
            //   Stage 6+: backoff / stop this invocation (interval/manual triggers re-run)
            // Each stage logs: stage name, criteria, raw count, unique added, cumulative added.
            // Safety: cap total network requests per invocation (e.g., 5-6) to avoid infinite loops.
            // Future: incorporate listening history for diversity.
            // Multi-stage broadening pipeline
            const maxStages = 6; // safety cap per invocation
            const baseOverfetch = needed * overfetchMultiplier;
            // existingIdsBase removed (previously unused after refactor)
            let cumulativeAdded: any[] = [];
            
            // Get sample of recent songs for recommendations
            const sampleSize = Math.max(1, modshin.autoPlayRecommendationSampleSize ?? 5);
            const recentSongs = queueList.slice(Math.max(0, currentIndex - sampleSize + 1), currentIndex + 1);
            const seedSongs = recentSongs.length > 0 ? recentSongs : [current];
            const pushSongs = (songs: any[]) => {
                if (!songs.length) return;
                usePlayerStore.getState().actions.addToQueue({
                    initialIndex: undefined,
                    playType: Play.LAST,
                    songs,
                });
            };

            const currentGenres: string[] = (current as any)?.genres?.map((g: any) => g.id || g.name)?.filter(Boolean) || [];

            type StageDef = {
                name: string;
                displayName?: string;
                weight?: number;
                maxCount?: number;
                exec: () => Promise<any[]>;
            };

            const makeSimilarCall = (opts: { songId: string; albumArtistIds?: string[]; count: number }) => {
                return api.controller.getSimilarSongs({
                    apiClientProps: { server },
                    query: { songId: opts.songId, albumArtistIds: opts.albumArtistIds || [], count: opts.count },
                });
            };

            // Create configurable pipeline stages
            const pipelineStages = modshin?.autoPlayPipelineStages || [];
            const enabledStages = pipelineStages
                .filter(stage => stage.enabled)
                .sort((a, b) => a.order - b.order)
                .slice(0, maxStages);

            const getSeedSongs = (strategy: string, count: number) => {
                switch (strategy) {
                    case 'current':
                        return [current];
                    case 'recent':
                        return seedSongs.slice(-Math.max(1, count));
                    case 'random':
                        const shuffled = [...seedSongs].sort(() => Math.random() - 0.5);
                        return shuffled.slice(0, Math.max(1, count));
                    case 'oldest':
                        return seedSongs.slice(0, Math.max(1, count));
                    default:
                        return [current];
                }
            };

            const createStageExecutor = (stageConfig: any) => {
                const params = stageConfig.parameters || {};
                const fetchCount = params.fetchCount || Math.floor(baseOverfetch * (params.fetchMultiplier || 1.0));
                const stageSeedSongs = getSeedSongs(params.seedStrategy || 'recent', params.seedCount || 1);

                switch (stageConfig.type) {
                    case 'similar-full':
                        return async () => {
                            const seedSong = stageSeedSongs[0] || current;
                            return makeSimilarCall({
                                songId: seedSong.id,
                                albumArtistIds: params.includeArtistConstraints ? (seedSong.albumArtists?.map((a: any) => a.id) || []) : [],
                                count: fetchCount
                            });
                        };

                    case 'similar-no-artist':
                        return async () => {
                            const seedSong = stageSeedSongs[0] || current;
                            return makeSimilarCall({
                                songId: seedSong.id,
                                albumArtistIds: [],
                                count: fetchCount
                            });
                        };

                    case 'similar-widen':
                        return async () => {
                            const seedSong = stageSeedSongs[0] || current;
                            return makeSimilarCall({
                                songId: seedSong.id,
                                albumArtistIds: [],
                                count: Math.max(100, fetchCount)
                            });
                        };

                    case 'genre-based':
                        return async () => {
                            if (!currentGenres.length) return [];
                            try {
                                const results: any[] = [];
                                for (const seedSong of stageSeedSongs) {
                                    const similar = await makeSimilarCall({
                                        songId: seedSong.id,
                                        albumArtistIds: [],
                                        count: Math.floor(fetchCount / stageSeedSongs.length)
                                    });
                                    results.push(...similar);
                                }
                                return results;
                            } catch { return []; }
                        };

                    case 'artist-radio':
                        return async () => {
                            try {
                                const artistIds = stageSeedSongs.flatMap((s: any) => s.albumArtists?.map((a: any) => a.id) || []);
                                if (!artistIds.length) return [];
                                
                                // Use similar songs as proxy for artist radio
                                const results: any[] = [];
                                for (const seedSong of stageSeedSongs) {
                                    const similar = await makeSimilarCall({
                                        songId: seedSong.id,
                                        albumArtistIds: seedSong.albumArtists?.map((a: any) => a.id) || [],
                                        count: Math.floor(fetchCount / stageSeedSongs.length)
                                    });
                                    results.push(...similar);
                                }
                                return results;
                            } catch { return []; }
                        };

                    case 'album-radio':
                        return async () => {
                            try {
                                // Similar implementation but could be extended for album-specific logic
                                const seedSong = stageSeedSongs[0] || current;
                                return makeSimilarCall({
                                    songId: seedSong.id,
                                    albumArtistIds: seedSong.albumArtists?.map((a: any) => a.id) || [],
                                    count: fetchCount
                                });
                            } catch { return []; }
                        };

                    case 'random-genre':
                    case 'random-library':
                    default:
                        return async () => {
                            try {
                                const randomRes: any = await api.controller.getRandomSongList({
                                    apiClientProps: { server },
                                    query: { count: fetchCount },
                                } as any);
                                return randomRes?.items || randomRes?.songs || randomRes || [];
                            } catch { return []; }
                        };
                }
            };

            const stages: StageDef[] = enabledStages.map(stageConfig => ({
                name: stageConfig.id,
                displayName: stageConfig.name,
                weight: stageConfig.weight,
                maxCount: stageConfig.parameters?.maxCount || Math.floor(needed * stageConfig.weight * 2),
                exec: createStageExecutor(stageConfig)
            }));

            const runStages = async () => {
                for (let i = 0; i < stages.length && i < maxStages; i++) {
                    if (cumulativeAdded.length >= needed) break;
                    const stage = stages[i];
                    const stageWeight = stage.weight || 1.0;
                    const stageMaxCount = stage.maxCount || Math.floor(needed * stageWeight * 2);
                    
                    console.log(`[AutoPlay] Stage ${i+1}/${stages.length}: ${stage.displayName || stage.name} (weight: ${stageWeight}, max: ${stageMaxCount})`);
                    
                    try {
                        const resStage: any = await stage.exec();
                        const rawList: any[] = (resStage?.items || resStage?.songs || resStage || []);
                        console.log(`[AutoPlay] Stage ${stage.displayName || stage.name} raw count`, rawList.length, 'sample', rawList.slice(0, 5).map(r => ({ id: r?.id, name: r?.name || r?.title })));
                        
                        // Apply quality filters
                        const existingIds = new Set(queueList.map(q => q.id));
                        cumulativeAdded.forEach(s => existingIds.add(s.id));
                        
                        const filtered = rawList.filter(s => {
                            if (!s || existingIds.has(s.id)) return false;
                            
                            // Duration filters
                            const minDuration = modshin?.autoPlayMinDuration ?? 0;
                            const maxDuration = modshin?.autoPlayMaxDuration ?? 0;
                            if (minDuration > 0 && (s.duration || 0) < minDuration * 1000) return false;
                            if (maxDuration > 0 && (s.duration || 0) > maxDuration * 1000) return false;
                            
                            // Rating filter
                            const minRating = modshin?.autoPlayMinRating ?? 0;
                            if (minRating > 0 && (s.userRating || s.rating || 0) < minRating) return false;
                            
                            // Play count filter
                            const minPlayCount = modshin?.autoPlayMinPlayCount ?? 0;
                            if (minPlayCount > 0 && (s.playCount || 0) < minPlayCount) return false;
                            
                            // Explicit content filter
                            if (!modshin?.autoPlayAllowExplicit && s.comment?.toLowerCase().includes('explicit')) return false;
                            
                            // Complete tracks filter (avoid previews/samples)
                            if (modshin?.autoPlayRequireCompleteTracks) {
                                const title = (s.name || s.title || '').toLowerCase();
                                if (title.includes('preview') || title.includes('sample') || title.includes('demo')) return false;
                                // Also check duration - very short tracks might be previews
                                if ((s.duration || 0) < 30000) return false; // less than 30 seconds
                            }
                            
                            // Recently played avoidance
                            if (modshin?.autoPlayAvoidRecentlyPlayed) {
                                const recentHours = modshin?.autoPlayRecentlyPlayedHours ?? 24;
                                const cutoffTime = new Date(Date.now() - recentHours * 60 * 60 * 1000);
                                if (s.playDate && new Date(s.playDate) > cutoffTime) return false;
                            }
                            
                            return true;
                        });
                        const remaining = needed - cumulativeAdded.length;
                        const maxForThisStage = Math.min(stageMaxCount, remaining);
                        
                        // Apply artist balancing if enabled
                        let finalFiltered = filtered;
                        if (modshin?.autoPlayBalanceArtists) {
                            const maxSameArtist = modshin?.autoPlayMaxSameArtist ?? 3;
                            
                            // Group by artist and limit consecutive tracks
                            const artistCounts = new Map<string, number>();
                            finalFiltered = filtered.filter(s => {
                                const songArtistIds = (s as any).artists?.map((a: any) => a.id) || [(s as any).artistId];
                                if (!songArtistIds.length) return true;
                                
                                // Check if any of the song's artists exceed the limit
                                for (const artistId of songArtistIds) {
                                    if (!artistId) continue;
                                    const currentCount = artistCounts.get(artistId) || 0;
                                    if (currentCount >= maxSameArtist) return false;
                                }
                                
                                // If accepted, increment counts for all artists
                                for (const artistId of songArtistIds) {
                                    if (artistId) {
                                        artistCounts.set(artistId, (artistCounts.get(artistId) || 0) + 1);
                                    }
                                }
                                return true;
                            });
                        }
                        
                        // Apply album diversity if enabled
                        if (modshin?.autoPlayAvoidDuplicateAlbums) {
                            const recentAlbums = new Set(queueList.slice(Math.max(0, currentIndex - 10))
                                .concat(cumulativeAdded)
                                .map(s => (s as any).albumId || (s as any).album)
                                .filter(Boolean));
                            
                            finalFiltered = finalFiltered.filter(s => {
                                const albumId = (s as any).albumId || (s as any).album;
                                return !albumId || !recentAlbums.has(albumId);
                            });
                        }
                        
                        const slice = finalFiltered.slice(0, maxForThisStage).map(s => ({ ...s, uniqueId: nanoid(), autoAdded: true }));
                        if (slice.length) {
                            cumulativeAdded = cumulativeAdded.concat(slice);
                            pushSongs(slice);
                            console.log(`[AutoPlay] Stage ${stage.displayName || stage.name} added`, slice.length, 'cumulative', cumulativeAdded.length);
                            if (modshin?.autoPlayShowAddToast !== false) {
                                toast.success({
                                    id: `autoplay-added-${stage.name}`,
                                    title: 'AutoPlay Added',
                                    message: slice.map((s: any) => s.name || s.title || s.id).join(', '),
                                });
                            }
                        } else {
                            console.log(`[AutoPlay] Stage ${stage.displayName || stage.name} added 0 (filtered duplicates or empty)`);
                        }
                    } catch (errStage) {
                        console.log(`[AutoPlay] Stage ${stage.displayName || stage.name} error`, errStage);
                        if (modshin?.autoPlayShowErrorToast !== false) {
                            toast.error({
                                id: `autoplay-error-${stage.name}`,
                                title: 'AutoPlay Error',
                                message: `Stage ${stage.displayName || stage.name} failed`,
                            });
                        }
                    }
                }
                if (cumulativeAdded.length === 0) {
                    autoPlayEmptyHitRef.current += 1;
                } else {
                    autoPlayEmptyHitRef.current = 0;
                }
                autoPlayInFlightRef.current = false;
            };

            runStages().catch(err => {
                console.log('[AutoPlay] Pipeline error', err);
                autoPlayInFlightRef.current = false;
            });
        } catch (e) {
            autoPlayInFlightRef.current = false;
        }
    }, [modshin?.autoPlay, modshin?.autoPlayIntervalSeconds, modshin?.autoPlayOverfetch, modshin?.autoPlayTargetCount, modshin?.autoPlayShowAddToast, modshin?.autoPlayShowErrorToast]);

    const handleAutoNext = useCallback(() => {
        // After base autoNext logic, we will optionally append recommendations.
        const isLastTrack = checkIsLastTrack();

        const handleRepeatAll = {
            local: () => {
                const playerData = autoNext();
                updateSong(playerData.current.song);
                setAutoNext(playerData);
                play();
            },
            web: () => {
                const playerData = autoNext();
                updateSong(playerData.current.song);
            },
        };

        const handleRepeatNone = {
            local: () => {
                if (isLastTrack) {
                    const playerData = setCurrentIndex(0);
                    updateSong(playerData.current.song);
                    setQueue(playerData, true);
                    pause();
                } else {
                    const playerData = autoNext();
                    updateSong(playerData.current.song);
                    setAutoNext(playerData);
                    play();
                }
            },
            web: () => {
                if (isLastTrack) {
                    resetPlayers();
                    pause();
                } else {
                    const playerData = autoNext();
                    updateSong(playerData.current.song);
                    resetPlayers();
                }
            },
        };

        const handleRepeatOne = {
            local: () => {
                const playerData = autoNext();
                updateSong(playerData.current.song);
                setAutoNext(playerData);
                play();
            },
            web: () => {
                if (isLastTrack) {
                    resetPlayers();
                } else {
                    autoNext();
                    resetPlayers();
                }
            },
        };

        switch (repeatStatus) {
            case PlayerRepeat.ALL:
                handleRepeatAll[playbackType]();
                break;
            case PlayerRepeat.NONE:
                handleRepeatNone[playbackType]();
                break;
            case PlayerRepeat.ONE:
                handleRepeatOne[playbackType]();
                break;

            default:
                break;
        }

        fillAutoPlayRecommendations();
    }, [
        autoNext,
        checkIsLastTrack,
        fillAutoPlayRecommendations,
        pause,
        play,
        playbackType,
        repeatStatus,
        resetPlayers,
        setCurrentIndex,
    ]);


    // Periodic interval effect
    useEffect(() => {
        const intervalSec = Math.max(0, modshin?.autoPlayIntervalSeconds ?? 0);
        if (!modshin?.autoPlay || intervalSec <= 0) return;
        const id = setInterval(() => {
            fillAutoPlayRecommendations();
        }, intervalSec * 1000);
        return () => clearInterval(id);
    }, [fillAutoPlayRecommendations, modshin?.autoPlay, modshin?.autoPlayIntervalSeconds]);

    const handleNextTrack = useCallback(() => {
        const isLastTrack = checkIsLastTrack();
        setCurrentTime(0);

        const handleRepeatAll = {
            local: () => {
                const playerData = next();
                updateSong(playerData.current.song);
                setQueue(playerData);
            },
            web: () => {
                const playerData = next();
                updateSong(playerData.current.song);
            },
        };

        const handleRepeatNone = {
            local: () => {
                if (isLastTrack) {
                    const playerData = setCurrentIndex(0);
                    updateSong(playerData.current.song);
                    setQueue(playerData, true);
                    pause();
                } else {
                    const playerData = next();
                    updateSong(playerData.current.song);
                    setQueue(playerData);
                }
            },
            web: () => {
                if (isLastTrack) {
                    const playerData = setCurrentIndex(0);
                    updateSong(playerData.current.song);
                    resetPlayers();
                    pause();
                } else {
                    const playerData = next();
                    updateSong(playerData.current.song);
                    resetPlayers();
                }
            },
        };

        const handleRepeatOne = {
            local: () => {
                if (!isLastTrack) {
                    const playerData = next();
                    updateSong(playerData.current.song);
                    setQueue(playerData);
                }
            },
            web: () => {
                if (!isLastTrack) {
                    const playerData = next();
                    updateSong(playerData.current.song);
                }
            },
        };

        switch (repeatStatus) {
            case PlayerRepeat.ALL:
                handleRepeatAll[playbackType]();
                break;
            case PlayerRepeat.NONE:
                handleRepeatNone[playbackType]();
                break;
            case PlayerRepeat.ONE:
                handleRepeatOne[playbackType]();
                break;

            default:
                break;
        }

        setCurrentTime(0);
        fillAutoPlayRecommendations();
    }, [
        checkIsLastTrack,
        next,
        pause,
        playbackType,
        repeatStatus,
        resetPlayers,
        setCurrentIndex,
        setCurrentTime,
        fillAutoPlayRecommendations,
    ]);

    const handlePrevTrack = useCallback(() => {
        const currentTime = isMpvPlayer
            ? usePlayerStore.getState().current.time
            : currentPlayerRef?.getCurrentTime?.() ?? 0;

        // Reset the current track more than 10 seconds have elapsed
        if (currentTime >= 10) {
            setCurrentTime(0, true);
            handleScrobbleFromSongRestart(currentTime);
            mpris?.updateSeek(0);
            if (isMpvPlayer) {
                return mpvPlayer!.seekTo(0);
            }
            return currentPlayerRef?.seekTo?.(0);
        }

        const isFirstTrack = checkIsFirstTrack();

        const handleRepeatAll = {
            local: () => {
                if (!isFirstTrack) {
                    const playerData = previous();
                    updateSong(playerData.current.song);
                    setQueue(playerData);
                } else {
                    const playerData = setCurrentIndex(queue.length - 1);
                    updateSong(playerData.current.song);
                    setQueue(playerData);
                }
            },
            web: () => {
                if (isFirstTrack) {
                    const playerData = setCurrentIndex(queue.length - 1);
                    updateSong(playerData.current.song);
                    resetPlayers();
                } else {
                    const playerData = previous();
                    updateSong(playerData.current.song);
                    resetPlayers();
                }
            },
        };

        const handleRepeatNone = {
            local: () => {
                if (isFirstTrack) {
                    const playerData = setCurrentIndex(0);
                    updateSong(playerData.current.song);
                    setQueue(playerData, true);
                    pause();
                } else {
                    const playerData = previous();
                    updateSong(playerData.current.song);
                    setQueue(playerData);
                }
            },
            web: () => {
                if (isFirstTrack) {
                    resetPlayers();
                    pause();
                } else {
                    const playerData = previous();
                    updateSong(playerData.current.song);
                    resetPlayers();
                }
            },
        };

        const handleRepeatOne = {
            local: () => {
                const playerData = previous();
                updateSong(playerData.current.song);
                setQueue(playerData);
            },
            web: () => {
                const playerData = previous();
                updateSong(playerData.current.song);
                resetPlayers();
            },
        };

        switch (repeatStatus) {
            case PlayerRepeat.ALL:
                handleRepeatAll[playbackType]();
                break;
            case PlayerRepeat.NONE:
                handleRepeatNone[playbackType]();
                break;
            case PlayerRepeat.ONE:
                handleRepeatOne[playbackType]();
                break;

            default:
                break;
        }

        fillAutoPlayRecommendations();
        return setCurrentTime(0);
    }, [
        checkIsFirstTrack,
        currentPlayerRef,
        handleScrobbleFromSongRestart,
        isMpvPlayer,
        pause,
        playbackType,
        previous,
        queue.length,
        repeatStatus,
        resetPlayers,
        setCurrentIndex,
        setCurrentTime,
        fillAutoPlayRecommendations,
    ]);

    const handlePlayPause = useCallback(() => {
        if (queue.length > 0) {
            if (playerStatus === PlayerStatus.PAUSED) {
                return handlePlay();
            }

            return handlePause();
        }

        return null;
    }, [handlePause, handlePlay, playerStatus, queue]);

    const handleSkipBackward = (seconds: number) => {
        const currentTime = isMpvPlayer
            ? usePlayerStore.getState().current.time
            : currentPlayerRef?.getCurrentTime?.() ?? 0;

        const evaluatedTime = currentTime - seconds;
        const newTime = evaluatedTime < 0 ? 0 : evaluatedTime;
        setCurrentTime(newTime, true);
        mpris?.updateSeek(newTime);

        if (isMpvPlayer) {
            mpvPlayer!.seek(-seconds);
        } else {
            resetNextPlayer();
            currentPlayerRef?.seekTo?.(newTime, 'seconds');
        }
    };

    const handleSkipForward = (seconds: number) => {
        const currentTime = isMpvPlayer
            ? usePlayerStore.getState().current.time
            : currentPlayerRef?.getCurrentTime?.() ?? 0;

        if (isMpvPlayer) {
            const newTime = currentTime + seconds;
            mpvPlayer!.seek(seconds);
            mpris?.updateSeek(newTime);
            setCurrentTime(newTime, true);
        } else {
            const checkNewTime = currentTime + seconds;
            const songDuration = currentPlayerRef.player.player.duration;

            const newTime = checkNewTime >= songDuration ? songDuration - 1 : checkNewTime;
            mpris?.updateSeek(newTime);

            resetNextPlayer();
            setCurrentTime(newTime, true);
            currentPlayerRef?.seekTo?.(newTime, 'seconds');
        }
    };

    const debouncedSeek = debounce((e: number) => {
        if (isMpvPlayer) {
            mpvPlayer!.seekTo(e);
        } else {
            currentPlayerRef?.seekTo?.(e, 'seconds');
        }
    }, 100);

    const handleSeekSlider = useCallback(
        (e: any | number) => {
            setCurrentTime(e, true);
            handleScrobbleFromSeek(e);
            debouncedSeek(e);

            mpris?.updateSeek(e);
        },
        [debouncedSeek, handleScrobbleFromSeek, setCurrentTime],
    );

    const handleQuit = useCallback(() => {
        mpvPlayer!.quit();
    }, []);

    const handleError = useCallback(
        (message: string) => {
            toast.error({
                id: 'mpv-error',
                message,
                title: t('error.playbackError', { postProcess: 'sentenceCase' }),
            });
            pause();
            mpvPlayer!.pause();
        },
        [pause, t],
    );

    useEffect(() => {
        if (mpvPlayerListener) {
            mpvPlayerListener.rendererPlayPause(() => {
                handlePlayPause();
            });

            mpvPlayerListener.rendererNext(() => {
                handleNextTrack();
            });

            mpvPlayerListener.rendererPrevious(() => {
                handlePrevTrack();
            });

            mpvPlayerListener.rendererPlay(() => {
                handlePlay();
            });

            mpvPlayerListener.rendererPause(() => {
                handlePause();
            });

            mpvPlayerListener.rendererStop(() => {
                handleStop();
            });

            mpvPlayerListener.rendererCurrentTime((_event: any, time: number) => {
                setCurrentTime(time);
            });

            mpvPlayerListener.rendererAutoNext(() => {
                handleAutoNext();
            });

            mpvPlayerListener.rendererToggleShuffle(() => {
                handleToggleShuffle();
            });

            mpvPlayerListener.rendererToggleRepeat(() => {
                handleToggleRepeat();
            });

            mpvPlayerListener.rendererError((_event: any, message: string) => {
                handleError(message);
            });
        }

        return () => {
            ipc?.removeAllListeners('renderer-player-play-pause');
            ipc?.removeAllListeners('renderer-player-next');
            ipc?.removeAllListeners('renderer-player-previous');
            ipc?.removeAllListeners('renderer-player-play');
            ipc?.removeAllListeners('renderer-player-pause');
            ipc?.removeAllListeners('renderer-player-stop');
            ipc?.removeAllListeners('renderer-player-current-time');
            ipc?.removeAllListeners('renderer-player-auto-next');
            ipc?.removeAllListeners('renderer-player-toggle-shuffle');
            ipc?.removeAllListeners('renderer-player-toggle-repeat');
            ipc?.removeAllListeners('renderer-player-error');
        };
    }, [
        autoNext,
        handleAutoNext,
        handleError,
        handleNextTrack,
        handlePause,
        handlePlay,
        handlePlayPause,
        handlePrevTrack,
        handleQuit,
        handleStop,
        handleToggleRepeat,
        handleToggleShuffle,
        isMpvPlayer,
        next,
        pause,
        play,
        previous,
        setCurrentTime,
    ]);

    useEffect(() => {
        if (!isElectron() && mediaSession) {
            mediaSession.setActionHandler('nexttrack', () => {
                handleNextTrack();
            });

            mediaSession.setActionHandler('pause', () => {
                handlePause();
            });

            mediaSession.setActionHandler('play', () => {
                handlePlay();
            });

            mediaSession.setActionHandler('previoustrack', () => {
                handlePrevTrack();
            });

            mediaSession.setActionHandler('seekto', (evt) => {
                const time = evt.seekTime;

                if (time !== undefined) {
                    handleSeekSlider(time);
                }
            });

            mediaSession.setActionHandler('stop', () => {
                handleStop();
            });

            return () => {
                mediaSession.setActionHandler('nexttrack', null);
                mediaSession.setActionHandler('pause', null);
                mediaSession.setActionHandler('play', null);
                mediaSession.setActionHandler('previoustrack', null);
                mediaSession.setActionHandler('seekto', null);
                mediaSession.setActionHandler('stop', null);
            };
        }

        return () => {};
    }, [
        handleNextTrack,
        handlePause,
        handlePlay,
        handlePrevTrack,
        handleSeekSlider,
        handleStop,
        setCurrentTime,
    ]);

    useEffect(() => {
        if (remote) {
            const unsubCurrentTime = usePlayerStore.subscribe(
                (state) => state.current.time,
                (time) => {
                    remote.updatePosition(time);
                },
            );

            return () => {
                unsubCurrentTime();
            };
        }

        return () => {};
    }, []);

    useEffect(() => {
        if (utils?.isLinux()) {
            mpris!.requestToggleRepeat((_e: any, data: { repeat: string }) => {
                if (data.repeat === 'Playlist') {
                    usePlayerStore.getState().actions.setRepeat(PlayerRepeat.ALL);
                } else if (data.repeat === 'Track') {
                    usePlayerStore.getState().actions.setRepeat(PlayerRepeat.ONE);
                } else {
                    usePlayerStore.getState().actions.setRepeat(PlayerRepeat.NONE);
                }
            });

            mpris!.requestToggleShuffle((_e: any, data: { shuffle: boolean }) => {
                usePlayerStore
                    .getState()
                    .actions.setShuffle(data.shuffle ? PlayerShuffle.TRACK : PlayerShuffle.NONE);
            });

            return () => {
                ipc?.removeAllListeners('mpris-request-toggle-repeat');
                ipc?.removeAllListeners('mpris-request-toggle-shuffle');
            };
        }

        return () => {};
    }, [handleSeekSlider, isMpvPlayer]);

    useEffect(() => {
        if (remote) {
            remote.requestPosition((_e: any, data: { position: number }) => {
                const newTime = data.position;
                handleSeekSlider(newTime);
            });

            remote.requestSeek((_e: any, data: { offset: number }) => {
                const currentTime = usePlayerStore.getState().current.time;
                const currentSongDuration = usePlayerStore.getState().current.song?.duration || 0;
                const resultingTime = currentTime + data.offset;

                let newTime = resultingTime;
                if (resultingTime > currentSongDuration) {
                    newTime = currentSongDuration - 1;
                }

                if (resultingTime < 0) {
                    newTime = 0;
                }

                handleSeekSlider(newTime);
            });

            remote.requestVolume((_e: any, data: { volume: number }) => {
                usePlayerStore.getState().actions.setVolume(data.volume);

                if (isMpvPlayer) {
                    mpvPlayer!.volume(data.volume);
                }
            });

            return () => {
                ipc?.removeAllListeners('request-position');
                ipc?.removeAllListeners('request-seek');
                ipc?.removeAllListeners('request-volume');
            };
        }

        return () => {};
    });

    return {
        handleNextTrack,
        handlePause,
        handlePlay,
        handlePlayPause,
        handlePrevTrack,
        handleSeekSlider,
        handleSkipBackward,
        handleSkipForward,
        handleStop,
        handleToggleRepeat,
        handleToggleShuffle,
    };
};
