/** The phone width the design was drawn for. */
const DESIGN_WIDTH = 390;
const DESIGN_HEIGHT = 844;
/** 0 keeps every size exactly as designed on every screen; 1 follows the screen fully. Raising it changes how the app looks. */
export const SCALE_STRENGTH = 0;
/** Sizes never shrink or grow past these limits, so tablets and desktops stay readable. */
const MIN = 0.85, MAX = 1.2;

const scaled = (size: number, ratio: number, strength: number) => size * Math.min(MAX, Math.max(MIN, 1 + (ratio - 1) * strength));
export const scaleHorizontal = (size: number, screenWidth: number, strength = SCALE_STRENGTH) => scaled(size, screenWidth / DESIGN_WIDTH, strength);
export const scaleVertical = (size: number, screenHeight: number, strength = SCALE_STRENGTH) => scaled(size, screenHeight / DESIGN_HEIGHT, strength);
/** For text: follows the screen half as much. */
export const scaleModerate = (size: number, screenWidth: number, strength = SCALE_STRENGTH) => scaled(size, screenWidth / DESIGN_WIDTH, strength / 2);
