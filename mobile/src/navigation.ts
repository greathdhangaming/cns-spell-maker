import { Spell } from './spells/types';

export type RootStackParamList = {
  MainMenu: undefined;
  CreateSpell: undefined;
  Effects: { spell: Spell; originalCost?: number; returnTo?: 'EditSpell'; startInAdd?: boolean };
  Limitations: { spell: Spell; originalCost?: number; returnTo?: 'EditSpell'; startInAdd?: boolean };
  SpellCard: { spell: Spell; originalFilename?: string; readOnly?: boolean };
  EditSpell: { spell: Spell; originalFilename?: string };
  SavedSpells: undefined;
  Dictionary: undefined;
};
