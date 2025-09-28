import { useCallback, useMemo } from 'react';
import { usePlayerStore, useModshinSettings } from '/@/renderer/store';

export interface AutoPlayStatus {
    isEnabled: boolean;
    currentTrailing: number;
    targetCount: number;
    isInFlight: boolean;
    lastUpdate: number;
    emptyHits: number;
    nextFillIn: number;
    intervalSeconds: number;
    status: 'idle' | 'filling' | 'disabled' | 'complete';
    statusText: string;
}

export const useAutoPlayStatus = () => {
    const modshin = useModshinSettings();
    const playerState = usePlayerStore((state) => ({
        queue: state.queue,
        current: state.current,
    }));

    const getAutoPlayStatus = useCallback((): AutoPlayStatus => {
        const isEnabled = Boolean(modshin?.autoPlay);
        const targetCount = Math.max(0, modshin?.autoPlayTargetCount ?? 5);
        const intervalSeconds = Math.max(0, modshin?.autoPlayIntervalSeconds ?? 60);
        
        if (!isEnabled) {
            return {
                isEnabled: false,
                currentTrailing: 0,
                targetCount,
                isInFlight: false,
                lastUpdate: 0,
                emptyHits: 0,
                nextFillIn: 0,
                intervalSeconds,
                status: 'disabled',
                statusText: 'AutoPlay is disabled'
            };
        }

        const queueList = playerState.queue.default;
        const currentIndex = playerState.current.index;
        const trailing = queueList.slice(currentIndex + 1).filter((s) => s.autoAdded);
        const currentTrailing = trailing.length;
        
        const now = Date.now();
        // These would need to be tracked in a global store or context for accurate status
        // For now, we'll estimate based on available data
        const isInFlight = false; // We'd need to track this globally
        const lastUpdate = 0; // We'd need to track this globally
        const emptyHits = 0; // We'd need to track this globally
        
        const nextFillIn = intervalSeconds > 0 
            ? Math.max(0, intervalSeconds - Math.floor((now - lastUpdate) / 1000))
            : 0;

        let status: AutoPlayStatus['status'] = 'idle';
        let statusText = '';

        if (targetCount === 0) {
            status = 'disabled';
            statusText = 'Target count is 0';
        } else if (currentTrailing >= targetCount) {
            status = 'complete';
            statusText = `Queue full (${currentTrailing}/${targetCount})`;
        } else if (isInFlight) {
            status = 'filling';
            statusText = `Filling queue... (${currentTrailing}/${targetCount})`;
        } else {
            status = 'idle';
            statusText = `Queue: ${currentTrailing}/${targetCount}`;
            if (intervalSeconds > 0 && nextFillIn > 0) {
                statusText += ` • Next fill in ${nextFillIn}s`;
            }
        }

        return {
            isEnabled,
            currentTrailing,
            targetCount,
            isInFlight,
            lastUpdate,
            emptyHits,
            nextFillIn,
            intervalSeconds,
            status,
            statusText
        };
    }, [modshin, playerState]);

    const autoPlayStatus = useMemo(() => getAutoPlayStatus(), [getAutoPlayStatus]);

    const getTooltipText = useCallback(() => {
        const status = autoPlayStatus;
        
        if (!status.isEnabled) {
            return 'AutoPlay (disabled)';
        }

        let tooltip = `AutoPlay (${status.isEnabled ? 'on' : 'off'})`;
        tooltip += `\n${status.statusText}`;
        
        if (status.isEnabled && status.targetCount > 0) {
            tooltip += `\nOverfetch: ${modshin?.autoPlayOverfetch ?? 3}x`;
            if (status.intervalSeconds > 0) {
                tooltip += `\nInterval: ${status.intervalSeconds}s`;
            }
        }

        return tooltip;
    }, [autoPlayStatus, modshin]);

    return {
        autoPlayStatus,
        getTooltipText
    };
};