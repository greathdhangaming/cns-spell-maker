import { Spell, SpellSummary, ComputedStats, BasicSpell, SpellEffect, SpellLimitation, AppliedEffect, AppliedLimitation } from './types';
import { SPELL_DEFAULTS } from './data';

export const MIN_COST = 1;

export function createSpell(name: string, baseSpell: BasicSpell | null = null): Spell {
  return { name, baseSpell, effects: [], limitations: [] };
}

export function addEffect(spell: Spell, effect: SpellEffect, stacks = 1, note?: string): Spell {
  if (effect.allowMultiple) {
    const count = spell.effects.filter(e => e.effect.name === effect.name).length;
    if (count >= effect.maxStacks) return spell;
    return { ...spell, effects: [...spell.effects, { effect, stacks: 1, note }] };
  }
  const existing = spell.effects.find(e => e.effect.name === effect.name);
  if (existing) {
    const newStacks = Math.min(existing.stacks + stacks, effect.maxStacks);
    return {
      ...spell,
      effects: spell.effects.map(e =>
        e.effect.name === effect.name ? { ...e, stacks: newStacks, note: note ?? e.note } : e
      ),
    };
  }
  return {
    ...spell,
    effects: [...spell.effects, { effect, stacks: Math.min(stacks, effect.maxStacks), note }],
  };
}

export function removeEffectAt(spell: Spell, effectName: string, index: number): Spell {
  let count = 0;
  return {
    ...spell,
    effects: spell.effects.filter(e => {
      if (e.effect.name !== effectName) return true;
      return count++ !== index;
    }),
  };
}

export function removeEffect(spell: Spell, effectName: string): Spell {
  return { ...spell, effects: spell.effects.filter(e => e.effect.name !== effectName) };
}

export function addLimitation(spell: Spell, limitation: SpellLimitation, note?: string): Spell {
  if (spell.limitations.find(l => l.limitation.name === limitation.name)) return spell;
  return { ...spell, limitations: [...spell.limitations, { limitation, note }] };
}

export function removeLimitation(spell: Spell, limitationName: string): Spell {
  return { ...spell, limitations: spell.limitations.filter(l => l.limitation.name !== limitationName) };
}

export function calculateCost(spell: Spell): number {
  const base = spell.baseSpell?.cost ?? 0;
  const effectsCost = spell.effects.reduce(
    (sum, { effect, stacks }) => sum + effect.costPerStack * stacks,
    0
  );
  const limitationsSaved = spell.limitations.reduce(
    (sum, { limitation }) => sum + limitation.pointsGained,
    0
  );
  return Math.max(MIN_COST, base + effectsCost - limitationsSaved);
}

export function validate(spell: Spell): string[] {
  const errors: string[] = [];

  if (!spell.name.trim()) errors.push('Spell must have a name.');

  if (!spell.baseSpell && spell.effects.length === 0) {
    errors.push('A scratch-built spell must have at least one effect.');
  }

  for (const { effect, stacks } of spell.effects) {
    if (!effect.allowMultiple && stacks > effect.maxStacks) {
      errors.push(`"${effect.name}" exceeds its max stack of ${effect.maxStacks}.`);
    }
  }

  const powerfulCount = spell.effects.filter(e => e.effect.name === 'Powerful').length;
  const powerfulMax = spell.effects.find(e => e.effect.name === 'Powerful')?.effect.maxStacks ?? 3;
  if (powerfulCount > powerfulMax) {
    errors.push(`"Powerful" exceeds its max of ${powerfulMax} applications.`);
  }

  const fx = (name: string) => spell.effects.some(e => e.effect.name === name);
  const lx = (name: string) => spell.limitations.some(l => l.limitation.name === name);

  if (lx('Red Speech') && fx('Silent Spell')) {
    errors.push('"Red Speech" limitation conflicts with "Silent Spell" effect.');
  }

  if (lx('Must Be Sustained') && fx('Lasting')) {
    errors.push('"Lasting" effect conflicts with "Must Be Sustained" limitation — a permanent spell cannot require sustaining.');
  }

  if (lx('Cannot Be Targeted') && fx('Clairvoyance')) {
    errors.push('"Cannot Be Targeted" limitation conflicts with "Clairvoyance" effect — a wild spell cannot target unseen targets precisely.');
  }

  if (lx('Cannot Be Targeted') && fx('Ranged')) {
    errors.push('"Cannot Be Targeted" limitation conflicts with "Ranged" effect — a wild spell cannot target at range.');
  }

  return errors;
}

