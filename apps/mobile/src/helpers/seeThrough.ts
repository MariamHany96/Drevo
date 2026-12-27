import { colors, type ColorName } from '../core/utils/designTokens';

/** A colour of the design that lets some of the background through, from 0 to 100 percent. */
export const seeThrough = (color: ColorName, percent: number) => `rgba(${[1, 3, 5].map((i) => parseInt(colors[color].slice(i, i + 2), 16)).join(',')},${percent / 100})`;
