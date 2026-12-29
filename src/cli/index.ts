import inquirer from 'inquirer';
import * as fs from 'fs';
import * as path from 'path';

// eslint-disable-next-line @typescript-eslint/no-var-requires
inquirer.registerPrompt('autocomplete', require('inquirer-autocomplete-prompt'));
import {
  Spell,
  BASIC_SPELLS,
  SPELL_EFFECTS,
  SPELL_LIMITATIONS,
  SPELL_DEFAULTS,
  createSpell,
  addEffect,
  removeEffect,
  removeEffectAt,
  addLimitation,
  removeLimitation,
  summarize,
  formatSummary,
  calculateCost,
} from '../spells';

const SAVES_DIR = path.join(process.cwd(), 'saves');

function ensureSavesDir() {
  if (!fs.existsSync(SAVES_DIR)) fs.mkdirSync(SAVES_DIR);
}

function saveSpell(spell: Spell) {
  ensureSavesDir();
  const filename = spell.name.toLowerCase().replace(/\s+/g, '-') + '.json';
  fs.writeFileSync(path.join(SAVES_DIR, filename), JSON.stringify(spell, null, 2));
  console.log(`\nSaved to saves/${filename}`);
}

function loadSpells(): Spell[] {
  ensureSavesDir();
  return fs.readdirSync(SAVES_DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(fs.readFileSync(path.join(SAVES_DIR, f), 'utf-8')) as Spell);
}

async function pickBaseSpell(): Promise<Spell> {
  const { startMode } = await inquirer.prompt([{
    type: 'list',
    name: 'startMode',
    message: 'How do you want to build this spell?',
    pageSize: 4,
    choices: [
      { name: 'Start from a Basic Spell', value: 'basic' },
      { name: 'Build from scratch', value: 'scratch' },
    ],
  }]);

  const { spellName } = await inquirer.prompt([{
    type: 'input',
    name: 'spellName',
    message: 'Spell name:',
    validate: (v: string) => v.trim().length > 0 || 'Name cannot be empty.',
  }]);

  if (startMode === 'scratch') {
    console.log(`\nSpell defaults (p.${SPELL_DEFAULTS.page}):`);
    console.log(`  Casts: ${SPELL_DEFAULTS.casts} | Range: ${SPELL_DEFAULTS.range} | Effect: ${SPELL_DEFAULTS.effect} | Duration: ${SPELL_DEFAULTS.duration} | Targets: ${SPELL_DEFAULTS.targets}`);
    console.log(`  Somatics: ${SPELL_DEFAULTS.somatics}\n`);
    return createSpell(spellName.trim(), null);
  }

  const basicSpellChoices = BASIC_SPELLS.map(s => ({
    name: `${s.name} (${s.cost} pts)  [p.${s.page}]\n    ${s.note}`,
    value: s,
  }));
  const { chosen } = await inquirer.prompt([{
    type: 'autocomplete',
    name: 'chosen',
    message: 'Choose a basic spell:',
    pageSize: 20,
    source: async (_: unknown, input: string = '') => {
      if (!input) return basicSpellChoices;
      const q = input.toLowerCase();
      return basicSpellChoices.filter(c => c.name.toLowerCase().includes(q));
    },
  } as any]);


  return createSpell(spellName.trim(), chosen);
}

