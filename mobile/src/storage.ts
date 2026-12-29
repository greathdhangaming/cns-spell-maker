import AsyncStorage from '@react-native-async-storage/async-storage';
import { Spell, AppliedLimitation, SpellLimitation } from './spells/types';

const PREFIX = 'spell:';

export function spellKey(spell: Spell): string {
  return PREFIX + spell.name.toLowerCase().replace(/\s+/g, '-');
}

export async function saveSpell(spell: Spell, oldFilename?: string): Promise<void> {
  if (oldFilename && oldFilename !== spellKey(spell)) {
    await AsyncStorage.removeItem(PREFIX + oldFilename);
  }
  await AsyncStorage.setItem(spellKey(spell), JSON.stringify(spell));
}

export async function loadSpells(): Promise<Spell[]> {
  const keys = await AsyncStorage.getAllKeys();
  const spellKeys = keys.filter((k: string) => k.startsWith(PREFIX));
  if (spellKeys.length === 0) return [];
  const entries = await Promise.all(
    spellKeys.map(async (k: string) => AsyncStorage.getItem(k))
  );
  return entries
    .map((val: string | null) => val ? migrate(JSON.parse(val)) : null)
    .filter((s: Spell | null): s is Spell => s !== null);
}

function migrate(raw: any): Spell {
  const limitations: AppliedLimitation[] = (raw.limitations ?? []).map((l: any) =>
    'limitation' in l ? l as AppliedLimitation : { limitation: l as SpellLimitation }
  );
  return { ...raw, limitations };
}

export async function deleteSpell(spell: Spell): Promise<void> {
  await AsyncStorage.removeItem(spellKey(spell));
}