export function summarize(spell: Spell): SpellSummary {
  const validationErrors = validate(spell);
  return {
    ...spell,
    cost: calculateCost(spell),
    isValid: validationErrors.length === 0,
    validationErrors,
  };
}

const DIE_LADDER = ['D4', 'D6', 'D8', 'D10', 'D12', 'D20'];
const DEFAULT_DIE_INDEX = 1; // D6

export function computeStats(spell: Spell): ComputedStats {
  const fx = (name: string) => spell.effects.find(e => e.effect.name === name);

  const casts = SPELL_DEFAULTS.casts + (fx('Additional Cast')?.stacks ?? 0);

  const powerfulEntries = spell.effects.filter(e => e.effect.name === 'Powerful');
  const powerfulDieUpgrades = powerfulEntries.filter(e => e.note === 'Die Upgrade').length;
  const powerfulAdditionalDice = powerfulEntries.filter(e => e.note === 'Additional Die').length;

  const dieIndex = Math.min(
    DEFAULT_DIE_INDEX + (fx('Dice Upgrade')?.stacks ?? 0) + powerfulDieUpgrades,
    DIE_LADDER.length - 1
  );
  const dieName = DIE_LADDER[dieIndex];
  const diceCount = 1 + powerfulAdditionalDice;
  const effectDie = `${diceCount}${dieName}`;

  let range = SPELL_DEFAULTS.range;
  if (fx('Ranged'))       range = 'Long range (line of sight)';
  if (fx('Clairvoyance')) range = 'Unseen target (effect × 10 ft)';

  const DURATION_TIERS = ['1D6 phases', '1 round', '1D6 rounds', 'Sustained'];
  const durStacks = fx('Duration')?.stacks ?? 0;
  let duration = DURATION_TIERS[Math.min(durStacks, 3)];
  if (fx('Lasting')) duration = 'Permanent (GM approval)';

  let targets = `${SPELL_DEFAULTS.targets} target`;
  if (fx('Area'))   targets = "Area (arm's-width radius per stack)";
  if (fx('Summon')) targets = '1D6 minion creatures/constructs';

  const silent = !!fx('Silent Spell');
  const still  = !!fx('Still');
  let somatics = SPELL_DEFAULTS.somatics;
  if (silent && still) somatics = 'None';
  else if (silent)     somatics = 'Gestures only (no words)';
  else if (still)      somatics = 'Words only (no gestures)';

  return { casts, effectDie, range, duration, targets, somatics };
}

export function formatSummary(summary: SpellSummary): string {
  const lines: string[] = [];
  const stats = computeStats(summary);

  lines.push(`\n========================================`);
  lines.push(`  ${summary.name.toUpperCase()}`);
  lines.push(`========================================`);

  if (summary.baseSpell) {
    lines.push(`Base       : ${summary.baseSpell.name} — ${summary.baseSpell.note} (p.${summary.baseSpell.page})`);
  } else {
    lines.push(`Base       : Scratch-built`);
  }

  lines.push(`----------------------------------------`);
  lines.push(`Casts      : ${stats.casts}`);
  lines.push(`Effect die : ${stats.effectDie}`);
  lines.push(`Range      : ${stats.range}`);
  lines.push(`Duration   : ${stats.duration}`);
  lines.push(`Targets    : ${stats.targets}`);
  lines.push(`Somatics   : ${stats.somatics}`);

  if (summary.effects.length > 0) {
    lines.push(`----------------------------------------`);
    lines.push(`Effects:`);
    for (const { effect, stacks, note } of summary.effects) {
      const stackLabel = !effect.allowMultiple && stacks > 1 ? ` x${stacks}` : '';
      const noteLabel = note ? ` [${note}]` : '';
      lines.push(`  [+${effect.costPerStack * stacks} pts] ${effect.name}${stackLabel}${noteLabel} (p.${effect.page})`);
    }
  }

  if (summary.limitations.length > 0) {
    lines.push(`----------------------------------------`);
    lines.push(`Limitations:`);
    for (const { limitation, note } of summary.limitations) {
      const noteLabel = note ? ` [${note}]` : '';
      lines.push(`  [-${limitation.pointsGained} pts] ${limitation.name}${noteLabel} (p.${limitation.page})`);
    }
  }

  lines.push(`----------------------------------------`);
  lines.push(`Total Cost : ${summary.cost} hero point${summary.cost !== 1 ? 's' : ''}`);

  if (!summary.isValid) {
    lines.push(`\nWarnings:`);
    for (const err of summary.validationErrors) {
      lines.push(`  ⚠ ${err}`);
    }
  }

  lines.push(`========================================\n`);
  return lines.join('\n');
}
