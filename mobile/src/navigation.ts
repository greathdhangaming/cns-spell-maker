import { Spell } from './spells/types';

export type RootStackParamList = {
  MainMenu: undefined;
  CreateSpell: undefined;
  Effects: { spell: Spell; originalCost?: number };
  Limitations: { spell: Spell; originalCost?: number };
  SpellCard: { spell: Spell; originalFilename?: string; readOnly?: boolean };
  SavedSpells: undefined;
  Dictionary: undefined;
};
