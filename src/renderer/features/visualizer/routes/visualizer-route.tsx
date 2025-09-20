import { useCallback, useEffect, useState, useRef } from 'react';
import AudioMotionAnalyzer from 'audiomotion-analyzer';
import { useSettingsStore } from '/@/renderer/store';
import pageStyles from '../../shared/components/animated-page.module.css';
import visStyles from '../visualizer.module.css';
import { useWebAudio } from '/@/renderer/features/player/hooks/use-webaudio';
import {
    visualizerType,
    visualizerColorMode,
    visualizerFreqScale,
    visualizerMode,
} from '/@/shared/types/types';
import { useModshinSettings } from '/@/renderer/store/settings.store';

function getStyles(type: visualizerType) {
    switch (type) {
        case visualizerType.BAR_GRAPH_ORANGERED:
        case visualizerType.BAR_GRAPH_PRISM:
        case visualizerType.BAR_GRAPH_RAINBOW:
        case visualizerType.BAR_GRAPH_STEELBLUE:
        case visualizerType.BAR_GRAPH:
            return pageStyles.stylizedContainer;
        default:
            return undefined as any;
    }
}

function audioMotionTypes(type: visualizerType) {
    switch (type) {
        case visualizerType.BAR_GRAPH: return 'classic';
        case visualizerType.BAR_GRAPH_ORANGERED: return 'orangered';
        case visualizerType.BAR_GRAPH_RAINBOW: return 'rainbow';
        case visualizerType.BAR_GRAPH_STEELBLUE: return 'steelblue';

        default: case visualizerType.BAR_GRAPH_PRISM: return 'prism';
    }
}

function colorMode(type: visualizerColorMode) {
    switch (type) {
        case visualizerColorMode.BAR_INDEX: return 'bar-index';
        case visualizerColorMode.BAR_LEVEL: return 'bar-level';

        default: case visualizerColorMode.GRADIENT: return 'gradient';
    }
}

function freqScale(type: visualizerFreqScale) {
    switch (type) {
        case visualizerFreqScale.BARK: return 'bark';
        case visualizerFreqScale.LOG: return 'log';
        case visualizerFreqScale.MEL: return 'mel';

        default: case visualizerFreqScale.LINEAR: return 'linear';
    }
}

function visMode(type: visualizerMode) {
    switch (type) {
        case visualizerMode.ZERO:  return 0;
        case visualizerMode.ONE:   return 1;
        case visualizerMode.TWO:   return 2;
        case visualizerMode.FOUR:  return 4;
        case visualizerMode.FIVE:  return 5;
        case visualizerMode.SIX:   return 6;
        case visualizerMode.SEVEN: return 7;
        case visualizerMode.EIGHT: return 8;
        case visualizerMode.TEN:   return 10;

        default:  case visualizerMode.THREE: return 3;
    }
}

const visualizerRoute = () => {

    const { webAudio } = useWebAudio();
    const canvasRef = useRef<HTMLDivElement>(null);
    const accent = useSettingsStore((store) => store.general.accent);
    const [analyzer, setAnalyzer] = useState<AudioMotionAnalyzer | null>(null);
    const settings = useModshinSettings();

    // Normalize stored enum key or value to enum value (display label)
    const enumValue = <T extends Record<string, string>>(enu: T, raw: string): string => {
        // If raw already a value
        if (Object.values(enu).includes(raw)) return raw;
        // If raw corresponds to a key
        if ((enu as any)[raw]) return (enu as any)[raw];
        return raw; // fallback (unknown)
    };

    const normalized = {
        visualizer: enumValue(visualizerType, settings.visualizer as any),
        colorMode: enumValue(visualizerColorMode, settings.visualizerColorMode as any),
        freqScale: enumValue(visualizerFreqScale, settings.visualizerFreqScale as any),
        mode: enumValue(visualizerMode, settings.visualizerMode as any),
    };

    // Initialize / reconfigure analyzer when prerequisites or settings change
    useEffect(() => {
        // Preconditions
        if (!canvasRef.current || !webAudio?.context || !webAudio?.gain) return;

        // Only support bar graph styles for now (mirroring original switch)
        if (
            ![
                visualizerType.BAR_GRAPH,
                visualizerType.BAR_GRAPH_ORANGERED,
                visualizerType.BAR_GRAPH_PRISM,
                visualizerType.BAR_GRAPH_RAINBOW,
                visualizerType.BAR_GRAPH_STEELBLUE,
            ].includes(normalized.visualizer as any)
        ) {
            // If previously created, dispose (AudioMotion has .destroy())
            if (analyzer) {
                try { (analyzer as any).destroy?.(); } catch (_) {}
                setAnalyzer(null);
            }
            return;
        }

        // If analyzer exists, update its options rather than recreate
        if (analyzer) {
            analyzer.setOptions({
                gradient: audioMotionTypes(normalized.visualizer as any),
                colorMode: colorMode(normalized.colorMode as any),
                frequencyScale: freqScale(normalized.freqScale as any),
                mode: visMode(normalized.mode as any),
            });
            return;
        }

        const instance = new AudioMotionAnalyzer(canvasRef.current, {
            ansiBands: true,
            audioCtx: webAudio.context,
            connectSpeakers: false,
            gradient: audioMotionTypes(normalized.visualizer as any),
            colorMode: colorMode(normalized.colorMode as any),
            frequencyScale: freqScale(normalized.freqScale as any),
            mode: visMode(normalized.mode as any),
            showPeaks: false,
            smoothing: 0.8,
            barSpace: 0.1,
        });
        try {
            instance.connectInput(webAudio.gain);
        } catch (_) {
            // Ignore connect errors (e.g., context closed) – user can navigate back
        }
        setAnalyzer(instance);

        return () => {
            try { (instance as any).destroy?.(); } catch (_) {}
        };
    }, [webAudio?.context, webAudio?.gain, normalized.visualizer, normalized.colorMode, normalized.freqScale, normalized.mode, accent]);

    const resize = useCallback(() => {
        // AudioMotion auto-handles resize via ResizeObserver, but keep placeholder
    }, []);

    useEffect(() => {
        resize();

        window.addEventListener('resize', resize);

        return () => {
            window.removeEventListener('resize', resize);
        };
    }, [resize]);

    const diagnosticsEnabled = process.env.NODE_ENV === 'development';
    const ready = !!analyzer;

    return (
        <main ref={canvasRef} className={`${getStyles(settings.visualizer as any)} ${visStyles.root}`}>
            {!ready && (
                <div className={visStyles.placeholder}>
                    <span>Waiting for WebAudio context / playback…</span>
                    {diagnosticsEnabled && (
                        <code style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>
                            {JSON.stringify({
                                hasCanvas: !!canvasRef.current,
                                hasContext: !!webAudio?.context,
                                contextState: webAudio?.context?.state,
                                hasGain: !!webAudio?.gain,
                                storedVisualizer: settings.visualizer,
                                normalizedVisualizer: normalized.visualizer,
                            }, null, 2)}
                        </code>
                    )}
                </div>
            )}
        </main>
    );
};

export default visualizerRoute;
