// Forked into MAYA from thinking-orbs by Jakub Antalik (MIT). See ./LICENSE.
import type { ModeOpts } from './profiles';
export type { Dot } from './core';
export type ModeDraw = (ctx: CanvasRenderingContext2D, size: number, t: number, dark: boolean, opts: ModeOpts) => void;
