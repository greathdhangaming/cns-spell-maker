import React, { useState, useMemo } from 'react';
import {
  View, TouchableOpacity, FlatList, StyleSheet, TextInput, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { SPELL_EFFECTS, SPELL_LIMITATIONS } from '../spells';
import { SpellEffect, SpellLimitation } from '../spells/types';
import { LimitationIcon } from '../components/icons/LimitationIcons';
import { theme } from '../theme';

type DetailModal =
  | { kind: 'effect'; item: SpellEffect }
  | { kind: 'limitation'; item: SpellLimitation }
  | null;

type ListItem =
  | { kind: 'effect'; item: SpellEffect }
  | { kind: 'limitation'; item: SpellLimitation };

const Separator = () => <View style={styles.sep} />;

export default function DictionaryScreen() {
  const [showEffects, setShowEffects] = useState(true);
  const [showLimitations, setShowLimitations] = useState(true);
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<DetailModal>(null);

  const combined = useMemo<ListItem[]>(() => {
    const q = query.toLowerCase();
    return [
      ...(showEffects
        ? SPELL_EFFECTS
            .filter(e => e.name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q))
            .map(e => ({ kind: 'effect' as const, item: e }))
        : []),
      ...(showLimitations
        ? SPELL_LIMITATIONS
            .filter(l => l.name.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))
            .map(l => ({ kind: 'limitation' as const, item: l }))
        : []),
    ].sort((a, b) => a.item.name.localeCompare(b.item.name));
  }, [query, showEffects, showLimitations]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Filter buttons */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, showEffects && styles.tabActive]}
          onPress={() => setShowEffects(v => !v)}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, showEffects && styles.tabTextActive]}>Effects</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, showLimitations && styles.tabActiveYellow]}
          onPress={() => setShowLimitations(v => !v)}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, showLimitations && styles.tabTextActiveYellow]}>Limitations</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <TextInput
        style={styles.search}
        placeholder="Search..."
        placeholderTextColor={theme.textDim}
        value={query}
        onChangeText={setQuery}
      />

      {/* Combined list */}
      <FlatList
        data={combined}
        keyExtractor={row => `${row.kind}-${row.item.name}`}
        renderItem={({ item: row }) =>
          row.kind === 'effect' ? (
            <TouchableOpacity style={styles.row} onPress={() => setDetail({ kind: 'effect', item: row.item })} activeOpacity={0.7}>
              <View style={styles.rowMain}>
                <Text style={styles.effectName}>{row.item.name}</Text>
                <Text style={styles.rowCost}>+{row.item.costPerStack} pts</Text>
                <Text style={[styles.rowMeta, styles.rowMetaInline]}>p.{row.item.page}</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.row} onPress={() => setDetail({ kind: 'limitation', item: row.item })} activeOpacity={0.7}>
              <View style={styles.rowMain}>
                <LimitationIcon name={row.item.name} color={theme.yellow} size={20}/>
                <Text style={[styles.limitName, { marginLeft: 8 }]}>{row.item.name}</Text>
                <Text style={styles.rowGain}>−{row.item.pointsGained} pts</Text>
                <Text style={[styles.rowMeta, styles.rowMetaInline]}>p.{row.item.page}</Text>
              </View>
            </TouchableOpacity>
          )
        }
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
      />

      {/* Detail modal */}
      <Modal visible={!!detail} transparent animationType="fade">
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setDetail(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={[styles.modal, detail?.kind === 'limitation' && styles.modalYellow]}>
              {detail?.kind === 'effect' && (
                <>
                  <Text style={styles.modalTitleCyan}>{detail.item.name}</Text>
                  <Text style={styles.modalDesc}>{detail.item.description}</Text>
                  <View style={styles.modalMeta}>
                    <Text style={styles.modalMetaItem}>Group {detail.item.group}</Text>
                    <Text style={styles.modalMetaItem}>p.{detail.item.page}</Text>
                    <Text style={styles.modalMetaItem}>+{detail.item.costPerStack} pts/stack</Text>
                    <Text style={styles.modalMetaItem}>max ×{detail.item.maxStacks}</Text>
                  </View>
                </>
              )}
              {detail?.kind === 'limitation' && (
                <>
                  <View style={styles.modalIconRow}>
                    <LimitationIcon name={detail.item.name} color={theme.yellow} size={36}/>
                  </View>
                  <Text style={styles.modalTitleYellow}>{detail.item.name}</Text>
                  <Text style={styles.modalDesc}>{detail.item.description}</Text>
                  <View style={styles.modalMeta}>
                    <Text style={styles.modalMetaItem}>p.{detail.item.page}</Text>
                    <Text style={styles.modalMetaItem}>−{detail.item.pointsGained} pts</Text>
                  </View>
                </>
              )}
              <TouchableOpacity onPress={() => setDetail(null)} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg, paddingHorizontal: 20, paddingTop: 16 },
  tabs: { flexDirection: 'row', marginBottom: 14, gap: 10 },
  tab: {
    flex: 1, paddingVertical: 10, alignItems: 'center',
    borderWidth: 1, borderColor: theme.border, borderRadius: 8,
    backgroundColor: theme.surface,
  },
  tabActive: { borderColor: theme.cyan, backgroundColor: theme.surface },
  tabActiveYellow: { borderColor: theme.yellow, backgroundColor: theme.surface },
  tabText: { color: theme.textDim, fontSize: 20 },
  tabTextActive: { color: theme.cyan },
  tabTextActiveYellow: { color: theme.yellow },
  search: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    borderRadius: 8, color: theme.text, fontSize: 18, padding: 12, marginBottom: 12,
  },
  row: { paddingVertical: 14 },
  rowMain: { flexDirection: 'row', alignItems: 'center' },
  effectName: { color: theme.cyan, fontSize: 20, flex: 1 },
  limitName: { color: theme.yellow, fontSize: 20, flex: 1 },
  rowCost: { color: theme.cyan, fontSize: 17 },
  rowGain: { color: theme.yellow, fontSize: 17 },
  rowMeta: { color: theme.textDim, fontSize: 15, marginTop: 3 },
  rowMetaInline: { marginTop: 0, marginLeft: 8 },
  sep: { height: 1, backgroundColor: theme.border },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modal: {
    backgroundColor: theme.surface, borderRadius: 12, padding: 24,
    width: '85%', borderWidth: 1, borderColor: theme.cyan,
  },
  modalYellow: { borderColor: theme.yellow },
  modalIconRow: { alignItems: 'center', marginBottom: 8 },
  modalTitleCyan: { color: theme.cyan, fontSize: 22, marginBottom: 10, textAlign: 'center' },
  modalTitleYellow: { color: theme.yellow, fontSize: 22, marginBottom: 10, textAlign: 'center' },
  modalDesc: { color: theme.text, fontSize: 18, lineHeight: 24, marginBottom: 14 },
  modalMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  modalMetaItem: {
    color: theme.textDim, fontSize: 15, backgroundColor: theme.card,
    borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3,
  },
  closeBtn: { alignItems: 'center', paddingVertical: 8 },
  closeBtnText: { color: theme.textDim, fontSize: 17 },
});
