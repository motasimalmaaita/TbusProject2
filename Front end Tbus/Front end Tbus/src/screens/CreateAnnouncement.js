// src/screens/CreateAnnouncement.js
import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
} from "react-native";

import { createAnnouncement } from "../api/lostItem.service";
import { useLanguage } from "../contexts/LanguageContext";

// ✅ Notifications (Fire-and-forget)
// بدل notifyAllStudents (اللي يعتمد SendToRole) بنستخدم SendToMany Audience
import { notifyAllStudents } from "../api/notification.service";

export default function CreateAnnouncement() {
  const { language } = useLanguage();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [bus, setBus] = useState("");
  const [time, setTime] = useState("");

  // ✅ Fire-and-forget (ما بخرب إنشاء الإعلان لو فشل الإشعار)
  const notifyStudentsSafe = (annTitle) => {
    const t = String(annTitle || "").trim();

    setTimeout(() => {
      notifyAllStudents({
        title: language === "ar" ? "📢 إعلان جديد" : "📢 New Announcement",
        message:
          language === "ar"
            ? `تم نشر إعلان جديد: ${t || "إعلان"}`
            : `A new announcement was published: ${t || "Announcement"}`,
        // ✅ أهم نقطة: type لازم يكون رقم 6 (NewAnnouncement)
        // رح نبعثه كنص "NewAnnouncement" والخدمة رح تحوله لرقم
        type: "NewAnnouncement",
        receiverRole: "Student",
        isRead: false,
        sentAt: new Date().toISOString(),
      }).catch(() => {});
    }, 0);
  };

  const submit = async () => {
    if (!title || !message) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar"
          ? "العنوان والمحتوى مطلوبان"
          : "Title & content required"
      );
      return;
    }

    try {
      await createAnnouncement({
        title,
        message,
        busNumber: bus,
        time,
      });

      Alert.alert(
        language === "ar" ? "تم" : "Done",
        language === "ar" ? "تم نشر الإعلان ✅" : "Announcement published ✅"
      );

      // ✅ إشعار لكل الطلاب (fire-and-forget)
      notifyStudentsSafe(title);

      setTitle("");
      setMessage("");
      setBus("");
      setTime("");
    } catch (e) {
      Alert.alert("Error", e?.message || "Failed");
    }
  };

  return (
    <ScrollView style={{ padding: 20 }}>
      <Text style={styles.title}>
        {language === "ar" ? "نشر إعلان" : "Publish Announcement"}
      </Text>

      <TextInput
        placeholder={language === "ar" ? "عنوان الإعلان" : "Title"}
        value={title}
        onChangeText={setTitle}
        style={styles.input}
      />

      <TextInput
        placeholder={language === "ar" ? "محتوى الإعلان" : "Content"}
        value={message}
        onChangeText={setMessage}
        style={styles.input}
        multiline
      />

      <TextInput
        placeholder={
          language === "ar" ? "رقم الباص (اختياري)" : "Bus number (optional)"
        }
        value={bus}
        onChangeText={setBus}
        style={styles.input}
      />

      <TextInput
        placeholder={language === "ar" ? "الوقت (اختياري)" : "Time (optional)"}
        value={time}
        onChangeText={setTime}
        style={styles.input}
      />

      <TouchableOpacity style={styles.btn} onPress={submit}>
        <Text style={{ color: "#fff", fontWeight: "bold" }}>
          {language === "ar" ? "نشر الإعلان" : "Publish"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  input: {
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  btn: {
    backgroundColor: "#22c55e",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
});
