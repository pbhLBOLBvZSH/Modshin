import clsx from 'clsx';
import { ComponentPropsWithoutRef, memo, useMemo } from 'react';

import styles from './lyric-line.module.css';

import { Box } from '/@/shared/components/box/box';
import { Stack } from '/@/shared/components/stack/stack';

interface LyricLineProps extends ComponentPropsWithoutRef<'div'> {
    alignment: 'center' | 'left' | 'right';
    fontSize: number;
    text: string;
    perChar?: boolean; // enable per-character wrapping (used when lyricAnimations is on)
}

export const LyricLine = memo(({
    alignment,
    className,
    fontSize,
    text,
    perChar = false,
    ...props
}: LyricLineProps) => {
    const MAX_PER_CHAR = 160;
    
    // Memoize line processing to avoid unnecessary re-computations
    const processedLines = useMemo(() => {
        const lines = text.split('_BREAK_');
        return lines.map((line, lineIndex) => {
            const enableChars = perChar && line.length <= MAX_PER_CHAR;
            
            if (!enableChars) {
                return { type: 'simple' as const, content: line, key: lineIndex };
            }
            
            // Pre-process character spans for performance
            const chars = Array.from(line).map((ch, idx) => ({
                char: ch === ' ' ? '\u00A0' : ch,
                index: idx,
                key: `${lineIndex}-${idx}`
            }));
            
            return { type: 'chars' as const, content: chars, key: lineIndex };
        });
    }, [text, perChar]);

    return (
        <Box
            className={clsx('lyric-line', styles.lyricLine, perChar && ['per-char', styles.perChar], className)}
            style={{ fontSize, textAlign: alignment }}
            {...props}
        >
            <Stack gap={0}>
                {processedLines.map((lineData) => {
                    if (lineData.type === 'simple') {
                        return <span key={lineData.key}>{lineData.content as string}</span>;
                    }
                    
                    // Render character-wrapped line
                    const charContent = lineData.content as Array<{ char: string; index: number; key: string }>;
                    return (
                        <span key={lineData.key} className={styles.lineWrapper}>
                            {charContent.map((charData) => (
                                <span
                                    key={charData.key}
                                    className={styles.char}
                                    style={{ ['--char-index' as any]: charData.index }}
                                >
                                    {charData.char}
                                </span>
                            ))}
                        </span>
                    );
                })}
            </Stack>
        </Box>
    );
});

LyricLine.displayName = 'LyricLine';
