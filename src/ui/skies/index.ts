// Home's 10 pictures of Marrakech by time of day and weather (D-WEATHER-1): our own 3D drawings, packed in the app.
import type { SkyPicture } from '../../core/weather';
import fajr from './fajr.webp';
import morning from './morning.webp';
import day from './day.webp';
import asr from './asr.webp';
import sunset from './sunset.webp';
import night from './night.webp';
import cloud from './cloud.webp';
import cloudNight from './cloud-night.webp';
import rain from './rain.webp';
import rainNight from './rain-night.webp';

export const SKIES: Record<SkyPicture, string> = {
  fajr, morning, day, asr, sunset, night, cloud, 'cloud-night': cloudNight, rain, 'rain-night': rainNight,
};
