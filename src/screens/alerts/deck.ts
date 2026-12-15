// The alerts card comes and goes in a deck (S12). When it does, the card on show stays the same card: the deck's
// index moves by one, so marking a prayer that clears the alert does not turn the page under your finger.
import { useState } from 'react';

/** A deck index that follows the card on show when a card at `at` is added or taken out. */
export function useDeckIndexAround(has: boolean, at: number): [number, (i: number) => void] {
  const [shown, setShown] = useState(0);
  const [had, setHad] = useState(has);
  if (had !== has) {
    setHad(has);
    if (has && shown >= at) setShown(shown + 1);
    else if (!has && shown > at) setShown(shown - 1);
  }
  return [shown, setShown];
}
