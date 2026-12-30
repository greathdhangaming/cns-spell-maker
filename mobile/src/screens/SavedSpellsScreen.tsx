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
  const [deleteTarget, setDeleteTarget] = useState<Spell | null>(null);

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

  async function confirmDelete() {
    if (!deleteTarget) return;
    await deleteSpell(deleteTarget);
    setSpells(await loadSpells());
    setDeleteTarget(null);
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
                  style={styles.deleteBtn}
                  onPress={() => setDeleteTarget(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dupeBtn}
                  onPress={() => handleDuplicate(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.dupeBtnText}>Dupe</Text>
                </TouchableOpacity>

              </TouchableOpacity>
            )}
            ItemSeparatorComponent={Separator}
            keyboardShouldPersistTaps="handled"
          />
        </>
      )}

      <Modal visible={!!deleteTarget} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDeleteTarget(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={styles.modalWrapper}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Delete Spell?</Text>
              <Text style={styles.modalBody}>{deleteTarget?.name}</Text>
              <TouchableOpacity style={styles.confirmBtn} onPress={confirmDelete} activeOpacity={0.8}>
                <Text style={styles.confirmBtnText}>Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setDeleteTarget(null)}>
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
  deleteBtn: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.danger,
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 7, marginRight: 8,
  },
  deleteBtnText: { color: theme.danger, fontSize: 17 },
  dupeBtn: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.textDim,
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 7, marginRight: 8,
  },
  dupeBtnText: { color: theme.textDim, fontSize: 17 },
  separator: { height: 1, backgroundColor: theme.border },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalWrapper: { width: '85%' },
  modalBox: {
    backgroundColor: theme.surface, borderRadius: 12, padding: 24,
    borderWidth: 1, borderColor: theme.magenta,
  },
  modalTitle: { color: theme.danger, fontSize: 22, marginBottom: 10, textAlign: 'center' },
  modalBody: { color: theme.text, fontSize: 20, textAlign: 'center', marginBottom: 16 },
  confirmBtn: { backgroundColor: theme.magenta, borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 4 },
  confirmBtnText: { color: theme.bg, fontSize: 20 },
  cancelBtn: { alignItems: 'center', paddingVertical: 10 },
  cancelBtnText: { color: theme.textDim, fontSize: 17 },
});
