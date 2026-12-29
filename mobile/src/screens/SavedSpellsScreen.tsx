import React, { useState, useCallback } from 'react';
import {
  View, TouchableOpacity, FlatList, StyleSheet, TextInput, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { loadSpells, saveSpell, deleteSpell } from '../storage';
import { calculateCost } from '../spells';
import { Spell } from '../spells/types';
import { theme } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'SavedSpells'>;
};

const Separator = () => <View style={styles.separator} />;

export default function SavedSpellsScreen({ navigation }: Props) {
  const [spells, setSpells] = useState<Spell[]>([]);
  const [query, setQuery] = useState('');
  const [renameTarget, setRenameTarget] = useState<Spell | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [renameError, setRenameError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadSpells().then(setSpells);
    }, [])
  );

  const filtered = spells.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase())
  );

  function handleView(spell: Spell) {
    navigation.navigate('SpellCard', { spell, readOnly: true });
  }

  async function handleDuplicate(spell: Spell) {
    const baseName = spell.name.replace(/ \(\d+\)$/, '');
    const taken = new Set(spells.map(s => s.name));
    let n = 2;
    while (taken.has(`${baseName} (${n})`)) n++;
    const copy = { ...spell, name: `${baseName} (${n})` };
    await saveSpell(copy);
    setSpells(await loadSpells());
  }

  function handleEdit(spell: Spell) {
    navigation.navigate('Effects', {
      spell,
      originalCost: calculateCost(spell),
    });
  }

  function openRename(spell: Spell) {
    setRenameTarget(spell);
    setRenameInput(spell.name);
    setRenameError('');
  }

  async function confirmRename() {
    if (!renameTarget) return;
    const newName = renameInput.trim();
    if (!newName) { setRenameError('Name cannot be empty.'); return; }
    if (newName !== renameTarget.name && spells.some(s => s.name === newName)) {
      setRenameError('A spell with that name already exists.');
      return;
    }
    const renamed = { ...renameTarget, name: newName };
    await deleteSpell(renameTarget);
    await saveSpell(renamed);
    setSpells(await loadSpells());
    setRenameTarget(null);
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Text style={styles.heading}>Saved Spells</Text>

      {spells.length === 0 ? (
        <Text style={styles.emptyNote}>No saved spells found.</Text>
      ) : (
        <>
          <TextInput
            style={styles.searchInput}
            placeholder="Search spells..."
            placeholderTextColor={theme.textDim}
            value={query}
            onChangeText={setQuery}
          />
          <FlatList
            data={filtered}
            keyExtractor={s => s.name}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.spellRow} onPress={() => handleView(item)} activeOpacity={0.7}>
                <View style={styles.spellInfo}>
                  <Text style={styles.spellName}>{item.name}</Text>
                  <View style={styles.spellMeta}>
                    <Text style={styles.spellCost}>{calculateCost(item)} pts</Text>
                    {item.baseSpell && <Text style={styles.spellBase}>{item.baseSpell.name}</Text>}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.renameBtn}
                  onPress={() => openRename(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.renameBtnText}>Rename</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dupeBtn}
                  onPress={() => handleDuplicate(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.dupeBtnText}>Dupe</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => handleEdit(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={Separator}
            keyboardShouldPersistTaps="handled"
          />
        </>
      )}

      <Modal visible={!!renameTarget} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setRenameTarget(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={styles.modalWrapper}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Rename Spell</Text>
              <TextInput
                style={[styles.modalInput, !!renameError && styles.modalInputError]}
                value={renameInput}
                onChangeText={v => { setRenameInput(v); setRenameError(''); }}
                onSubmitEditing={confirmRename}
                autoFocus
                selectTextOnFocus
              />
              {!!renameError && <Text style={styles.modalError}>{renameError}</Text>}
              <TouchableOpacity style={styles.confirmBtn} onPress={confirmRename} activeOpacity={0.8}>
                <Text style={styles.confirmBtnText}>Confirm</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setRenameTarget(null)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg, paddingHorizontal: 20, paddingTop: 24 },
  heading: { color: theme.accent, fontSize: 24, marginBottom: 20, textAlign: 'center' },
  emptyNote: { color: theme.textDim, fontSize: 18 },
  searchInput: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    borderRadius: 8, color: theme.text, fontSize: 18, padding: 12, marginBottom: 12,
  },
  spellRow: { paddingVertical: 16, flexDirection: 'row', alignItems: 'center' },
  spellInfo: { flex: 1 },
  spellName: { color: theme.text, fontSize: 20 },
  spellMeta: { flexDirection: 'row', gap: 12, marginTop: 4 },
  spellCost: { color: theme.accent, fontSize: 17 },
  spellBase: { color: theme.textDim, fontSize: 17 },
  renameBtn: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.textDim,
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 7, marginRight: 8,
  },
  renameBtnText: { color: theme.textDim, fontSize: 17 },
  dupeBtn: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.textDim,
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 7, marginRight: 8,
  },
  dupeBtnText: { color: theme.textDim, fontSize: 17 },
  editBtn: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.cyan,
    borderRadius: 6, paddingHorizontal: 14, paddingVertical: 7,
  },
  editBtnText: { color: theme.cyan, fontSize: 17 },
  separator: { height: 1, backgroundColor: theme.border },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalWrapper: { width: '85%' },
  modalBox: {
    backgroundColor: theme.surface, borderRadius: 12, padding: 24,
    borderWidth: 1, borderColor: theme.magenta,
  },
  modalTitle: { color: theme.magenta, fontSize: 22, marginBottom: 16, textAlign: 'center' },
  modalInput: {
    backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border,
    borderRadius: 8, color: theme.text, fontSize: 20, padding: 12, marginBottom: 8,
  },
  modalInputError: { borderColor: theme.danger },
  modalError: { color: theme.danger, fontSize: 15, marginBottom: 8 },
  confirmBtn: { backgroundColor: theme.magenta, borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 4 },
  confirmBtnText: { color: theme.bg, fontSize: 20 },
  cancelBtn: { alignItems: 'center', paddingVertical: 10 },
  cancelBtnText: { color: theme.textDim, fontSize: 17 },
});