async function addEffectsLoop(spell: Spell, originalCost?: number): Promise<Spell> {
  let current = spell;

  while (true) {
    const summary = summarize(current);
    const effectsLabel = current.effects.length > 0
      ? current.effects.map(e => `${e.effect.name} x${e.stacks}`).join(', ')
      : 'none';
    const costLabel = originalCost !== undefined
      ? `${summary.cost} pts (${summary.cost - originalCost >= 0 ? '+' : ''}${summary.cost - originalCost} from original)`
      : `${summary.cost} pts`;

    const { action } = await inquirer.prompt([{
      type: 'list',
      name: 'action',
      message: `Effects menu  [cost: ${costLabel} | effects: ${effectsLabel}]`,
      pageSize: 6,
      choices: [
        { name: 'Add an effect', value: 'add' },
        ...(current.effects.length > 0 ? [{ name: 'Remove an effect', value: 'remove' }] : []),
        { name: 'Preview spell card', value: 'preview' },
        { name: 'Done with effects', value: 'done' },
      ],
    }]);

    if (action === 'preview') { console.log(formatSummary(summary)); continue; }
    if (action === 'done') break;

    if (action === 'remove') {
      const { toRemove } = await inquirer.prompt([{
        type: 'list',
        name: 'toRemove',
        message: 'Remove which effect?',
        pageSize: 15,
        choices: [
          ...current.effects.map((e, i) => ({
            name: `${e.effect.name}${e.effect.allowMultiple ? (e.note ? ` [${e.note}]` : '') : (e.stacks > 1 ? ` x${e.stacks}` : '')}`,
            value: { name: e.effect.name, index: i, allowMultiple: e.effect.allowMultiple },
          })),
          new inquirer.Separator(),
          { name: '← Back', value: '__back__' },
        ],
      }]);
      if (toRemove !== '__back__') {
        const multipleIndex = toRemove.allowMultiple
          ? current.effects.filter((e, i) => e.effect.name === toRemove.name && i < toRemove.index).length
          : 0;
        current = toRemove.allowMultiple
          ? removeEffectAt(current, toRemove.name, multipleIndex)
          : removeEffect(current, toRemove.name);
      }
      continue;
    }

    // Add effect — single flat list with search and Back
    effectLoop: while (true) {
      const makeEffectChoices = () => SPELL_EFFECTS.map(e => {
        const applied = current.effects.find(a => a.effect.name === e.name);
        const currentStacks = applied ? applied.stacks : 0;
        const remaining = e.maxStacks - currentStacks;
        const stackInfo = currentStacks > 0 ? `x${currentStacks}/${e.maxStacks}` : `max ${e.maxStacks}`;
        const label = `[G${e.group}] ${e.name}  +${e.costPerStack}pts/stack (${stackInfo})  [p.${e.page}]\n    ${e.description}`;
        return { name: label, value: e, disabled: remaining <= 0 ? 'At max stacks' : false };
      });
      const backChoice = { name: '← Back', value: '__back__' };

      const { chosenEffect } = await inquirer.prompt([{
        type: 'autocomplete',
        name: 'chosenEffect',
        message: 'Choose an effect (type to search):',
        pageSize: 20,
        source: async (_: unknown, input: string = '') => {
          const all = makeEffectChoices();
          if (!input) return [...all, backChoice];
          const q = input.toLowerCase();
          const filtered = all.filter(c =>
            c.name.toLowerCase().includes(q)
          );
          return [...filtered, backChoice];
        },
      } as any]);

      if (chosenEffect === '__back__') break effectLoop;

      const applied = current.effects.find(a => a.effect.name === chosenEffect.name);
      const remaining = chosenEffect.maxStacks - (applied?.stacks ?? 0);

      let stacks = 1;
      if (remaining > 1) {
        const { stackCount } = await inquirer.prompt([{
          type: 'list',
          name: 'stackCount',
          message: `How many stacks to add? (${remaining} available)`,
          pageSize: remaining + 1,
          choices: [
            ...Array.from({ length: remaining }, (_, i) => i + 1).map(n => ({ name: `${n}`, value: n })),
            new inquirer.Separator(),
            { name: '← Back', value: '__back__' },
          ],
        }]);
        if (stackCount === '__back__') continue effectLoop;
        stacks = stackCount;
      }

      let note: string | undefined;
      if (chosenEffect.noteOptions) {
        const { optionValue } = await inquirer.prompt([{
          type: 'list',
          name: 'optionValue',
          message: chosenEffect.notePrompt ?? 'Choose:',
          choices: chosenEffect.noteOptions,
        }]);
        if (optionValue === 'Other') {
          const { noteValue } = await inquirer.prompt([{
            type: 'input',
            name: 'noteValue',
            message: 'Specify:',
          }]);
          note = noteValue.trim() || undefined;
        } else {
          note = optionValue;
        }
      } else if (chosenEffect.requiresNote) {
        const { noteValue } = await inquirer.prompt([{
          type: 'input',
          name: 'noteValue',
          message: chosenEffect.notePrompt ?? 'Specify:',
        }]);
        note = noteValue.trim() || undefined;
      }

      current = addEffect(current, chosenEffect, stacks, note);
      break effectLoop;
    }
  }

  return current;
}

async function addLimitationsLoop(spell: Spell, originalCost?: number): Promise<Spell> {
  let current = spell;

  while (true) {
    const summary = summarize(current);
    const limitLabel = current.limitations.length > 0
      ? current.limitations.map(l => l.limitation.name).join(', ')
      : 'none';
    const costLabel = originalCost !== undefined
      ? `${summary.cost} pts (${summary.cost - originalCost >= 0 ? '+' : ''}${summary.cost - originalCost} from original)`
      : `${summary.cost} pts`;

    const { action } = await inquirer.prompt([{
      type: 'list',
      name: 'action',
      message: `Limitations menu  [cost: ${costLabel} | limitations: ${limitLabel}]`,
      pageSize: 5,
      choices: [
        { name: 'Add a limitation', value: 'add' },
        ...(current.limitations.length > 0 ? [{ name: 'Remove a limitation', value: 'remove' }] : []),
        { name: 'Done with limitations', value: 'done' },
      ],
    }]);

    if (action === 'done') break;

    if (action === 'remove') {
      const { toRemove } = await inquirer.prompt([{
        type: 'list',
        name: 'toRemove',
        message: 'Remove which limitation?',
        pageSize: 15,
        choices: [
          ...current.limitations.map(l => ({ name: l.limitation.name, value: l.limitation.name })),
          new inquirer.Separator(),
          { name: '← Back', value: '__back__' },
        ],
      }]);
      if (toRemove !== '__back__') current = removeLimitation(current, toRemove);
      continue;
    }

    const existing = new Set(current.limitations.map(l => l.limitation.name));
    const available = SPELL_LIMITATIONS.filter(l => !existing.has(l.name));

    if (available.length === 0) {
      console.log('\nNo more limitations available.');
      continue;
    }

    const limitChoices = available.map(l => ({
      name: `${l.name}  -${l.pointsGained}pts  [p.${l.page}]\n    ${l.description}`,
      value: l,
    }));
    const limitBack = { name: '← Back', value: '__back__' };

    const { chosen } = await inquirer.prompt([{
      type: 'autocomplete',
      name: 'chosen',
      message: 'Choose a limitation (type to search):',
      pageSize: 21,
      source: async (_: unknown, input: string = '') => {
        if (!input) return [...limitChoices, limitBack];
        const q = input.toLowerCase();
        const filtered = limitChoices.filter(c => c.name.toLowerCase().includes(q));
        return [...filtered, limitBack];
      },
    } as any]);

    if (chosen !== '__back__') {
      let note: string | undefined;
      if (chosen.requiresNote) {
        const { noteValue } = await inquirer.prompt([{
          type: 'input',
          name: 'noteValue',
          message: chosen.notePrompt ?? 'Specify:',
        }]);
        note = noteValue.trim() || undefined;
      }
      current = addLimitation(current, chosen, note);
    }
  }

  return current;
}

