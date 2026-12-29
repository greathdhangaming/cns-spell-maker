export type EffectGroup = 1 | 2 | 3 | 4;

export interface BasicSpell {
  name: string;
  note: string;
  cost: number;
  page: number;
}

export interface SpellEffect {
  name: string;
  description: string;
  costPerStack: number;
  group: EffectGroup;
  page: number;
  maxStacks: number;
  requiresNote?: boolean;
  notePrompt?: string;
  noteOptions?: string[];
  allowMultiple?: boolean;
}

export interface SpellLimitation {
  name: string;
  description: string;
  pointsGained: number;
  page: number;
  requiresNote?: boolean;
  notePrompt?: string;
}

export interface SpellDefaults {
  casts: number;
  range: string;
  effect: string;
  duration: string;
  targets: number;
  somatics: string;
  page: number;
}

export interface AppliedEffect {
  effect: SpellEffect;
  stacks: number;
  note?: string;
}

export interface AppliedLimitation {
  limitation: SpellLimitation;
  note?: string;
}

export interface Spell {
  name: string;
  baseSpell: BasicSpell | null;
  effects: AppliedEffect[];
  limitations: AppliedLimitation[];
}

export interface SpellSummary extends Spell {
  cost: number;
  isValid: boolean;
  validationErrors: string[];
}

export interface ComputedStats {
  casts: number;
  effectDie: string;
  range: string;
  duration: string;
  targets: string;
  somatics: string;
}
