import React, { useState, useEffect, useCallback } from 'react';
import {
  View, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { summarize, computeStats } from '../spells';
import { AppliedEffect, AppliedLimitation } from '../spells/types';
import { saveSpell, loadSpells, spellKey } from '../storage';
import { writeDraft } from '../spellDraft';
import { theme } from '../theme';
import { LimitationIcon } from '../components/icons/LimitationIcons';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'SpellCard'>;
  route: RouteProp<RootStackParamList, 'SpellCard'>;
};

type DetailModal =
  | { kind: 'effect'; item: AppliedEffect }
  | { kind: 'limitation'; item: AppliedLimitation }
  | null;

export default function SpellCardScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { originalFilename, readOnly } = route.params;
  const [spell, setSpell] = useState(route.params.spell);
  const [saved, setSaved] = useState(false);
  const [detail, setDetail] = useState<DetailModal>(null);
  const [effectsOpen, setEffectsOpen] = useState(true);
  const [limitationsOpen, setLimitationsOpen] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!readOnly) return;
      const key = spellKey(spell);
      loadSpells().then(spells => {
        const fresh = spells.find(s => spellKey(s) === key);
        if (fresh) setSpell(fresh);
      });
    }, [])
  );

  const summary = summarize(spell);
  const stats = computeStats(spell);

  useEffect(() => {
    if (!readOnly) return;
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => {
            writeDraft(spell, undefined);
            navigation.navigate('EditSpell', { spell, originalFilename });
          }}
          style={{ marginRight: 4 }}
        >
          <Text style={{ color: theme.accent, fontSize: 20 }}>Edit</Text>
        </TouchableOpacity>
      ),
    });
  }, [spell]);

  async function handleSave() {
    await saveSpell(spell, originalFilename);
    setSaved(true);
    Alert.alert('Saved', `"${spell.name}" has been saved.`, [
      { text: 'OK', onPress: () => navigation.popToTop() },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 48 + insets.bottom }]}>
      <View style={styles.card}>
        <Text style={styles.spellName}>{spell.name.toUpperCase()}</Text>

        {spell.baseSpell ? (
          <Text style={styles.baseLine}>Base: {spell.baseSpell.name} — {spell.baseSpell.note} (p.{spell.baseSpell.page})</Text>
        ) : (
          <Text style={styles.baseLine}>Base: Scratch-built</Text>
        )}

        <View style={styles.divider} />

        <Row label="Casts" value={String(stats.casts)} />
        <Row label="Effect die" value={stats.effectDie} />
        <Row label="Range" value={stats.range} />
        <Row label="Duration" value={stats.duration} />
        <Row label="Targets" value={stats.targets} />
        <Row label="Somatics" value={stats.somatics} />

        {summary.effects.length > 0 && (
          <>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.sectionToggle} onPress={() => setEffectsOpen(o => !o)} activeOpacity={0.7}>
              <Text style={styles.sectionLabel}>Effects{!effectsOpen ? ` (${summary.effects.length})` : ' — tap for description'}</Text>
              <Text style={styles.sectionChevron}>{effectsOpen ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {effectsOpen && summary.effects.map((ae, i) => (
              <TouchableOpacity
                key={`${ae.effect.name}-${i}`}
                style={styles.lineItem}
                onPress={() => setDetail({ kind: 'effect', item: ae })}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.lineItemCyanName}>
                    {ae.effect.name}{ae.stacks > 1 ? ` ×${ae.stacks}` : ''}
                    <Text style={styles.lineItemPage}> (p.{ae.effect.page})</Text>
                  </Text>
                  {!!ae.note && <Text style={styles.lineItemNote}>{ae.note}</Text>}
                </View>
                <Text style={styles.lineItemCost}>+{ae.effect.costPerStack * ae.stacks} pts</Text>
              </TouchableOpacity>
            ))}
          </>
        )}


        {summary.limitations.length > 0 && (
          <>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.sectionToggle} onPress={() => setLimitationsOpen(o => !o)} activeOpacity={0.7}>
              <Text style={styles.sectionLabel}>Limitations{!limitationsOpen ? ` (${summary.limitations.length})` : ' — tap for description'}</Text>
              <Text style={styles.sectionChevron}>{limitationsOpen ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {limitationsOpen && summary.limitations.map(al => (
              <TouchableOpacity
                key={al.limitation.name}
                style={styles.lineItem}
                onPress={() => setDetail({ kind: 'limitation', item: al })}
                activeOpacity={0.7}
              >
                <LimitationIcon name={al.limitation.name} color={theme.yellow} size={20}/>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.lineItemYellowName}>
                    {al.limitation.name}
                    <Text style={styles.lineItemPage}> (p.{al.limitation.page})</Text>
                  </Text>
                  {!!al.note && <Text style={styles.lineItemNote}>{al.note}</Text>}
                </View>
                <Text style={styles.lineItemSave}>−{al.limitation.pointsGained} pts</Text>
              </TouchableOpacity>
            ))}
          </>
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

      {!readOnly && !saved && summary.isValid && (
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>Save Spell</Text>
        </TouchableOpacity>
      )}

      {!readOnly && !summary.isValid && (
        <Text style={styles.invalidNote}>Fix the warnings above before saving.</Text>
      )}

      <TouchableOpacity style={styles.homeBtn} onPress={() => navigation.popToTop()} activeOpacity={0.7}>
        <Text style={styles.homeBtnText}>← Main Menu</Text>
      </TouchableOpacity>

      <Modal visible={!!detail} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDetail(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
          <View style={[styles.modalBox, detail?.kind === 'limitation' && styles.modalBoxYellow]}>
            {detail?.kind === 'effect' && (
              <>
                <Text style={styles.modalTitleCyan}>{detail.item.effect.name}{detail.item.stacks > 1 ? ` ×${detail.item.stacks}` : ''}</Text>
                {!!detail.item.note && <Text style={styles.modalNote}>{detail.item.note}</Text>}
                <Text style={styles.modalDesc}>{detail.item.effect.description}</Text>
                <View style={styles.modalMeta}>
                  <Text style={styles.modalMetaItem}>Group {detail.item.effect.group}</Text>
                  <Text style={styles.modalMetaItem}>p.{detail.item.effect.page}</Text>
                  <Text style={styles.modalMetaItem}>+{detail.item.effect.costPerStack} pts/stack</Text>
                  <Text style={styles.modalMetaItem}>max {detail.item.effect.maxStacks}</Text>
                </View>
              </>
            )}
            {detail?.kind === 'limitation' && (
              <>
                <View style={{ alignItems: 'center', marginBottom: 6 }}>
                  <LimitationIcon name={detail.item.limitation.name} color={theme.yellow} size={36}/>
                </View>
                <Text style={styles.modalTitleYellow}>{detail.item.limitation.name}</Text>
                {!!detail.item.note && <Text style={styles.modalNote}>{detail.item.note}</Text>}
                <Text style={styles.modalDesc}>{detail.item.limitation.description}</Text>
                <View style={styles.modalMeta}>
                  <Text style={styles.modalMetaItem}>p.{detail.item.limitation.page}</Text>
                  <Text style={styles.modalMetaItem}>−{detail.item.limitation.pointsGained} pts</Text>
                </View>
              </>
            )}
            <TouchableOpacity onPress={() => setDetail(null)} style={styles.modalClose}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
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
  spellName: {
    color: theme.magenta, fontSize: 26, letterSpacing: 1.5, marginBottom: 6, textAlign: 'center',
  },
  baseLine: { color: theme.textDim, fontSize: 15, marginBottom: 4, textAlign: 'center' },
  divider: { height: 1, backgroundColor: theme.border, marginVertical: 14 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  statLabel: { color: theme.textDim, fontSize: 18 },
  statValue: { color: theme.text, fontSize: 18, flex: 1, textAlign: 'right' },
  sectionToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionLabel: { color: theme.textDim, fontSize: 15, textTransform: 'uppercase', letterSpacing: 1 },
  sectionChevron: { color: theme.textDim, fontSize: 15 },
  lineItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  lineItemCyanName: { color: theme.cyan, fontSize: 20, flex: 1 },
  lineItemYellowName: { color: theme.yellow, fontSize: 20, flex: 1 },
  lineItemPage: { color: theme.textDim, fontSize: 15 },
  lineItemCost: { color: theme.cyan, fontSize: 17 },
  lineItemSave: { color: theme.yellow, fontSize: 17 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: theme.text, fontSize: 20 },
  totalValue: { color: theme.magenta, fontSize: 24 },
  warnings: { marginTop: 12, gap: 6 },
  warningText: { color: theme.danger, fontSize: 17 },
  invalidNote: { color: theme.danger, fontSize: 17, textAlign: 'center', marginTop: 16 },
  saveBtn: {
    backgroundColor: theme.magenta, borderRadius: 8,
    padding: 16, alignItems: 'center', marginTop: 20,
  },
  saveBtnText: { color: theme.bg, fontSize: 20 },
  homeBtn: { paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  homeBtnText: { color: theme.textDim, fontSize: 18 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { backgroundColor: theme.surface, borderRadius: 12, padding: 24, width: '85%', borderWidth: 1, borderColor: theme.cyan },
  modalBoxYellow: { borderColor: theme.yellow },
  modalTitleCyan: { color: theme.cyan, fontSize: 22, marginBottom: 10, textAlign: 'center' },
  modalTitleYellow: { color: theme.yellow, fontSize: 22, marginBottom: 10, textAlign: 'center' },
  modalDesc: { color: theme.text, fontSize: 18, lineHeight: 24, marginBottom: 14 },
  modalMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  modalMetaItem: { color: theme.textDim, fontSize: 15, backgroundColor: theme.card, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  modalClose: { alignItems: 'center', paddingVertical: 8 },
  modalCloseText: { color: theme.textDim, fontSize: 17 },
  modalNote: { color: theme.text, fontSize: 16, fontStyle: 'italic', marginBottom: 8 },
  lineItemNote: { color: theme.textDim, fontSize: 15, fontStyle: 'italic', marginTop: 1 },
});
