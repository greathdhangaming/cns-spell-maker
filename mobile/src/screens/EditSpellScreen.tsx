import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  View, TouchableOpacity, StyleSheet, ScrollView, Modal, TextInput, FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { writeDraft, readDraft } from '../spellDraft';
import { summarize, computeStats, calculateCost } from '../spells';
import { removeEffect, removeEffectAt, removeLimitation } from '../spells';
import { BASIC_SPELLS } from '../spells/data';
import { Spell } from '../spells/types';
import { saveSpell } from '../storage';
import { theme } from '../theme';
import { LimitationIcon } from '../components/icons/LimitationIcons';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'EditSpell'>;
  route: RouteProp<RootStackParamList, 'EditSpell'>;
};

function computeChanges(original: Spell, current: Spell) {
  const effectsAdded: { name: string; note?: string; stacks: number; costPerStack: number }[] = [];
  const effectsRemoved: { name: string; stacks: number; costPerStack: number }[] = [];
  const limitationsAdded: { name: string; note?: string; pointsGained: number }[] = [];
  const limitationsRemoved: { name: string; pointsGained: number }[] = [];

  // effects: group by name for non-allowMultiple, compare stacks
  const origEffectMap = new Map<string, number>();
  for (const ae of original.effects) {
    origEffectMap.set(ae.effect.name, (origEffectMap.get(ae.effect.name) ?? 0) + ae.stacks);
  }
  const currEffectMap = new Map<string, { stacks: number; costPerStack: number; note?: string }>();
  for (const ae of current.effects) {
    const existing = currEffectMap.get(ae.effect.name);
    currEffectMap.set(ae.effect.name, {
      stacks: (existing?.stacks ?? 0) + ae.stacks,
      costPerStack: ae.effect.costPerStack,
      note: ae.note,
    });
  }
  for (const [name, { stacks, costPerStack, note }] of currEffectMap) {
    const origStacks = origEffectMap.get(name) ?? 0;
    if (stacks > origStacks) effectsAdded.push({ name, note, stacks: stacks - origStacks, costPerStack });
  }
  for (const [name, origStacks] of origEffectMap) {
    const currStacks = currEffectMap.get(name)?.stacks ?? 0;
    const costPerStack = original.effects.find(e => e.effect.name === name)!.effect.costPerStack;
    if (origStacks > currStacks) effectsRemoved.push({ name, stacks: origStacks - currStacks, costPerStack });
  }

  // limitations: simple presence check
  const origLimitSet = new Set(original.limitations.map(l => l.limitation.name));
  const currLimitSet = new Set(current.limitations.map(l => l.limitation.name));
  for (const al of current.limitations) {
    if (!origLimitSet.has(al.limitation.name))
      limitationsAdded.push({ name: al.limitation.name, note: al.note, pointsGained: al.limitation.pointsGained });
  }
  for (const al of original.limitations) {
    if (!currLimitSet.has(al.limitation.name))
      limitationsRemoved.push({ name: al.limitation.name, pointsGained: al.limitation.pointsGained });
  }

  const costDelta = calculateCost(current) - calculateCost(original);
  return { effectsAdded, effectsRemoved, limitationsAdded, limitationsRemoved, costDelta };
}

