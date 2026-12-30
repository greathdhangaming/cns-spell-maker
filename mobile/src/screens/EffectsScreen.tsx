import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, TextInput, TouchableOpacity, FlatList,
  StyleSheet, Modal, BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { writeDraft, readDraft } from '../spellDraft';
import { SPELL_EFFECTS, addEffect, removeEffect, removeEffectAt } from '../spells';
import { Spell, SpellEffect } from '../spells/types';
import { theme } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Effects'>;
  route: RouteProp<RootStackParamList, 'Effects'>;
};

const Separator = () => <View style={styles.separator} />;

export default function EffectsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const [spell, setSpell] = useState<Spell>(() => {
    writeDraft(null); // clear any stale draft from previous edit session
    return route.params.spell;
  });
  const originalCost = route.params.originalCost;
  const returnTo = route.params.returnTo;

  useEffect(() => {
    writeDraft(spell, originalCost);
  }, [spell]);

  useEffect(() => {
    const total = spell.effects.reduce((sum, e) => sum + e.effect.costPerStack * e.stacks, 0);
    navigation.setOptions({ title: total > 0 ? `Effects  +${total}` : 'Effects' });
  }, [spell.effects]);

  useFocusEffect(
    useCallback(() => {
      const { spell: s } = readDraft();
      if (s) setSpell(s);
    }, [])
  );
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'menu' | 'add'>(route.params.startInAdd ? 'add' : 'menu');

  useEffect(() => {
    navigation.setOptions({ headerBackVisible: view !== 'add' });
    if (view !== 'add') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (returnTo === 'EditSpell') {
        handleDone();
      } else {
        setQuery('');
        setView('menu');
      }
      return true;
    });
    return () => sub.remove();
  }, [view, spell]);
  const [stackModal, setStackModal] = useState<{ effect: SpellEffect; remaining: number } | null>(null);
  const [detailModal, setDetailModal] = useState<SpellEffect | null>(null);
  const [noteModal, setNoteModal] = useState<{ effect: SpellEffect; stacks: number } | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [optionModal, setOptionModal] = useState<{ effect: SpellEffect; stacks: number } | null>(null);

  const filteredEffects = useMemo(() => {
    const q = query.toLowerCase();
    return SPELL_EFFECTS.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q)
    );
  }, [query]);

  function handleAddEffect(effect: SpellEffect, stacks?: number) {
    const count = effect.allowMultiple
      ? spell.effects.filter(e => e.effect.name === effect.name).length
      : (spell.effects.find(e => e.effect.name === effect.name)?.stacks ?? 0);
    const remaining = effect.maxStacks - count;
    if (remaining <= 0) return;
    const resolvedStacks = stacks ?? 1;
    if (!stacks && !effect.allowMultiple && remaining > 1) {
      setStackModal({ effect, remaining });
      return;
    }
    if (effect.noteOptions) {
      setOptionModal({ effect, stacks: resolvedStacks });
    } else if (effect.requiresNote) {
      setNoteInput('');
      setNoteModal({ effect, stacks: resolvedStacks });
    } else {
      setSpell(addEffect(spell, effect, resolvedStacks));
      if (returnTo !== 'EditSpell') setView('menu');
    }
  }

  function handleOptionSelect(option: string, count = 1) {
    if (!optionModal) return;
    if (option === 'Other') {
      setOptionModal(null);
      setNoteInput('');
      setNoteModal({ effect: optionModal.effect, stacks: 1 });
    } else {
      let s = spell;
      for (let i = 0; i < count; i++) s = addEffect(s, optionModal.effect, 1, option);
      setSpell(s);
      setOptionModal(null);
      if (returnTo !== 'EditSpell') setView('menu');
    }
  }

  function handleStackSelect(stacks: number) {
    if (!stackModal) return;
    const effect = stackModal.effect;
    setStackModal(null);
    if (effect.requiresNote) {
      setNoteInput('');
      setNoteModal({ effect, stacks });
    } else {
      setSpell(addEffect(spell, effect, stacks));
      setView('menu');
    }
  }

  function handleNoteConfirm() {
    if (!noteModal) return;
    setSpell(addEffect(spell, noteModal.effect, noteModal.stacks, noteInput.trim() || undefined));
    setNoteModal(null);
    if (returnTo !== 'EditSpell') setView('menu');
  }

  function handleDone() {
    if (returnTo === 'EditSpell') {
      writeDraft(spell, originalCost);
      navigation.goBack();
    } else {
      navigation.navigate('Limitations', { spell, originalCost });
    }
  }

  if (view === 'add') {
    return (
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <Text style={styles.heading}>Add an Effect</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search effects..."
          placeholderTextColor={theme.textDim}
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
        <FlatList
          data={filteredEffects}
          keyExtractor={e => e.name}
          renderItem={({ item: e }) => {
            const count = e.allowMultiple
              ? spell.effects.filter(a => a.effect.name === e.name).length
              : (spell.effects.find(a => a.effect.name === e.name)?.stacks ?? 0);
            const currentStacks = count;
            const remaining = e.maxStacks - count;
            const atMax = remaining <= 0;
            return (
              <TouchableOpacity
                style={[styles.effectRow, atMax && styles.effectRowDisabled]}
                onPress={() => setDetailModal(e)}
                activeOpacity={0.7}
              >
                <View style={styles.effectRowTop}>
                  <Text style={[styles.effectName, atMax && styles.dimText]}>
                    {e.name}{'  '}<Text style={styles.effectMax}>{atMax ? '(max)' : `×${e.maxStacks}`}</Text>
                  </Text>
                </View>
                <Text style={styles.effectMeta}>
                  +{e.costPerStack} pts/stack · p.{e.page}{currentStacks > 0 && !atMax ? ` · ${currentStacks} added` : ''}
                </Text>
              </TouchableOpacity>
            );
          }}
          ItemSeparatorComponent={Separator}
          keyboardShouldPersistTaps="handled"
        />
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => returnTo === 'EditSpell' ? handleDone() : (setQuery(''), setView('menu'))}
          activeOpacity={0.7}
        >
          <Text style={styles.backBtnText}>{returnTo === 'EditSpell' ? '← Done' : '← Back'}</Text>
        </TouchableOpacity>

        <Modal visible={!!detailModal} transparent animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDetailModal(null)}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.modalBox}>
              {detailModal && (() => {
                const detailCount = detailModal.allowMultiple
                  ? spell.effects.filter(a => a.effect.name === detailModal.name).length
                  : (spell.effects.find(a => a.effect.name === detailModal.name)?.stacks ?? 0);
                const remaining = detailModal.maxStacks - detailCount;
                const atMax = remaining <= 0;
                return (
                  <>
                    <Text style={styles.modalTitle}>{detailModal.name}  <Text style={{ fontSize: 17 }}>+{detailModal.costPerStack}</Text></Text>
                    <Text style={styles.detailDesc}>{detailModal.description}</Text>
                    <View style={styles.detailMeta}>
                      <Text style={styles.detailMetaItem}>Group {detailModal.group}</Text>
                      <Text style={styles.detailMetaItem}>p.{detailModal.page}</Text>
                      <Text style={styles.detailMetaItem}>+{detailModal.costPerStack} pts/stack</Text>
                      <Text style={styles.detailMetaItem}>max {detailModal.maxStacks} stack{detailModal.maxStacks !== 1 ? 's' : ''}</Text>
                    </View>
                    {!atMax && (
                      <View style={styles.addBtnRow}>
                        {Array.from({ length: Math.min(remaining, detailModal.allowMultiple ? 1 : 3) }, (_, i) => detailCount + i + 1).map(target => (
                          <TouchableOpacity
                            key={target}
                            style={[styles.detailAddBtn, { flex: 1 }]}
                            onPress={() => { setDetailModal(null); handleAddEffect(detailModal, target - detailCount); }}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.detailAddBtnText}>{target === 1 ? 'Add' : `×${target}`}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                    {atMax && <Text style={styles.atMaxNote}>Already at max stacks.</Text>}
                    <TouchableOpacity onPress={() => setDetailModal(null)} style={styles.modalCancel}>
                      <Text style={styles.modalCancelText}>Close</Text>
                    </TouchableOpacity>
                  </>
                );
              })()}
            </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <Modal visible={!!stackModal} transparent animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setStackModal(null)}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>How many stacks?</Text>
              <Text style={styles.modalSub}>{stackModal?.effect.name} · {stackModal?.remaining} available</Text>
              <View style={styles.stackGrid}>
                {Array.from({ length: stackModal?.remaining ?? 0 }, (_, i) => i + 1).map(n => (
                  <TouchableOpacity key={n} style={styles.stackBtn} onPress={() => handleStackSelect(n)} activeOpacity={0.7}>
                    <Text style={styles.stackBtnText}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity onPress={() => setStackModal(null)} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <Modal visible={!!optionModal} transparent animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setOptionModal(null)}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>{optionModal?.effect.name}</Text>
              <Text style={styles.modalSub}>{optionModal?.effect.notePrompt}</Text>
              <View style={styles.optionList}>
                {optionModal?.effect.noteOptions?.map(opt => {
                  const isOther = opt === 'Other';
                  const currentCount = spell.effects.filter(e => e.effect.name === optionModal.effect.name).length;
                  const remaining = optionModal.effect.maxStacks - currentCount;
                  const maxBtns = isOther ? 1 : Math.min(remaining, 3);
                  return (
                    <View key={opt} style={styles.optionRow}>
                      <Text style={styles.optionLabel}>{opt}</Text>
                      <View style={styles.optionBtns}>
                        {Array.from({ length: maxBtns }, (_, i) => i + 1).map(n => (
                          <TouchableOpacity
                            key={n}
                            style={styles.optionBtn}
                            onPress={() => handleOptionSelect(opt, n)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.optionBtnText}>{n > 1 ? `×${n}` : 'Add'}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  );
                })}
              </View>
              <TouchableOpacity onPress={() => setOptionModal(null)} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <Modal visible={!!noteModal} transparent animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setNoteModal(null)}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>{noteModal?.effect.name}</Text>
              <Text style={styles.modalSub}>{noteModal?.effect.notePrompt}</Text>
              <TextInput
                style={styles.noteInput}
                placeholder="Enter details..."
                placeholderTextColor={theme.textDim}
                value={noteInput}
                onChangeText={setNoteInput}
                autoFocus
              />
              <TouchableOpacity style={styles.detailAddBtn} onPress={handleNoteConfirm} activeOpacity={0.8}>
                <Text style={styles.detailAddBtnText}>Confirm</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setNoteModal(null)} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </View>
    );
  }

  // menu view
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {spell.effects.length === 0 ? (
        <Text style={styles.emptyNote}>No effects added yet.</Text>
      ) : (
        <FlatList
          data={spell.effects}
          keyExtractor={(e, i) => `${e.effect.name}-${i}`}
          style={styles.effectList}
          renderItem={({ item, index }) => (
            <View style={styles.appliedRow}>
              <TouchableOpacity style={styles.appliedLeft} onPress={() => setDetailModal(item.effect)} activeOpacity={0.7}>
                <Text style={styles.appliedName}>
                  {item.effect.name}{!item.effect.allowMultiple && item.stacks > 1 ? ` ×${item.stacks}` : ''}
                </Text>
                {!!item.note && <Text style={styles.appliedNote}>{item.note}</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (item.effect.allowMultiple) {
                    const sameNameBefore = spell.effects.slice(0, index).filter(e => e.effect.name === item.effect.name).length;
                    setSpell(removeEffectAt(spell, item.effect.name, sameNameBefore));
                  } else {
                    setSpell(removeEffect(spell, item.effect.name));
                  }
                }}
                style={styles.removeBtn}
              >
                <Text style={styles.removeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
          ItemSeparatorComponent={Separator}
        />
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.addBtn} onPress={() => setView('add')} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ Add Effect</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.doneBtn} onPress={handleDone} activeOpacity={0.8}>
          <Text style={styles.doneBtnText}>{returnTo === 'EditSpell' ? 'Done' : 'Done → Limitations'}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={!!detailModal} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDetailModal(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
          <View style={styles.modalBox}>
            {detailModal && (() => {
              const detailCount = detailModal.allowMultiple
                ? spell.effects.filter(a => a.effect.name === detailModal.name).length
                : (spell.effects.find(a => a.effect.name === detailModal.name)?.stacks ?? 0);
              const remaining = detailModal.maxStacks - detailCount;
              const atMax = remaining <= 0;
              return (
                <>
                  <Text style={styles.modalTitle}>{detailModal.name}  <Text style={{ fontSize: 17 }}>+{detailModal.costPerStack}</Text></Text>
                  <Text style={styles.detailDesc}>{detailModal.description}</Text>
                  <View style={styles.detailMeta}>
                    <Text style={styles.detailMetaItem}>p.{detailModal.page}</Text>
                    <Text style={styles.detailMetaItem}>max {detailModal.maxStacks} stack{detailModal.maxStacks !== 1 ? 's' : ''}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setDetailModal(null)} style={styles.modalCancel}>
                    <Text style={styles.modalCancelText}>Close</Text>
                  </TouchableOpacity>
                </>
              );
            })()}
          </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 0 },
  heading: { color: theme.magenta, fontSize: 22, marginBottom: 12, textAlign: 'center' },
  emptyNote: { color: theme.textDim, fontSize: 18, marginBottom: 16 },
  effectList: { flex: 1, marginBottom: 12 },
  appliedRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  appliedLeft: { flex: 1 },
  appliedName: { color: theme.cyan, fontSize: 20 },
  removeBtn: { padding: 8 },
  removeBtnText: { color: theme.danger, fontSize: 20 },
  actions: { gap: 10, paddingBottom: 24 },
  addBtn: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.cyan,
    borderRadius: 8, padding: 14, alignItems: 'center',
  },
  addBtnText: { color: theme.cyan, fontSize: 20 },
  doneBtn: { backgroundColor: theme.magenta, borderRadius: 8, padding: 16, alignItems: 'center' },
  doneBtnText: { color: theme.bg, fontSize: 20 },
  separator: { height: 1, backgroundColor: theme.border },
  searchInput: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    borderRadius: 8, color: theme.text, fontSize: 18, padding: 12, marginBottom: 12,
  },
  effectRow: { paddingVertical: 14 },
  effectRowDisabled: { opacity: 0.4 },
  effectRowTop: { flexDirection: 'row', justifyContent: 'space-between' },
  effectName: { color: theme.cyan, fontSize: 20, flex: 1 },
  effectMax: { color: theme.textDim, fontSize: 15 },
  effectCost: { color: theme.cyan, fontSize: 17 },
  effectDesc: { color: theme.textDim, fontSize: 15, marginTop: 4 },
  effectMeta: { color: theme.textDim, fontSize: 15, marginTop: 3 },
  dimText: { color: theme.textDim },
  backBtn: { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 10 },
  backBtnText: { color: theme.text, fontSize: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { backgroundColor: theme.surface, borderRadius: 12, padding: 24, width: '85%', borderWidth: 1, borderColor: theme.cyan },
  modalTitle: { color: theme.cyan, fontSize: 22, marginBottom: 4, textAlign: 'center' },
  modalSub: { color: theme.textDim, fontSize: 17, marginBottom: 16, textAlign: 'center' },
  stackGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stackBtn: {
    backgroundColor: theme.card, borderWidth: 1, borderColor: theme.cyan,
    borderRadius: 8, width: 52, height: 52, justifyContent: 'center', alignItems: 'center',
  },
  stackBtnText: { color: theme.cyan, fontSize: 24 },
  modalCancel: { marginTop: 16, alignItems: 'center' },
  modalCancelText: { color: theme.textDim, fontSize: 17 },
  detailDesc: { color: theme.text, fontSize: 18, lineHeight: 24, marginBottom: 12 },
  detailMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  detailMetaItem: {
    color: theme.textDim, fontSize: 15,
    backgroundColor: theme.card, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3,
  },
  addBtnRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  detailAddBtn: { backgroundColor: theme.cyan, borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 4 },
  detailAddBtnText: { color: theme.bg, fontSize: 20 },
  atMaxNote: { color: theme.danger, fontSize: 17, textAlign: 'center', marginBottom: 8 },
  appliedNote: { color: theme.textDim, fontSize: 15, fontStyle: 'italic', marginTop: 1 },
  noteInput: {
    backgroundColor: theme.card, borderWidth: 1, borderColor: theme.cyan,
    borderRadius: 8, color: theme.text, fontSize: 18, padding: 12, marginBottom: 12,
  },
  optionList: { gap: 10, marginBottom: 8 },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionLabel: { color: theme.text, fontSize: 20, flex: 1 },
  optionBtns: { flexDirection: 'row', gap: 6 },
  optionBtn: {
    backgroundColor: theme.card, borderWidth: 1, borderColor: theme.cyan,
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center',
  },
  optionBtnText: { color: theme.cyan, fontSize: 18 },
});
