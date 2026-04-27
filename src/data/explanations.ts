import type { Card } from '../engine/card';
import { classifyHand } from '../engine/hand';
import { getCorrectAction } from '../engine/strategy';
import type { Action } from '../data/basicStrategy';

/** Maps dealer card to a display string */
function dealerDisplay(dealerUpcard: Card): string {
  if (dealerUpcard.rank === 'A') return 'Ace';
  if (dealerUpcard.rank === 'J') return 'Jack';
  if (dealerUpcard.rank === 'Q') return 'Queen';
  if (dealerUpcard.rank === 'K') return 'King';
  return dealerUpcard.rank;
}

/** Numeric dealer key: Ace=11, face=10, pip=parseInt */
function dealerKeyNum(dealerUpcard: Card): number {
  if (dealerUpcard.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(dealerUpcard.rank)) return 10;
  return parseInt(dealerUpcard.rank, 10);
}

/** Numeric pair key for the paired card */
function pairKeyNum(card: Card): number {
  if (card.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(card.rank)) return 10;
  return parseInt(card.rank, 10);
}


const actionLabel: Record<Action, string> = {
  H: 'Hit',
  S: 'Stand',
  D: 'Double',
  P: 'Split',
};

function hardExplanation(total: number, dealerUpcard: Card, action: Action): string {
  const dealer = dealerDisplay(dealerUpcard);
  const dk = dealerKeyNum(dealerUpcard);

  if (total >= 17) {
    return `Stand on hard ${total} — busting risk is too high against any dealer card.`;
  }

  if (total >= 13 && total <= 16) {
    if (dk >= 2 && dk <= 6) {
      const stiffness = dk <= 6 && dk >= 4 ? 'stiff' : 'weak';
      return `Stand on hard ${total} vs dealer ${dealer} — dealer has a ${stiffness} upcard and is likely to bust.`;
    }
    return `Hit hard ${total} vs dealer ${dealer} — dealer likely has a pat hand (17+), so you must improve.`;
  }

  if (total === 12) {
    if (dk >= 4 && dk <= 6) {
      return `Stand on hard 12 vs dealer ${dealer} — dealer is likely to bust with a stiff upcard; avoid busting yourself.`;
    }
    if (dk === 2 || dk === 3) {
      return `Hit hard 12 vs dealer ${dealer} — only a 10 busts you, and dealer's upcard isn't stiff enough to rely on a bust.`;
    }
    return `Hit hard 12 vs dealer ${dealer} — dealer likely makes 17+, you need to improve.`;
  }

  if (total === 11) {
    if (action === 'D') {
      return `Double hard 11 vs dealer ${dealer} — strong starting total with one card to come; maximize your bet.`;
    }
    return `Hit hard 11 vs dealer ${dealer} — even without doubling, you need to improve from 11.`;
  }

  if (total === 10) {
    if (action === 'D') {
      return `Double hard 10 vs dealer ${dealer} — strong starting total with one card to come; maximize your bet.`;
    }
    return `Hit hard 10 vs dealer ${dealer} — dealer's upcard is too strong to double; take a free card.`;
  }

  if (total === 9) {
    if (action === 'D') {
      return `Double hard 9 vs dealer ${dealer} — dealer stiff upcard plus your decent total makes doubling profitable.`;
    }
    return `Hit hard 9 vs dealer ${dealer} — not profitable to double against this upcard; take a free card.`;
  }

  // Hard 5-8
  return `Hit hard ${total} — too low to stand, no bust risk on the next card.`;
}

