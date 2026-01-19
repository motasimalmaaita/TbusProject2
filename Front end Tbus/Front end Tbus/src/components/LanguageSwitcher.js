import { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

export default function LanguageSwitcher() {
  const { language, changeLanguage } = useLanguage();
  const [currentLang, setCurrentLang] = useState(language);

  useEffect(() => {
    setCurrentLang(language);
  }, [language]);

  const handleLanguageChange = (lang) => {
    changeLanguage(lang);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.button, currentLang === "ar" && styles.activeButton]}
        onPress={() => handleLanguageChange("ar")}
      >
        <Text style={[styles.text, currentLang === "ar" && styles.activeText]}>
          العربية
        </Text>
      </TouchableOpacity>
      <View style={styles.separator} />
      <TouchableOpacity
        style={[styles.button, currentLang === "en" && styles.activeButton]}
        onPress={() => handleLanguageChange("en")}
      >
        <Text style={[styles.text, currentLang === "en" && styles.activeText]}>
          English
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  button: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: "center",
    borderRadius: 6,
  },
  activeButton: {
    backgroundColor: colors.primary,
  },
  text: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  activeText: {
    color: "#FFF",
  },
  separator: {
    width: 1,
    backgroundColor: colors.primary,
    marginVertical: 4,
  },
});
