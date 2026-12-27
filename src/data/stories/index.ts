import type { GenreId, World } from '@/games/endless-story/types';
import { adventure } from './adventure';
import { comedy } from './comedy';
import { fantasy } from './fantasy';
import { mystery } from './mystery';
import { romance } from './romance';
import { scifi } from './scifi';
import { suspense } from './suspense';
import { thriller } from './thriller';

export const WORLDS: World[] = [mystery, romance, fantasy, adventure, comedy, thriller, scifi, suspense];

export const GENRES: { id: GenreId; label: string; blurb: string }[] = [
  { id: 'mystery', label: 'Mystery', blurb: 'A hotel room, a missing past and seventeen missed calls.' },
  { id: 'romance', label: 'Romance', blurb: 'Letters by the sea, and nobody to sign them.' },
  { id: 'fantasy', label: 'Fantasy', blurb: 'A map that keeps drawing itself.' },
  { id: 'adventure', label: 'Adventure', blurb: 'A drowned city, a leaky boat, a bad plan.' },
  { id: 'comedy', label: 'Comedy', blurb: 'You are not the famous judge. Everyone thinks you are.' },
  { id: 'thriller', label: 'Thriller', blurb: 'A stranger’s voice, and forty minutes.' },
  { id: 'scifi', label: 'Science fiction', blurb: 'You woke first. You were meant to wake last.' },
  { id: 'suspense', label: 'Psychological suspense', blurb: 'The notes are in your handwriting.' },
];
