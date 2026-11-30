// Forked into MAYA from thinking-orbs by Jakub Antalik (MIT). See ./LICENSE.
import type { CSSProperties, CanvasHTMLAttributes } from 'react';
export type OrbState = 'working' | 'searching' | 'solving' | 'listening' | 'composing' | 'shaping';
export type OrbSize = 64 | 20;
export type OrbTheme = 'auto' | 'dark' | 'light';
export interface ThinkingOrbProps extends Omit<CanvasHTMLAttributes<HTMLCanvasElement>, 'style'> {
    state?: OrbState;
    size?: OrbSize;
    theme?: OrbTheme;
    speed?: number;
    paused?: boolean;
    style?: CSSProperties;
}
