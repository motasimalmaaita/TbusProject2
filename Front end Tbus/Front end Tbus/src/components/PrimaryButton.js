import React from "react";
import { TouchableOpacity, Text, StyleSheet } from "react-native";
import colors from "../config/theme";

export default function PrimaryButton({ title, onPress, style }) {
  return (
    <TouchableOpacity style={[styles.button, style]} onPress={onPress}>
      <Text style={styles.text}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  text: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 16,
  },
});
