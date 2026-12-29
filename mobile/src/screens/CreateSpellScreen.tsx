import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation';
import { BASIC_SPELLS, SPELL_DEFAULTS, createSpell } from '../spells';
import { BasicSpell } from '../spells/types';
import { theme } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CreateSpell'>;
};

type Mode = 'pick-mode' | 'name' | 'pick-base';

export default function CreateSpellScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('pick-mode');
  const [startMode, setStartMode] = useState<'basic' | 'scratch'>('basic');
  const [spellName, setSpellName] = useState('');
  const [nameError, setNameError] = useState('');
  const [query, setQuery] = useState('');

  const filteredSpells = BASIC_SPELLS.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase()) ||
    s.note.toLowerCase().includes(query.toLowerCase())
  );

  function handleModeSelect(m: 'basic' | 'scratch') {
    setStartMode(m);
    setMode('name');
  }

  function handleNameNext() {
    if (!spellName.trim()) {
      setNameError('Name cannot be empty.');
      return;
    }
    setNameError('');
    if (startMode === 'scratch') {
      navigation.navigate('Effects', { spell: createSpell(spellName.trim(), null) });
    } else {
      setMode('pick-base');
    }
  }

  function handleBaseSelect(base: BasicSpell) {
    navigation.navigate('Effects', { spell: createSpell(spellName.trim(), base) });
  }

  if (mode === 'pick-mode') {
    return (
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <Text style={styles.heading}>How to build?</Text>
        <TouchableOpacity style={styles.optionCard} onPress={() => handleModeSelect('basic')} activeOpacity={0.7}>
          <Text style={styles.optionLabel}>Start from a Basic Spell</Text>
          <Text style={styles.optionSub}>Pick a foundation, then customise</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.optionCard} onPress={() => handleModeSelect('scratch')} activeOpacity={0.7}>
          <Text style={styles.optionLabel}>Build from Scratch</Text>
          <Text style={styles.optionSub}>Start with spell defaults and add effects</Text>
        </TouchableOpacity>
        {startMode === 'scratch' && (
          <Text style={styles.defaultsNote}>
            Defaults (p.{SPELL_DEFAULTS.page}): {SPELL_DEFAULTS.casts} cast · {SPELL_DEFAULTS.range} · {SPELL_DEFAULTS.effect} · {SPELL_DEFAULTS.duration} · {SPELL_DEFAULTS.targets} target
          </Text>
        )}
      </View>
    );
  }

  if (mode === 'name') {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { paddingBottom: insets.bottom }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.heading}>Spell Name</Text>
        <TextInput
          style={[styles.input, nameError ? styles.inputError : null]}
          placeholder="Enter a name..."
          placeholderTextColor={theme.textDim}
          value={spellName}
          onChangeText={v => { setSpellName(v); setNameError(''); }}
          onSubmitEditing={handleNameNext}
          autoFocus
        />
        {!!nameError && <Text style={styles.error}>{nameError}</Text>}
        <TouchableOpacity style={styles.primaryBtn} onPress={handleNameNext} activeOpacity={0.8}>
          <Text style={styles.primaryBtnText}>Next →</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    );
  }

  // pick-base
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <Text style={styles.heading}>Choose a Basic Spell <Text style={styles.headingCost}>+pts</Text></Text>
      <TextInput
        style={styles.searchInput}
        placeholder="Search..."
        placeholderTextColor={theme.textDim}
        value={query}
        onChangeText={setQuery}
      />
      <FlatList
        data={filteredSpells}
        keyExtractor={item => item.name}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.spellRow} onPress={() => handleBaseSelect(item)} activeOpacity={0.7}>
            <View style={styles.spellRowLeft}>
              <Text style={styles.spellRowName}>{item.name} <Text style={styles.spellRowCost}>+{item.cost}</Text></Text>
              <Text style={styles.spellRowNote}>{item.note}</Text>
            </View>
            <Text style={styles.spellRowPage}>p.{item.page}</Text>
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.bg,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  heading: {
    color: theme.accent,
    fontSize: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  optionCard: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    padding: 20,
    marginBottom: 12,
  },
  optionLabel: {
    color: theme.text,
    fontSize: 20,
  },
  optionSub: {
    color: theme.textDim,
    fontSize: 16,
    marginTop: 4,
  },
  defaultsNote: {
    color: theme.textDim,
    fontSize: 15,
    marginTop: 16,
    lineHeight: 22,
  },
  input: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    color: theme.text,
    fontSize: 20,
    padding: 14,
    marginBottom: 8,
  },
  inputError: {
    borderColor: theme.danger,
  },
  error: {
    color: theme.danger,
    fontSize: 16,
    marginBottom: 8,
  },
  primaryBtn: {
    backgroundColor: theme.accent,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: {
    color: theme.bg,
    fontSize: 20,
  },
  searchInput: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    color: theme.text,
    fontSize: 18,
    padding: 12,
    marginBottom: 12,
  },
  spellRow: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  spellRowLeft: {
    flex: 1,
  },
  spellRowRight: {
    alignItems: 'flex-end',
    marginLeft: 12,
  },
  spellRowName: {
    color: theme.text,
    fontSize: 20,
  },
  spellRowNote: {
    color: theme.textDim,
    fontSize: 15,
    marginTop: 2,
  },
  spellRowCost: {
    color: theme.accent,
    fontSize: 17,
  },
  spellRowPage: {
    color: theme.textDim,
    fontSize: 15,
    marginTop: 2,
  },
  separator: {
    height: 1,
    backgroundColor: theme.border,
  },
});