function softExplanation(total: number, dealerUpcard: Card, action: Action): string {
  const dealer = dealerDisplay(dealerUpcard);
  const dk = dealerKeyNum(dealerUpcard);

  if (total >= 19) {
    return `Stand on soft ${total} — already a strong hand.`;
  }

  if (total === 18) {
    if (action === 'S' && (dk === 2 || dk === 7 || dk === 8)) {
      return `Stand on soft 18 vs dealer ${dealer} — 18 is strong enough against this upcard.`;
    }
    if (action === 'H' && (dk >= 9)) {
      return `Hit soft 18 vs dealer ${dealer} — dealer likely makes 19+, and you can't bust with a soft hand.`;
    }
    if (action === 'D') {
      return `Double soft 18 vs dealer ${dealer} — dealer stiff upcard; maximize your already-strong hand.`;
    }
    return `The correct play is ${actionLabel[action]} — soft 18 vs dealer ${dealer}.`;
  }

  if (total === 17) {
    if (action === 'D') {
      return `Double soft 17 vs dealer ${dealer} — dealer will likely bust; your flexible total lets you double safely.`;
    }
    return `Hit soft 17 — 17 is weak, and you can't bust a soft hand.`;
  }

  if (total === 15 || total === 16) {
    if (action === 'D') {
      return `Double soft ${total} vs dealer ${dealer} — dealer stiff upcard; double for value.`;
    }
    return `Hit soft ${total} vs dealer ${dealer} — need to improve, but you can't bust.`;
  }

  if (total === 13 || total === 14) {
    if (action === 'D') {
      return `Double soft ${total} vs dealer ${dealer} — dealer very stiff; maximize the opportunity.`;
    }
    return `Hit soft ${total} vs dealer ${dealer} — need to improve, but you can't bust.`;
  }

  // Fallback for soft hands
  return `The correct play is ${actionLabel[action]} — soft ${total} vs dealer ${dealer}.`;
}

function pairExplanation(pairKey: number, dealerUpcard: Card, action: Action): string {
  const dealer = dealerDisplay(dealerUpcard);

  if (pairKey === 11) {
    return `Always split Aces — two chances at 21 are better than soft 12.`;
  }

  if (pairKey === 8) {
    return `Always split 8s — hard 16 is the worst hand in blackjack; two fresh 8s give you a better start.`;
  }

  if (pairKey === 10) {
    return `Never split 10s — hard 20 is too strong to break up.`;
  }

  if (pairKey === 5) {
    return `Never split 5s — treat as hard 10 and ${actionLabel[action].toLowerCase()} instead. Two 5s make weak starting hands.`;
  }

  if (pairKey === 4) {
    if (action === 'P') {
      return `Split 4s vs dealer ${dealer} — dealer very stiff; splitting gives two chances to build off 4.`;
    }
    return `Hit 4s vs dealer ${dealer} — not profitable to split against this dealer upcard.`;
  }

  if (pairKey === 9) {
    if (action === 'P') {
      return `Split 9s vs dealer ${dealer} — 18 is good but two 9s can each reach 19.`;
    }
    return `Stand with pair of 9s vs dealer ${dealer} — 18 is strong enough here.`;
  }

  if (pairKey === 6 || pairKey === 7) {
    const rank = pairKey === 6 ? '6' : '7';
    if (action === 'P') {
      return `Split ${rank}s vs dealer ${dealer} — dealer stiff; two chances to improve from ${rank}.`;
    }
    return `Hit ${rank}s vs dealer ${dealer} — not profitable to split against this dealer upcard.`;
  }

  if (pairKey === 2 || pairKey === 3) {
    const rank = pairKey.toString();
    if (action === 'P') {
      return `Split ${rank}s vs dealer ${dealer} — weak pair better split against dealer's non-strong upcard.`;
    }
    return `Hit ${rank}s vs dealer ${dealer} — not profitable to split against a dealer ${dealer}.`;
  }

  // General pair fallback
  const pairTotal = pairKey === 11 ? 12 : pairKey * 2;
  return `Hit ${pairKey}s vs dealer ${dealer} — not profitable to split; play as hard ${pairTotal}.`;
}

/**
 * Returns a contextual explanation of why the correct basic strategy action
 * is optimal for the given player hand vs dealer upcard.
 */
export function getExplanation(playerCards: Card[], dealerUpcard: Card): string {
  const classification = classifyHand(playerCards);
  const action = getCorrectAction(playerCards, dealerUpcard);

  try {
    if (classification.type === 'pair') {
      const pk = pairKeyNum(playerCards[0]);
      return pairExplanation(pk, dealerUpcard, action);
    }

    if (classification.type === 'soft') {
      return softExplanation(classification.playerTotal, dealerUpcard, action);
    }

    // Hard
    return hardExplanation(classification.playerTotal, dealerUpcard, action);
  } catch {
    // Fallback — should rarely trigger if templates are thorough
    return `The correct play is ${actionLabel[action]}.`;
  }
}
