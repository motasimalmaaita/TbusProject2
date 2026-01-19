import React from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

const CONTACT_EMAIL = "tbus@just.edu.jo";
const CONTACT_PHONE = "+962 2 7201000";

export default function ContactUsScreen({ navigation }) {
  const { language } = useLanguage();

  const handleEmailPress = () => {
    Linking.openURL(`mailto:${CONTACT_EMAIL}`);
  };

  const handlePhonePress = () => {
    Linking.openURL(`tel:${CONTACT_PHONE}`);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {language === "ar" ? "تواصل معنا" : "Contact Us"}
        </Text>
        <Text style={styles.subtitle}>
          {language === "ar" ? "نحن هنا لمساعدتك" : "We are here to help you"}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "ar" ? "معلومات التواصل" : "Contact Information"}
          </Text>

          <View style={styles.contactCard}>
            <View style={styles.contactIcon}>
              <Text style={styles.iconText}>📧</Text>
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>
                {language === "ar" ? "البريد الإلكتروني" : "Email"}
              </Text>
              <TouchableOpacity onPress={handleEmailPress}>
                <Text style={styles.contactValue}>{CONTACT_EMAIL}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.contactCard}>
            <View style={styles.contactIcon}>
              <Text style={styles.iconText}>📱</Text>
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>
                {language === "ar" ? "رقم الهاتف" : "Phone Number"}
              </Text>
              <TouchableOpacity onPress={handlePhonePress}>
                <Text style={styles.contactValue}>{CONTACT_PHONE}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "ar" ? "عن التطبيق" : "About Us"}
          </Text>
          <View style={styles.aboutCard}>
            <Text style={styles.aboutText}>
              {language === "ar"
                ? "T-Bus هو تطبيق ذكي لإدارة خدمات الباصات في جامعة العلوم والتكنولوجيا الأردنية. يهدف التطبيق إلى تحسين تجربة النقل للطلاب من خلال توفير جدول مواعيد الباصات، حجز المقاعد، تتبع الباصات في الوقت الفعلي، والعديد من الخدمات الأخرى."
                : "T-Bus is a smart application for managing bus services at Jordan University of Science and Technology. The app aims to improve the transportation experience for students by providing bus schedules, seat reservations, real-time bus tracking, and many other services."}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "ar" ? "ساعات العمل" : "Working Hours"}
          </Text>
          <View style={styles.hoursCard}>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>
                {language === "ar" ? "السبت - الخميس" : "Saturday - Thursday"}
              </Text>
              <Text style={styles.hoursTime}>08:00 - 16:00</Text>
            </View>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>
                {language === "ar" ? "الجمعة" : "Friday"}
              </Text>
              <Text style={styles.hoursTime}>
                {language === "ar" ? "مغلق" : "Closed"}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
  },
  content: {
    padding: 24,
    paddingTop: 8,
  },
  section: {
    marginBottom: 24,
  },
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
  iconText: {
    fontSize: 24,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 4,
  },
  contactValue: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: "600",
  },
  aboutCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  aboutText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
    textAlign: "justify",
  },
  hoursCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  hoursRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  hoursDay: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
  hoursTime: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "600",
  },
});
