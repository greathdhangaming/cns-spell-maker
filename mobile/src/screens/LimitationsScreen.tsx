import React, { useState, useEffect, useMemo } from 'react';
import {
  View, TextInput, TouchableOpacity, FlatList, StyleSheet, BackHandler, Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import { writeDraft } from '../spellDraft';
import { RootStackParamList } from '../navigation';
import { SPELL_LIMITATIONS, addLimitation, removeLimitation } from '../spells';
import { Spell, SpellLimitation } from '../spells/types';
import { theme } from '../theme';
import { LimitationIcon } from '../components/icons/LimitationIcons';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Limitations'>;
  route: RouteProp<RootStackParamList, 'Limitations'>;
};

const Separator = () => <View style={styles.separator} />;

export default function LimitationsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const [spell, setSpell] = useState<Spell>(route.params.spell);
  const originalCost = route.params.originalCost;
  const returnTo = route.params.returnTo;

  useEffect(() => {
    writeDraft(spell, originalCost);
  }, [spell]);

  useEffect(() => {
    const total = spell.limitations.reduce((sum, l) => sum + l.limitation.pointsGained, 0);
    navigation.setOptions({ title: total > 0 ? `Limitations  −${total}` : 'Limitations' });
  }, [spell.limitations]);
  const [view, setView] = useState<'menu' | 'add'>(route.params.startInAdd ? 'add' : 'menu');
  const [query, setQuery] = useState('');
  const [detailModal, setDetailModal] = useState<SpellLimitation | null>(null);
  const [noteModal, setNoteModal] = useState<SpellLimitation | null>(null);
  const [noteInput, setNoteInput] = useState('');

  function goBack() {
    navigation.pop();
  }

  useEffect(() => {
    if (view === 'add') {
      navigation.setOptions({ headerBackVisible: false, headerLeft: () => null });
    } else {
      navigation.setOptions({
        headerBackVisible: false,
        headerLeft: () => (
          <TouchableOpacity onPress={goBack} style={{ marginLeft: 4 }}>
            <Text style={{ color: theme.accent, fontSize: 24 }}>‹ {returnTo === 'EditSpell' ? 'Edit Spell' : 'Effects'}</Text>
          </TouchableOpacity>
        ),
      });
    }
  }, [view]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (view === 'add') {
        if (returnTo === 'EditSpell') {
          handleDone();
        } else {
          setView('menu');
          setQuery('');
        }
      } else {
        goBack();
      }
      return true;
    });
    return () => sub.remove();
  }, [view, spell]);

  const filtered = useMemo(() => {
    const existing = new Set(spell.limitations.map(l => l.limitation.name));
    const q = query.toLowerCase();
    return SPELL_LIMITATIONS.filter(l =>
      !existing.has(l.name) && (
        l.name.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q)
      )
    );
  }, [spell.limitations, query]);

  function handleDone() {
    if (returnTo === 'EditSpell') {
      writeDraft(spell, originalCost);
      navigation.goBack();
    } else {
      navigation.navigate('SpellCard', { spell });
    }
  }

  if (view === 'add') {
    return (
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <Text style={styles.heading}>Add a Limitation</Text>
        {SPELL_LIMITATIONS.length === spell.limitations.length ? (
          <Text style={styles.emptyNote}>No more limitations available.</Text>
        ) : (
          <>
            <TextInput
              style={styles.searchInput}
              placeholder="Search limitations..."
              placeholderTextColor={theme.textDim}
              value={query}
              onChangeText={setQuery}
              autoFocus
            />
            <FlatList
              data={filtered}
              keyExtractor={l => l.name}
              renderItem={({ item: l }) => (
                <TouchableOpacity
                  style={styles.limitRow}
                  onPress={() => setDetailModal(l)}
                  activeOpacity={0.7}
                >
                  <View style={styles.limitRowTop}>
                    <LimitationIcon name={l.name} color={theme.yellow} size={20}/>
                    <Text style={[styles.limitName, { marginLeft: 8 }]}>{l.name}</Text>
                  </View>
                  <Text style={styles.limitPage}>−{l.pointsGained} pts · p.{l.page}</Text>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={Separator}
              keyboardShouldPersistTaps="handled"
            />
          </>
        )}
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
              {detailModal && (
                <>
                  <Text style={styles.modalTitle}>{detailModal.name}  <Text style={{ fontSize: 17 }}>−{detailModal.pointsGained}</Text></Text>
                  <Text style={styles.detailDesc}>{detailModal.description}</Text>
                  <View style={styles.detailMeta}>
                    <Text style={styles.detailMetaItem}>p.{detailModal.page}</Text>
                    <Text style={styles.detailMetaItem}>−{detailModal.pointsGained} pts</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.detailAddBtn}
                    onPress={() => {
                      setDetailModal(null);
                      if (detailModal.requiresNote) {
                        setNoteInput('');
                        setNoteModal(detailModal);
                      } else {
                        setSpell(addLimitation(spell, detailModal));
                        setQuery('');
                        if (returnTo !== 'EditSpell') setView('menu');
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.detailAddBtnText}>Add Limitation</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setDetailModal(null)} style={styles.modalCancel}>
                    <Text style={styles.modalCancelText}>Close</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <Modal visible={!!noteModal} transparent animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setNoteModal(null)}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>{noteModal?.name}</Text>
              <Text style={styles.detailDesc}>{noteModal?.notePrompt}</Text>
              <TextInput
                style={styles.noteInput}
                placeholder="Enter details..."
                placeholderTextColor={theme.textDim}
                value={noteInput}
                onChangeText={setNoteInput}
                autoFocus
              />
              <TouchableOpacity
                style={styles.detailAddBtn}
                onPress={() => {
                  if (!noteModal) return;
                  setSpell(addLimitation(spell, noteModal, noteInput.trim() || undefined));
                  setNoteModal(null);
                  setQuery('');
                  if (returnTo !== 'EditSpell') setView('menu');
                }}
                activeOpacity={0.8}
              >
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

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {spell.limitations.length === 0 ? (
        <Text style={styles.emptyNote}>No limitations added.</Text>
      ) : (
        <FlatList
          data={spell.limitations}
          keyExtractor={l => l.limitation.name}
          style={styles.limitList}
          renderItem={({ item }) => (
            <View style={styles.appliedRow}>
              <LimitationIcon name={item.limitation.name} color={theme.yellow} size={22}/>
              <TouchableOpacity style={[styles.appliedLeft, { marginLeft: 10 }]} onPress={() => setDetailModal(item.limitation)} activeOpacity={0.7}>
                <Text style={styles.appliedName}>{item.limitation.name}</Text>
                {!!item.note && <Text style={styles.appliedNote}>{item.note}</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setSpell(removeLimitation(spell, item.limitation.name))} style={styles.removeBtn}>
                <Text style={styles.removeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
          ItemSeparatorComponent={Separator}
        />
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.addBtn} onPress={() => setView('add')} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ Add Limitation</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.doneBtn} onPress={handleDone} activeOpacity={0.8}>
          <Text style={styles.doneBtnText}>{returnTo === 'EditSpell' ? 'Done' : 'Done → Review Spell'}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={!!detailModal} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDetailModal(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
          <View style={styles.modalBox}>
            {detailModal && (
              <>
                <Text style={styles.modalTitle}>{detailModal.name}  <Text style={{ fontSize: 17 }}>−{detailModal.pointsGained}</Text></Text>
                <Text style={styles.detailDesc}>{detailModal.description}</Text>
                <View style={styles.detailMeta}>
                  <Text style={styles.detailMetaItem}>p.{detailModal.page}</Text>
                </View>
                <TouchableOpacity onPress={() => setDetailModal(null)} style={styles.modalCancel}>
                  <Text style={styles.modalCancelText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg, paddingHorizontal: 20, paddingTop: 16 },
  heading: { color: theme.magenta, fontSize: 22, marginBottom: 12, textAlign: 'center' },
  emptyNote: { color: theme.textDim, fontSize: 18, marginBottom: 16 },
  limitList: { flex: 1, marginBottom: 12 },
  appliedRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  appliedLeft: { flex: 1 },
  appliedName: { color: theme.yellow, fontSize: 20 },
  removeBtn: { padding: 8 },
  removeBtnText: { color: theme.danger, fontSize: 20 },
  actions: { gap: 10, paddingBottom: 24 },
  addBtn: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.yellow,
    borderRadius: 8, padding: 14, alignItems: 'center',
  },
  addBtnText: { color: theme.yellow, fontSize: 20 },
  doneBtn: { backgroundColor: theme.magenta, borderRadius: 8, padding: 16, alignItems: 'center' },
  doneBtnText: { color: theme.bg, fontSize: 20 },
  separator: { height: 1, backgroundColor: theme.border },
  searchInput: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    borderRadius: 8, color: theme.text, fontSize: 18, padding: 12, marginBottom: 12,
  },
  limitRow: { paddingVertical: 14 },
  limitRowTop: { flexDirection: 'row', justifyContent: 'space-between' },
  limitName: { color: theme.yellow, fontSize: 20, flex: 1 },
  limitGain: { color: theme.yellow, fontSize: 17 },
  limitDesc: { color: theme.textDim, fontSize: 15, marginTop: 3 },
  limitPage: { color: theme.textDim, fontSize: 15, marginTop: 3 },
  backBtn: { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 10 },
  backBtnText: { color: theme.text, fontSize: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { backgroundColor: theme.surface, borderRadius: 12, padding: 24, width: '85%', borderWidth: 1, borderColor: theme.yellow },
  modalTitle: { color: theme.yellow, fontSize: 22, marginBottom: 8, textAlign: 'center' },
  detailDesc: { color: theme.text, fontSize: 18, lineHeight: 24, marginBottom: 12 },
  detailMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  detailMetaItem: { color: theme.textDim, fontSize: 15, backgroundColor: theme.card, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  detailAddBtn: { backgroundColor: theme.yellow, borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 4 },
  detailAddBtnText: { color: theme.bg, fontSize: 20 },
  modalCancel: { marginTop: 12, alignItems: 'center' },
  modalCancelText: { color: theme.textDim, fontSize: 17 },
  appliedNote: { color: theme.textDim, fontSize: 15, fontStyle: 'italic', marginTop: 1 },
  noteInput: {
    backgroundColor: theme.card, borderWidth: 1, borderColor: theme.yellow,
    borderRadius: 8, color: theme.text, fontSize: 18, padding: 12, marginBottom: 12,
  },
});
