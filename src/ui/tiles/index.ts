// Home's four shortcut pictures (D-TILES-1): our own 3D drawings, packed in the app.
import type { TILES } from '../tokens';
import quran from './quran.webp';
import nawawi from './nawawi.webp';
import tasbih from './tasbih.webp';
import calendar from './calendar.webp';

export const TILE_PICTURES: Record<keyof typeof TILES, string> = { quran, nawawi, tasbih, calendar };
