import clsx from 'clsx';
import { ComponentPropsWithoutRef } from 'react';

import styles from './lyric-line.module.css';

import { Box } from '/@/shared/components/box/box';
import { Stack } from '/@/shared/components/stack/stack';

interface LyricLineProps extends ComponentPropsWithoutRef<'div'> {
    alignment: 'center' | 'left' | 'right';
    fontSize: number;
    text: string;
    perChar?: boolean; // enable per-character wrapping (used when lyricAnimations is on)
}

export const LyricLine = ({
    alignment,
    className,
    fontSize,
    text,
    perChar = false,
    ...props
}: LyricLineProps) => {
    const lines = text.split('_BREAK_');
    const MAX_PER_CHAR = 160;

    return (
        <Box
            className={clsx('lyric-line', styles.lyricLine, perChar && ['per-char', styles.perChar], className)}
            style={{ fontSize, textAlign: alignment }}
            {...props}
        >
            <Stack gap={0}>
                {lines.map((line, lineIndex) => {
                    const enableChars = perChar && line.length <= MAX_PER_CHAR;
                    if (!enableChars) return <span key={lineIndex}>{line}</span>;
                    // Wrap each character to allow staggered animation; preserve spaces
                    return (
                        <span key={lineIndex} className={styles.lineWrapper}>
                            {Array.from(line).map((ch, idx) => (
                                <span
                                    key={idx}
                                    className={styles.char}
                                    style={{ ['--char-index' as any]: idx }}
                                >
                                    {ch === ' ' ? '\u00A0' : ch}
                                </span>
                            ))}
                        </span>
                    );
                })}
            </Stack>
        </Box>
    );
};
