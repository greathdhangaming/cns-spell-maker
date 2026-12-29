import { Spell } from './spells/types';

interface Draft { spell: Spell | null; originalCost: number | undefined; }
const draft: Draft = { spell: null, originalCost: undefined };

export function writeDraft(spell: Spell | null, originalCost?: number) {
  draft.spell = spell;
  draft.originalCost = originalCost;
}

export function readDraft() {
  return { spell: draft.spell, originalCost: draft.originalCost };
}
