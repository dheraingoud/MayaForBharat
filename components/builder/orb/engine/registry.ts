// Forked into MAYA from thinking-orbs by Jakub Antalik (MIT). See ./LICENSE.
import type { ModeKey } from '../presets';
import type { ModeDraw } from './types';
import { drawGlobe, drawRubik, drawWave } from './lattice';
import { drawMorph } from './morph';
import { drawOrbits } from './orbits';
import { drawRibbon } from './ribbon';
export const MODE_DRAWS: Record<ModeKey, ModeDraw> = {
    orbits: drawOrbits,
    globe: drawGlobe,
    rubik: drawRubik,
    wave: drawWave,
    ribbon: drawRibbon,
    morph: drawMorph
};
