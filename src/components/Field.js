import React from "react";
import { View, Text, TextInput } from "react-native";
import { useApp } from "../context/AppContext";
export default function Field({ label, value, onChangeText, style, ...rest }) {
  const { colors } = useApp();
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={{ color: colors.text3, fontSize: 11, marginBottom: 6, letterSpacing: 1 }}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholderTextColor={colors.text3} autoCapitalize="none" {...rest}
        style={[{ backgroundColor: colors.bg3, color: colors.text1, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.border }, style]} />
    </View>
  );
}
