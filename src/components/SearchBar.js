import React from 'react'
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'

export default function SearchBar({ value, onChangeText, placeholder }) {
  const theme = useTheme()

  return (
    <View style={[styles.container, { backgroundColor: theme.iconChipBg }]}>
      <Feather name="search" size={16} color={theme.secondaryText} style={styles.icon} />
      <TextInput
        style={[styles.input, { color: theme.primaryText }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || 'Search lists and items...'}
        placeholderTextColor={theme.tertiaryText}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        accessibilityLabel="Search lists and items"
        accessibilityRole="search"
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')} style={styles.clearBtn} accessibilityLabel="Clear search" accessibilityRole="button">
          <Feather name="x" size={16} color={theme.secondaryText} />
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 11,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
    marginLeft: 4,
  },
})
