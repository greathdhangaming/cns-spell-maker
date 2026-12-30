import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useFonts, VT323_400Regular } from '@expo-google-fonts/vt323';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RootStackParamList } from './src/navigation';
import { theme } from './src/theme';

import MainMenuScreen from './src/screens/MainMenuScreen';
import CreateSpellScreen from './src/screens/CreateSpellScreen';
import EffectsScreen from './src/screens/EffectsScreen';
import LimitationsScreen from './src/screens/LimitationsScreen';
import SpellCardScreen from './src/screens/SpellCardScreen';
import SavedSpellsScreen from './src/screens/SavedSpellsScreen';
import DictionaryScreen from './src/screens/DictionaryScreen';
import EditSpellScreen from './src/screens/EditSpellScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const screenOptions = {
  headerStyle: { backgroundColor: theme.surface },
  headerTintColor: theme.accent,
  headerTitleStyle: { color: theme.text, fontWeight: '600' as const, fontFamily: 'VT323_400Regular', fontSize: 22 },
  headerTitleAlign: 'center' as const,
  contentStyle: { backgroundColor: theme.bg },
};

export default function App() {
  const [fontsLoaded] = useFonts({ VT323_400Regular });
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={screenOptions}>
        <Stack.Screen name="MainMenu" component={MainMenuScreen} options={{ title: 'Crown & Skull', headerShown: false }} />
        <Stack.Screen name="CreateSpell" component={CreateSpellScreen} options={{ title: 'New Spell' }} />
        <Stack.Screen name="Effects" component={EffectsScreen} options={{ title: 'Effects' }} />
        <Stack.Screen name="Limitations" component={LimitationsScreen} options={{ title: 'Limitations' }} />
        <Stack.Screen name="SpellCard" component={SpellCardScreen} options={{ title: 'Spell Card' }} />
        <Stack.Screen name="SavedSpells" component={SavedSpellsScreen} options={{ title: 'Saved Spells' }} />
        <Stack.Screen name="Dictionary" component={DictionaryScreen} options={{ title: 'Dictionary' }} />
        <Stack.Screen name="EditSpell" component={EditSpellScreen} options={{ title: 'Edit Spell' }} />
      </Stack.Navigator>
    </NavigationContainer>
    </SafeAreaProvider>
  );
}
