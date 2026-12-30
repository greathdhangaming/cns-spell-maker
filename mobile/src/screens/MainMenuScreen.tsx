import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/Text';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation';
import { theme } from '../theme';
import { createSpell } from '../spells';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainMenu'>;
};

const MENU_ITEMS: { label: string; sub: string; onPress: (nav: Props['navigation']) => void }[] = [
  {
    label: 'Create a Spell',
    sub: 'Build from scratch or a basic spell',
    onPress: nav => nav.navigate('EditSpell', { spell: createSpell('New Spell') }),
  },
  {
    label: 'View Spells',
    sub: 'View or edit your saved spells',
    onPress: nav => nav.navigate('SavedSpells'),
  },
  {
    label: 'Dictionary',
    sub: 'Browse all effects and limitations',
    onPress: nav => nav.navigate('Dictionary'),
  },
];

export default function MainMenuScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Crown & Skull</Text>
        <Text style={styles.subtitle}>Spell Maker</Text>
      </View>

      <View style={styles.menu}>
        {MENU_ITEMS.map(item => (
          <TouchableOpacity
            key={item.label}
            style={styles.menuItem}
            onPress={() => item.onPress(navigation)}
            activeOpacity={0.7}
          >
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Text style={styles.menuSub}>{item.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.bg,
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 48,
    alignItems: 'center',
  },
  title: {
    color: theme.accent,
    fontSize: 38,
    letterSpacing: 2,
    textAlign: 'center',
  },
  subtitle: {
    color: theme.textDim,
    fontSize: 15,
    letterSpacing: 4,
    marginTop: 4,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  menu: {
    gap: 12,
  },
  menuItem: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    padding: 20,
  },
  menuLabel: {
    color: theme.text,
    fontSize: 22,
  },
  menuSub: {
    color: theme.textDim,
    fontSize: 16,
    marginTop: 4,
  },
});
