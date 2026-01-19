// src/screens/LoginScreen.js
import { useState } from "react";
import { Alert, Image, Platform, StyleSheet, Text, TextInput, View } from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import LanguageSwitcher from "../components/LanguageSwitcher";
import PrimaryButton from "../components/PrimaryButton";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

// 🔗 API
import { login } from "../api/auth.service";
import { setAuthToken } from "../api/client";

function pickAnyId(data) {
  const v =
    data?.studentId ??
    data?.StudentId ??
    data?.id ??
    data?.Id ??
    data?.userId ??
    data?.UserId ??
    data?.user?.id ??
    data?.user?.Id;
  const n = Number(v);
  return Number.isFinite(n) ? String(n) : "";
}

export default function LoginScreen({ navigation }) {
  const { language, t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !email.includes("@")) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar" ? "الرجاء إدخال بريد إلكتروني صحيح" : "Please enter a valid email"
      );
      return;
    }

    if (!password || password.length < 3) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar" ? "الرجاء إدخال كلمة مرور صحيحة" : "Please enter a valid password"
      );
      return;
    }

    try {
      setLoading(true);

      const data = await login(email, password);
      console.log("✅ LOGIN RESPONSE:", data);

      // ✅ بعض الباكات ترجع token / Token / accessToken
      const token =
        (data?.token && String(data.token)) ||
        (data?.Token && String(data.Token)) ||
        (data?.accessToken && String(data.accessToken)) ||
        (data?.AccessToken && String(data.AccessToken)) ||
        "";

      const roleRaw = String(data?.role ?? data?.Role ?? "").trim().toLowerCase();

      if (!token) {
        throw new Error(language === "ar" ? "لم يتم استلام توكن" : "No token returned");
      }

      // ✅ studentId / id بأكثر من شكل
      const studentId = pickAnyId(data);

      // ✅ خزّني التوكن + بيانات المستخدم (نوحّد المفاتيح)
      // مهم: احفظي قبل التنقّل
      await AsyncStorage.setItem("@token", token);
      await AsyncStorage.setItem("token", token); // دعم قديم
      await AsyncStorage.setItem("role", roleRaw);
      await AsyncStorage.setItem("user", JSON.stringify(data));

      if (studentId) {
        await AsyncStorage.setItem("studentId", studentId);
      }

      // ✅ الأهم: خلّي axios يضيف Authorization فورًا
      await setAuthToken(token);

      // ✅ تحقق سريع (خصوصاً للويب) — يساعدنا نعرف إذا المشكلة تخزين ولا طلبات
      const check1 = await AsyncStorage.getItem("token");
      const check2 = await AsyncStorage.getItem("@token");
      console.log("🔐 token saved? token:", !!check1, "@token:", !!check2, "role:", roleRaw, "studentId:", studentId);
      if (Platform.OS === "web") {
        console.log("🌐 WEB login done - token length:", token.length);
      }

      // ✅ توجيه تلقائي حسب الدور + reset (حتى ما يرجع للّوجين)
      const role = roleRaw;

      if (role === "admin") {
        navigation.reset({
          index: 0,
          routes: [{ name: "AdminDashboard", params: { user: data } }],
        });
      } else if (role === "driver") {
        navigation.reset({
          index: 0,
          routes: [{ name: "DriverDashboard", params: { user: data } }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: "StudentHome", params: { user: data } }],
        });
      }
    } catch (err) {
      console.log("❌ LOGIN ERROR:", err?.response?.data || err?.message || err);

      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        (language === "ar" ? "بيانات الدخول غير صحيحة" : "Invalid login credentials");

      Alert.alert(language === "ar" ? "فشل تسجيل الدخول" : "Login Failed", String(msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/images/buslogo.png")}
        style={styles.backgroundLogo}
        resizeMode="cover"
      />
      <View style={styles.blurOverlay} />

      <View style={styles.contentContainer}>
        <View style={styles.languageContainer}>
          <LanguageSwitcher />
        </View>

        <Text style={styles.title}>{t("title")}</Text>
        <Text style={styles.subtitle}>{t("subtitle")}</Text>

        <TextInput
          style={styles.input}
          placeholder={t("email")}
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder={t("password")}
          placeholderTextColor={colors.muted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        <PrimaryButton
          title={
            loading
              ? language === "ar"
                ? "جاري الدخول..."
                : "Logging in..."
              : t("loginButton")
          }
          onPress={handleLogin}
          disabled={loading}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  backgroundLogo: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
    opacity: 0.3,
  },
  blurOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  contentContainer: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    zIndex: 1,
  },
  languageContainer: { position: "absolute", top: 40, right: 24, zIndex: 10 },
  title: {
    fontSize: 32,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 4,
    color: colors.primary,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    color: colors.muted,
    marginBottom: 40,
  },
  input: {
    backgroundColor: "#FFF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
  },
});
