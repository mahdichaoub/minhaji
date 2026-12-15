// v23's decks have no arrow buttons (S22): the dots strip is one control, and its arrow keys move the deck
// (← next card, → back, as v23's keys in a right-to-left page).
import type { Page } from '@playwright/test';

/** the dots strip of the deck on show */
export const deckDots = (page: Page) => page.getByRole('slider', { name: /^البطاقة \d+ من \d+$/ });
/** a stand-in for the old «next card» button: `.click()` moves one card on */
export const nextCard = (page: Page) => ({ click: () => deckDots(page).first().press('ArrowLeft') });
/** a stand-in for the old «previous card» button */
export const prevCard = (page: Page) => ({ click: () => deckDots(page).first().press('ArrowRight') });
