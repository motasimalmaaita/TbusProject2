// src/screens/StudentHomeScreen.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import CardButton from "../components/CardButton";
import LanguageSwitcher from "../components/LanguageSwitcher";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

export default function StudentHomeScreen({ navigation, route }) {
  const { language, t } = useLanguage();

  const user = route?.params?.user;

  const displayEmail = useMemo(() => {
    return user?.email || route?.params?.userEmail || "student@example.com";
  }, [user?.email, route?.params?.userEmail]);

  const displayName = useMemo(() => {
    return user?.name || "";
  }, [user?.name]);

  const [showContactModal, setShowContactModal] = useState(false);

  const goNotifications = async () => {
    // نحاول نمرر user/role وإذا مش موجودين نقرأهم من AsyncStorage
    try {
      let u = user;
      if (!u) {
        const raw = await AsyncStorage.getItem("user");
        if (raw) u = JSON.parse(raw);
      }
      const role =
        (await AsyncStorage.getItem("role")) ||
        u?.role ||
        u?.Role ||
        "Student";

      navigation.navigate("Notifications", {
        user: u,
        role,
        userId: u?.id ?? u?.Id ?? u?.userId ?? u?.UserId,
      });
    } catch {
      navigation.navigate("Notifications", { user, role: "Student" });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topButtons}>
        <View style={styles.topButtonContainer}>
          <LanguageSwitcher />
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          {/* ✅ زر الإشعارات */}
          <TouchableOpacity style={styles.notifyBtn} onPress={goNotifications}>
            <Text style={styles.notifyText}>
              {language === "ar" ? "الإشعارات" : "Notifications"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.contactButton}
            onPress={() => setShowContactModal(true)}
          >
            <Text style={styles.contactButtonText}>{t("contact")}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          {displayName ? <Text style={styles.name}>{displayName}</Text> : null}
          <Text style={styles.email}>{displayEmail}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("availableServices")}</Text>

          <CardButton
            title={t("busSchedule")}
            subtitle={t("busScheduleSub")}
            onPress={() => navigation.navigate("BusSchedule", { user })}
          />

          <CardButton
            title={t("seatReservation")}
            subtitle={t("seatReservationSub")}
            onPress={() => navigation.navigate("SeatReservation", { user })}
          />

          <CardButton
            title={t("busTracking")}
            subtitle={t("busTrackingSub")}
            onPress={() => navigation.navigate("BusTracking", { user })}
          />

          <CardButton
            title={t("lostItems")}
            subtitle={t("lostItemsSub")}
            onPress={() => navigation.navigate("LostItem", { user })}
          />

          <CardButton
            title={t("suggestions")}
            subtitle={t("suggestionsSub")}
            onPress={() => navigation.navigate("Suggestions", { user })}
          />

          <CardButton
            title={t("polls")}
            subtitle={t("pollsSub")}
            onPress={() => navigation.navigate("Polls", { user })}
          />

          <CardButton
            title={t("announcements")}
            subtitle={t("announcementsSub")}
            onPress={() => navigation.navigate("Announcements", { user })}
          />
        </View>
      </ScrollView>

      {/* تواصل معنا */}
      <Modal
        visible={showContactModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowContactModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowContactModal(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {language === "ar" ? "تواصل معنا" : "Contact Us"}
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowContactModal(false)}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              <ContactUsContent language={language} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ContactUsContent({ language }) {
  const { Linking } = require("react-native");
  const CONTACT_EMAIL = "tbus@just.edu.jo";
  const CONTACT_PHONE = "+962 2 7201000";

  const handleEmailPress = () => Linking.openURL(`mailto:${CONTACT_EMAIL}`);
  const handlePhonePress = () => Linking.openURL(`tel:${CONTACT_PHONE}`);

  return (
    <View style={contactStyles.content}>
      <View style={contactStyles.section}>
        <Text style={contactStyles.sectionTitle}>
          {language === "ar" ? "معلومات التواصل" : "Contact Information"}
        </Text>

        <View style={contactStyles.contactCard}>
          <View style={contactStyles.contactIcon}>
            <Text style={contactStyles.iconText}>📧</Text>
          </View>
          <View style={contactStyles.contactInfo}>
            <Text style={contactStyles.contactLabel}>
              {language === "ar" ? "البريد الإلكتروني" : "Email"}
            </Text>
            <TouchableOpacity onPress={handleEmailPress}>
              <Text style={contactStyles.contactValue}>{CONTACT_EMAIL}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={contactStyles.contactCard}>
          <View style={contactStyles.contactIcon}>
            <Text style={contactStyles.iconText}>📱</Text>
          </View>
          <View style={contactStyles.contactInfo}>
            <Text style={contactStyles.contactLabel}>
              {language === "ar" ? "رقم الهاتف" : "Phone Number"}
            </Text>
            <TouchableOpacity onPress={handlePhonePress}>
              <Text style={contactStyles.contactValue}>{CONTACT_PHONE}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={contactStyles.section}>
        <Text style={contactStyles.sectionTitle}>
          {language === "ar" ? "عن التطبيق" : "About Us"}
        </Text>
        <View style={contactStyles.aboutCard}>
          <Text style={contactStyles.aboutText}>
            {language === "ar"
              ? "T-Bus هو تطبيق ذكي لإدارة خدمات الباصات في جامعة العلوم والتكنولوجيا الأردنية."
              : "T-Bus is a smart application for managing bus services at Jordan University of Science and Technology."}
          </Text>
        </View>
      </View>
    </View>
  );
}

const contactStyles = StyleSheet.create({
  content: { padding: 24 },
  section: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
  },
  contactCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },
  contactIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  iconText: { fontSize: 24 },
  contactInfo: { flex: 1 },
  contactLabel: { fontSize: 12, color: colors.muted, marginBottom: 4 },
  contactValue: { fontSize: 16, color: colors.primary, fontWeight: "600" },
  aboutCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  aboutText: { fontSize: 14, color: colors.text, lineHeight: 22 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  topButtons: {
    position: "absolute",
    top: 40,
    right: 24,
    left: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 10,
  },
  topButtonContainer: { flex: 1 },

  notifyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: "#fff",
  },
  notifyText: { color: colors.primary, fontWeight: "800" },

  contactButton: {
    marginLeft: 0,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.secondary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  contactButtonText: { color: "#FFF", fontSize: 14, fontWeight: "600" },

  scrollView: { flex: 1, marginTop: 100 },
  header: { padding: 24, paddingBottom: 16 },
  name: { fontSize: 18, fontWeight: "800", color: colors.text, marginBottom: 4 },
  email: { fontSize: 16, color: colors.primary, fontWeight: "500" },
  section: { padding: 24, paddingTop: 8 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
  },

  modalOverlay: { flex: 1, flexDirection: "row", backgroundColor: "rgba(0,0,0,0.5)" },
  modalBackdrop: { flex: 1 },
  modalContent: {
    width: "85%",
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    paddingTop: 40,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: { fontSize: 24, fontWeight: "800", color: colors.text },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: { fontSize: 20, color: colors.text, fontWeight: "700" },
  modalScrollView: { flex: 1 },
});