async function createSpellFlow() {
  let spell = await pickBaseSpell();
  spell = await addEffectsLoop(spell);
  spell = await addLimitationsLoop(spell);

  const summary = summarize(spell);
  console.log(formatSummary(summary));

  if (!summary.isValid) {
    console.log('Fix the warnings above before saving.\n');
    return;
  }

  const { doSave } = await inquirer.prompt([{
    type: 'confirm',
    name: 'doSave',
    message: 'Save this spell?',
    default: true,
  }]);

  if (doSave) saveSpell(spell);
}

async function viewSpellFlow() {
  const spells = loadSpells();
  if (spells.length === 0) {
    console.log('\nNo saved spells found.\n');
    return;
  }

  const viewChoices = spells.map(s => ({ name: `${s.name} (${calculateCost(s)} pts)`, value: s }));
  const { chosen } = await inquirer.prompt([{
    type: 'autocomplete',
    name: 'chosen',
    message: 'Choose a spell to view:',
    pageSize: 20,
    source: async (_: unknown, input: string = '') => {
      if (!input) return viewChoices;
      const q = input.toLowerCase();
      return viewChoices.filter(c => c.name.toLowerCase().includes(q));
    },
  } as any]);

  console.log(formatSummary(summarize(chosen)));
}

async function editSpellFlow() {
  const spells = loadSpells();
  if (spells.length === 0) {
    console.log('\nNo saved spells found.\n');
    return;
  }

  const editChoices = spells.map(s => ({ name: `${s.name} (${calculateCost(s)} pts)`, value: s }));
  const { chosen } = await inquirer.prompt([{
    type: 'autocomplete',
    name: 'chosen',
    message: 'Choose a spell to edit:',
    pageSize: 20,
    source: async (_: unknown, input: string = '') => {
      if (!input) return editChoices;
      const q = input.toLowerCase();
      return editChoices.filter(c => c.name.toLowerCase().includes(q));
    },
  } as any]);

  let spell: Spell = chosen;

  const { newName } = await inquirer.prompt([{
    type: 'input',
    name: 'newName',
    message: 'Spell name:',
    default: spell.name,
    validate: (v: string) => v.trim().length > 0 || 'Name cannot be empty.',
  }]);
  const oldFilename = spell.name.toLowerCase().replace(/\s+/g, '-') + '.json';
  spell = { ...spell, name: newName.trim() };

  const originalCost = calculateCost(spell);
  spell = await addEffectsLoop(spell, originalCost);
  spell = await addLimitationsLoop(spell, originalCost);

  const summary = summarize(spell);
  console.log(formatSummary(summary));

  if (!summary.isValid) {
    console.log('Fix the warnings above before saving.\n');
    return;
  }

  const { doSave } = await inquirer.prompt([{
    type: 'confirm',
    name: 'doSave',
    message: 'Save changes?',
    default: true,
  }]);

  if (doSave) {
    const oldPath = path.join(SAVES_DIR, oldFilename);
    if (spell.name.toLowerCase().replace(/\s+/g, '-') !== oldFilename.replace('.json', '')) {
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    saveSpell(spell);
  }
}

async function main() {
  console.log('\n╔══════════════════════════════════╗');
  console.log('║   Crown & Skull — Spell Maker   ║');
  console.log('╚══════════════════════════════════╝\n');

  while (true) {
    const { choice } = await inquirer.prompt([{
      type: 'list',
      name: 'choice',
      message: 'Main menu:',
      pageSize: 5,
      choices: [
        { name: 'Create a new spell', value: 'create' },
        { name: 'Edit a saved spell', value: 'edit' },
        { name: 'View a saved spell', value: 'view' },
        { name: 'Exit', value: 'exit' },
      ],
    }]);

    if (choice === 'exit') {
      console.log('\nFarewell, wizard.\n');
      break;
    }
    if (choice === 'create') await createSpellFlow();
    if (choice === 'edit')   await editSpellFlow();
    if (choice === 'view')   await viewSpellFlow();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