export default function EditSpellScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { originalFilename } = route.params;
  const originalSpell = useRef(route.params.spell);
  const [spell, setSpell] = useState(() => {
    writeDraft(null);
    return route.params.spell;
  });
  const [saveModal, setSaveModal] = useState(false);
  const [baseModal, setBaseModal] = useState(false);
  const [baseQuery, setBaseQuery] = useState('');
  const [nameEditing, setNameEditing] = useState(false);
  const [nameInput, setNameInput] = useState(spell.name);

  useFocusEffect(
    useCallback(() => {
      const { spell: s } = readDraft();
      if (s) setSpell(s);
    }, [])
  );

  const summary = summarize(spell);
  const stats = computeStats(spell);

  const filteredBaseSpells = useMemo(() => {
    const q = baseQuery.toLowerCase();
    return BASIC_SPELLS.filter(b =>
      b.name.toLowerCase().includes(q) || b.note.toLowerCase().includes(q)
    );
  }, [baseQuery]);

  function handleNameCommit() {
    const trimmed = nameInput.trim();
    const finalName = trimmed || spell.name;
    setNameInput(finalName);
    setNameEditing(false);
    if (finalName !== spell.name) {
      const updated = { ...spell, name: finalName };
      setSpell(updated);
      writeDraft(updated, undefined);
    }
  }

  function handleSelectBase(base: typeof BASIC_SPELLS[0] | null) {
    const updated = { ...spell, baseSpell: base };
    setSpell(updated);
    writeDraft(updated, undefined);
    setBaseModal(false);
    setBaseQuery('');
  }

  function handleAddEffects() {
    writeDraft(spell, undefined);
    navigation.navigate('Effects', { spell, returnTo: 'EditSpell', startInAdd: true });
  }

  function handleAddLimitations() {
    writeDraft(spell, undefined);
    navigation.navigate('Limitations', { spell, returnTo: 'EditSpell', startInAdd: true });
  }

  function handleDeleteEffect(index: number) {
    const item = spell.effects[index];
    let updated;
    if (item.effect.allowMultiple) {
      const sameNameBefore = spell.effects.slice(0, index).filter(e => e.effect.name === item.effect.name).length;
      updated = removeEffectAt(spell, item.effect.name, sameNameBefore);
    } else {
      updated = removeEffect(spell, item.effect.name);
    }
    setSpell(updated);
    writeDraft(updated, undefined);
  }

  function handleDeleteLimitation(name: string) {
    const updated = removeLimitation(spell, name);
    setSpell(updated);
    writeDraft(updated, undefined);
  }

  async function handleSaveConfirm() {
    setSaveModal(false);
    await saveSpell(spell, originalSpell.current);
    writeDraft(spell, undefined);
    navigation.pop();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 48 + insets.bottom }]}>
      <View style={styles.card}>
        {nameEditing ? (
          <TextInput
            style={styles.spellNameInput}
            value={nameInput}
            onChangeText={setNameInput}
            onBlur={handleNameCommit}
            onSubmitEditing={handleNameCommit}
            autoFocus
            selectTextOnFocus
            returnKeyType="done"
            autoCapitalize="characters"
          />
        ) : (
          <TouchableOpacity onPress={() => { setNameInput(spell.name); setNameEditing(true); }} activeOpacity={0.7}>
            <Text style={styles.spellName}>{spell.name.toUpperCase()}</Text>
            <Text style={styles.nameEditHint}>tap to rename</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={() => setBaseModal(true)} activeOpacity={0.7}>
          {spell.baseSpell ? (
            <Text style={styles.baseLine}>Base: {spell.baseSpell.name} — {spell.baseSpell.note} (p.{spell.baseSpell.page}) <Text style={styles.baseEditHint}>[tap to change]</Text></Text>
          ) : (
            <Text style={styles.baseLine}>Base: Scratch-built <Text style={styles.baseEditHint}>[tap to set]</Text></Text>
          )}
        </TouchableOpacity>

        <View style={styles.divider} />

        <StatRow label="Casts" value={String(stats.casts)} />
        <StatRow label="Effect die" value={stats.effectDie} />
        <StatRow label="Range" value={stats.range} />
        <StatRow label="Duration" value={stats.duration} />
        <StatRow label="Targets" value={stats.targets} />
        <StatRow label="Somatics" value={stats.somatics} />

        <View style={styles.divider} />

        {/* Effects section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>Effects</Text>
          <TouchableOpacity style={styles.addBtn} onPress={handleAddEffects} activeOpacity={0.8}>
            <Text style={styles.addBtnCyan}>+ Add Effect</Text>
          </TouchableOpacity>
        </View>

        {summary.effects.length === 0 ? (
          <Text style={styles.emptyNote}>No effects added.</Text>
        ) : (
          summary.effects.map((ae, i) => (
            <View key={`${ae.effect.name}-${i}`} style={styles.lineItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.lineItemCyanName}>
                  {ae.effect.name}{ae.stacks > 1 ? ` ×${ae.stacks}` : ''}
                </Text>
                {!!ae.note && <Text style={styles.lineItemNote}>{ae.note}</Text>}
              </View>
              <Text style={styles.lineItemCost}>+{ae.effect.costPerStack * ae.stacks} pts</Text>
              <TouchableOpacity onPress={() => handleDeleteEffect(i)} style={styles.deleteBtn}>
                <Text style={styles.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <View style={styles.divider} />

        {/* Limitations section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>Limitations</Text>
          <TouchableOpacity style={styles.addBtn} onPress={handleAddLimitations} activeOpacity={0.8}>
            <Text style={styles.addBtnYellow}>+ Add Limitation</Text>
          </TouchableOpacity>
        </View>

        {summary.limitations.length === 0 ? (
          <Text style={styles.emptyNote}>No limitations added.</Text>
        ) : (
          summary.limitations.map((al) => (
            <View key={al.limitation.name} style={styles.lineItem}>
              <LimitationIcon name={al.limitation.name} color={theme.yellow} size={20} />
              <View style={[{ flex: 1 }, { marginLeft: 8 }]}>
                <Text style={styles.lineItemYellowName}>{al.limitation.name}</Text>
                {!!al.note && <Text style={styles.lineItemNote}>{al.note}</Text>}
              </View>
              <Text style={styles.lineItemSave}>−{al.limitation.pointsGained} pts</Text>
              <TouchableOpacity onPress={() => handleDeleteLimitation(al.limitation.name)} style={styles.deleteBtn}>
                <Text style={styles.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <View style={styles.divider} />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Cost</Text>
          <Text style={styles.totalValue}>{summary.cost} hero point{summary.cost !== 1 ? 's' : ''}</Text>
        </View>

        {!summary.isValid && (
          <View style={styles.warnings}>
            {summary.validationErrors.map(err => (
              <Text key={err} style={styles.warningText}>⚠ {err}</Text>
            ))}
          </View>
        )}
      </View>

      {summary.isValid ? (
        <TouchableOpacity style={styles.saveBtn} onPress={() => setSaveModal(true)} activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>Save Spell</Text>
        </TouchableOpacity>
      ) : (
        <Text style={styles.invalidNote}>Fix the warnings above before saving.</Text>
      )}

      <TouchableOpacity style={styles.homeBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
        <Text style={styles.homeBtnText}>← Back</Text>
      </TouchableOpacity>

      {/* Base spell picker modal */}
      <Modal visible={baseModal} transparent animationType="slide">
        <View style={styles.baseModalContainer}>
          <View style={styles.baseModalBox}>
            <Text style={styles.baseModalTitle}>Choose Base Spell</Text>
            <TextInput
              style={styles.baseSearchInput}
              placeholder="Search..."
              placeholderTextColor={theme.textDim}
              value={baseQuery}
              onChangeText={setBaseQuery}
              autoFocus
            />
            <FlatList
              data={filteredBaseSpells}
              keyExtractor={b => b.name}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item: b }) => (
                <TouchableOpacity
                  style={[styles.baseRow, spell.baseSpell?.name === b.name && styles.baseRowSelected]}
                  onPress={() => handleSelectBase(b)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.baseRowName}>{b.name}</Text>
                  <Text style={styles.baseRowNote}>{b.note}</Text>
                  <Text style={styles.baseRowCost}>+{b.cost} pts · p.{b.page}</Text>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.baseSeparator} />}
            />
            <View style={styles.baseActions}>
              <TouchableOpacity style={styles.baseScratchBtn} onPress={() => handleSelectBase(null)} activeOpacity={0.8}>
                <Text style={styles.baseScratchBtnText}>Scratch-built (no base)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.baseCancelBtn} onPress={() => { setBaseModal(false); setBaseQuery(''); }} activeOpacity={0.7}>
                <Text style={styles.baseCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Save confirmation modal */}
      <Modal visible={saveModal} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setSaveModal(false)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={styles.modalWrapper}>
            {(() => {
              const changes = computeChanges(originalSpell.current, spell);
              const hasChanges = changes.effectsAdded.length + changes.effectsRemoved.length +
                changes.limitationsAdded.length + changes.limitationsRemoved.length > 0;
              return (
                <View style={styles.modalBox}>
                  <Text style={styles.modalTitle}>{spell.name.toUpperCase()}</Text>
                  <Text style={styles.modalSub}>Save these changes?</Text>

                  <View style={styles.modalDivider} />

                  {!hasChanges && (
                    <Text style={styles.noChangesText}>No changes made.</Text>
                  )}

                  {changes.effectsAdded.length > 0 && (
                    <>
                      <Text style={styles.modalSectionLabel}>Effects Added</Text>
                      {changes.effectsAdded.map((e, i) => (
                        <View key={`add-${e.name}-${i}`} style={styles.modalRow}>
                          <Text style={styles.modalRowName}>{e.name}{e.stacks > 1 ? ` ×${e.stacks}` : ''}</Text>
                          <Text style={styles.modalRowCyan}>+{e.costPerStack * e.stacks} pts</Text>
                        </View>
                      ))}
                    </>
                  )}

                  {changes.effectsRemoved.length > 0 && (
                    <>
                      <Text style={[styles.modalSectionLabel, { marginTop: changes.effectsAdded.length > 0 ? 10 : 0 }]}>Effects Removed</Text>
                      {changes.effectsRemoved.map((e, i) => (
                        <View key={`rem-${e.name}-${i}`} style={styles.modalRow}>
                          <Text style={[styles.modalRowName, styles.removedText]}>{e.name}{e.stacks > 1 ? ` ×${e.stacks}` : ''}</Text>
                          <Text style={styles.removedCost}>−{e.costPerStack * e.stacks} pts</Text>
                        </View>
                      ))}
                    </>
                  )}

                  {changes.limitationsAdded.length > 0 && (
                    <>
                      <Text style={[styles.modalSectionLabel, { marginTop: 10 }]}>Limitations Added</Text>
                      {changes.limitationsAdded.map((l, i) => (
                        <View key={`ladd-${l.name}-${i}`} style={styles.modalRow}>
                          <Text style={styles.modalRowName}>{l.name}</Text>
                          <Text style={styles.modalRowYellow}>−{l.pointsGained} pts</Text>
                        </View>
                      ))}
                    </>
                  )}

                  {changes.limitationsRemoved.length > 0 && (
                    <>
                      <Text style={[styles.modalSectionLabel, { marginTop: 10 }]}>Limitations Removed</Text>
                      {changes.limitationsRemoved.map((l, i) => (
                        <View key={`lrem-${l.name}-${i}`} style={styles.modalRow}>
                          <Text style={[styles.modalRowName, styles.removedText]}>{l.name}</Text>
                          <Text style={styles.removedCost}>+{l.pointsGained} pts</Text>
                        </View>
                      ))}
                    </>
                  )}

                  <View style={styles.modalDivider} />

                  <View style={styles.modalRow}>
                    <Text style={styles.modalTotalLabel}>Cost Change</Text>
                    <Text style={[styles.modalTotalValue, { color: changes.costDelta > 0 ? theme.cyan : changes.costDelta < 0 ? theme.yellow : theme.text }]}>
                      {changes.costDelta > 0 ? `+${changes.costDelta}` : changes.costDelta === 0 ? '±0' : `${changes.costDelta}`} pts
                    </Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={styles.modalTotalLabel}>New Total</Text>
                    <Text style={styles.modalTotalValue}>{summary.cost} hero point{summary.cost !== 1 ? 's' : ''}</Text>
                  </View>

                  <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveConfirm} activeOpacity={0.8}>
                    <Text style={styles.confirmBtnText}>Confirm Save</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setSaveModal(false)} style={styles.modalCancel}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              );
            })()}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  content: { padding: 20 },
  card: {
    backgroundColor: theme.surface, borderRadius: 10,
    borderWidth: 1, borderColor: theme.border, padding: 20,
  },
  spellName: { color: theme.magenta, fontSize: 26, letterSpacing: 1.5, marginBottom: 2, textAlign: 'center' },
  spellNameInput: {
    color: theme.magenta, fontSize: 26, letterSpacing: 1.5, textAlign: 'center',
    borderBottomWidth: 1, borderBottomColor: theme.magenta, marginBottom: 2,
    fontFamily: 'VT323_400Regular', paddingVertical: 2,
  },
  nameEditHint: { color: theme.textDim, fontSize: 13, textAlign: 'center', marginBottom: 6 },
  baseLine: { color: theme.textDim, fontSize: 15, marginBottom: 4, textAlign: 'center' },
  divider: { height: 1, backgroundColor: theme.border, marginVertical: 14 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  statLabel: { color: theme.textDim, fontSize: 18 },
  statValue: { color: theme.text, fontSize: 18, flex: 1, textAlign: 'right' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionLabel: { color: theme.textDim, fontSize: 15, textTransform: 'uppercase', letterSpacing: 1 },
  addBtn: {
    borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: theme.border,
  },
  addBtnCyan: { color: theme.cyan, fontSize: 17 },
  addBtnYellow: { color: theme.yellow, fontSize: 17 },
  emptyNote: { color: theme.textDim, fontSize: 17, marginBottom: 8 },
  lineItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  lineItemCyanName: { color: theme.cyan, fontSize: 20 },
  lineItemYellowName: { color: theme.yellow, fontSize: 20 },
  lineItemNote: { color: theme.textDim, fontSize: 15, fontStyle: 'italic', marginTop: 1 },
  lineItemCost: { color: theme.cyan, fontSize: 17, marginRight: 4 },
  lineItemSave: { color: theme.yellow, fontSize: 17, marginRight: 4 },
  deleteBtn: { padding: 6 },
  deleteBtnText: { color: theme.danger, fontSize: 20 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: theme.text, fontSize: 20 },
  totalValue: { color: theme.magenta, fontSize: 24 },
  warnings: { marginTop: 12, gap: 6 },
  warningText: { color: theme.danger, fontSize: 17 },
  invalidNote: { color: theme.danger, fontSize: 17, textAlign: 'center', marginTop: 16 },
  saveBtn: { backgroundColor: theme.magenta, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: theme.bg, fontSize: 20 },
  homeBtn: { paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  homeBtnText: { color: theme.textDim, fontSize: 18 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalWrapper: { width: '96%' },
  modalBox: { backgroundColor: theme.surface, borderRadius: 12, padding: 28, borderWidth: 1, borderColor: theme.magenta },
  modalTitle: { color: theme.magenta, fontSize: 26, letterSpacing: 1, marginBottom: 2, textAlign: 'center' },
  modalSub: { color: theme.textDim, fontSize: 18, marginBottom: 8, textAlign: 'center' },
  modalDivider: { height: 1, backgroundColor: theme.border, marginVertical: 12 },
  modalSectionLabel: { color: theme.textDim, fontSize: 15, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  modalRowName: { color: theme.text, fontSize: 20, flex: 1 },
  modalRowCyan: { color: theme.cyan, fontSize: 20 },
  modalRowYellow: { color: theme.yellow, fontSize: 20 },
  modalTotalLabel: { color: theme.text, fontSize: 22 },
  modalTotalValue: { color: theme.magenta, fontSize: 24 },
  confirmBtn: { backgroundColor: theme.magenta, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 16 },
  confirmBtnText: { color: theme.bg, fontSize: 22 },
  modalCancel: { marginTop: 12, alignItems: 'center' },
  modalCancelText: { color: theme.textDim, fontSize: 17 },
  noChangesText: { color: theme.textDim, fontSize: 18, textAlign: 'center', marginBottom: 4 },
  removedText: { color: theme.textDim },
  removedCost: { color: theme.textDim, fontSize: 20 },
  baseEditHint: { color: theme.textDim, fontSize: 13 },
  baseModalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  baseModalBox: { backgroundColor: theme.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderTopWidth: 1, borderColor: theme.magenta, padding: 20, maxHeight: '80%' },
  baseModalTitle: { color: theme.magenta, fontSize: 22, textAlign: 'center', marginBottom: 12 },
  baseSearchInput: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, borderRadius: 8, color: theme.text, fontSize: 18, padding: 12, marginBottom: 12 },
  baseRow: { paddingVertical: 12 },
  baseRowSelected: { opacity: 0.5 },
  baseRowName: { color: theme.text, fontSize: 20 },
  baseRowNote: { color: theme.textDim, fontSize: 15, marginTop: 2 },
  baseRowCost: { color: theme.magenta, fontSize: 15, marginTop: 2 },
  baseSeparator: { height: 1, backgroundColor: theme.border },
  baseActions: { gap: 8, marginTop: 14 },
  baseScratchBtn: { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 14, alignItems: 'center' },
  baseScratchBtnText: { color: theme.textDim, fontSize: 18 },
  baseCancelBtn: { alignItems: 'center', paddingVertical: 10 },
  baseCancelBtnText: { color: theme.textDim, fontSize: 17 },
});
