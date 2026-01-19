// src/screens/CreatePoll.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  addOption,
  closePoll,
  createPoll,
  deletePoll,
  getActivePolls,
  getOptionsByPollId,
  pickOptionId,
  pickOptionText,
  pickPollId as pickPollIdFromService,
  pickVoteCount, // ✅ نستخدمه لعرض الخيارات + voteCount
  updatePoll,
} from "../api/poll.service";

import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

// ✅ Notifications (SAFE): لا تعمل import لدالة قد تكون غير موجودة
import * as notificationApi from "../api/notification.service";

const DRAFT_KEY = "poll_create_draft_v1";

export default function CreatePoll({ route }) {
  const { language, t } = useLanguage();
  const adminId = Number(route?.params?.adminId ?? 1);

  const [question, setQuestion] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [selectedDays, setSelectedDays] = useState([]);

  const [optionText, setOptionText] = useState("");
  const [options, setOptions] = useState([]);

  const [saving, setSaving] = useState(false);
  const [createdOk, setCreatedOk] = useState(false);

  const [activePolls, setActivePolls] = useState([]);
  const [loadingPolls, setLoadingPolls] = useState(true);

  const [deletingId, setDeletingId] = useState(null);

  // Edit mode
  const [editingPollId, setEditingPollId] = useState(null);
  const isEditing = Boolean(editingPollId);

  // ✅ Results / Options UI
  const [expandedPollId, setExpandedPollId] = useState(null); // pollId
  const [optionsByPollId, setOptionsByPollId] = useState({}); // pollId -> options[]
  const [loadingOptionsByPollId, setLoadingOptionsByPollId] = useState({}); // pollId -> boolean

  const days = useMemo(
    () =>
      language === "ar"
        ? ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"]
        : ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    [language]
  );

  const showAlert = (title, message) => {
    if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  };

  const normalizeText = (s) => String(s ?? "").trim();

  const normalizeArray = (x) =>
    Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : [];

  const validateTime = (time) =>
    /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(normalizeText(time));

  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // =========================================================
  // ✅ إشعار للطلاب (SAFE + Fire-and-forget)
  // ✅ نفس منطق الإعلان اللي اشتغل: Audience = "Student"
  // - لا يوقف إنشاء الاستطلاع لو فشل الإشعار
  // =========================================================
  const notifyStudentsFireAndForget = (pollQuestion) => {
    const q = normalizeText(pollQuestion);

    const payload = {
      title: language === "ar" ? "استبيان جديد" : "New Poll",
      message:
        language === "ar"
          ? `تم نشر استبيان جديد: ${q || "استبيان"}`
          : `A new poll has been published: ${q || "Poll"}`,

      // ✅ لازم يطابق Enum تبعكم
      type: "NewPoll",

      // معلومات مساعدة (إذا backend بتحتاجها)
      senderUserId: adminId || 0,
      receiverRole: "Student",
      sentAt: new Date().toISOString(),
      isRead: false,
    };

    setTimeout(async () => {
      try {
        // 1) أفضل خيار عندك الآن: notifyAllStudents (ممكن تكون موجودة عندك)
        const notifyAllStudentsFn = notificationApi?.notifyAllStudents;
        if (typeof notifyAllStudentsFn === "function") {
          await notifyAllStudentsFn(payload);
          return;
        }

        // 2) أو sendNotificationToMany(Audience, payload) أو sendNotificationToMany(payload, Audience)
        const sendToManyFn = notificationApi?.sendNotificationToMany;
        if (typeof sendToManyFn === "function") {
          // ✅ نفس اللي اشتغل مع الإعلان: Audience = Student
          try {
            await sendToManyFn("Student", payload);
            return;
          } catch {
            // بعض النسخ ممكن تكون (payload, Audience)
            await sendToManyFn(payload, "Student");
            return;
          }
        }

        // 3) أو sendToRole(role, payload)
        const sendToRoleFn = notificationApi?.sendToRole;
        if (typeof sendToRoleFn === "function") {
          await sendToRoleFn("Student", payload);
          return;
        }
      } catch (e) {
        console.log("NOTIFY_POLL_ERR:", e?.message || e);
      }
    }, 0);
  };

  // إضافة خيار محليًا
  const addOptionLocal = () => {
    const opt = normalizeText(optionText);
    if (!opt) return;

    if (options.some((x) => x.toLowerCase() === opt.toLowerCase())) {
      showAlert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "الخيار مكرر" : "Duplicate option"
      );
      return;
    }

    setOptions((prev) => [...prev, opt]);
    setOptionText("");
  };

  const removeOptionLocal = (idx) => {
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetForm = async () => {
    setQuestion("");
    setStartTime("");
    setEndTime("");
    setSelectedDays([]);
    setOptions([]);
    setOptionText("");
    setEditingPollId(null);
    try {
      await AsyncStorage.removeItem(DRAFT_KEY);
    } catch {}
  };

  // Draft (فقط لو مش editing)
  useEffect(() => {
    const saveDraft = async () => {
      try {
        if (isEditing) return;
        const draft = { question, startTime, endTime, selectedDays, options };
        await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {}
    };
    saveDraft();
  }, [question, startTime, endTime, selectedDays, options, isEditing]);

  // Load draft
  useEffect(() => {
    const loadDraft = async () => {
      try {
        const raw = await AsyncStorage.getItem(DRAFT_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (d?.question) setQuestion(d.question);
        if (d?.startTime) setStartTime(d.startTime);
        if (d?.endTime) setEndTime(d.endTime);
        if (Array.isArray(d?.selectedDays)) setSelectedDays(d.selectedDays);
        if (Array.isArray(d?.options)) setOptions(d.options);
      } catch {}
    };
    loadDraft();
  }, []);

  const isPollClosed = (p) => Boolean(p?.isClosed ?? p?.IsClosed);
  const pickPollId = (p) =>
    Number(
      pickPollIdFromService?.(p) ??
        p?.id ??
        p?.Id ??
        p?.pollId ??
        p?.PollId ??
        0
    );

  // Create response pollId
  const extractPollId = (createRes) => {
    if (typeof createRes === "number") return createRes;

    const direct =
      createRes?.id ??
      createRes?.pollId ??
      createRes?.Id ??
      createRes?.PollId ??
      createRes?.data?.id ??
      createRes?.data?.pollId ??
      createRes?.data?.Id ??
      createRes?.data?.PollId ??
      null;

    const n = Number(direct);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const loadActivePolls = async () => {
    try {
      setLoadingPolls(true);
      const res = await getActivePolls();
      setActivePolls(normalizeArray(res));
    } catch (e) {
      showAlert(language === "ar" ? "خطأ" : "Error", e.message || "Failed");
    } finally {
      setLoadingPolls(false);
    }
  };

  useEffect(() => {
    loadActivePolls();
  }, []);

  // لو السيرفر ما رجّع id: نعمل fetch ونجيب آخر poll بنفس السؤال للأدمن
  const findLatestCreatedPollId = async (qText) => {
    const q = normalizeText(qText).toLowerCase();
    try {
      const res = await getActivePolls();
      const arr = normalizeArray(res);

      const found = arr
        .slice()
        .reverse()
        .find((x) => {
          const qq = normalizeText(x?.question ?? x?.Question).toLowerCase();
          const aId = Number(x?.adminId ?? x?.AdminId ?? 0);
          return qq === q && aId === Number(adminId);
        });

      return found ? pickPollId(found) : null;
    } catch {
      return null;
    }
  };

  const pushOptionsToServer = async (pollId, opts) => {
    const failed = [];
    for (const opt of opts) {
      try {
        await addOption(pollId, opt);
      } catch (e) {
        failed.push(opt);
        console.log("ADD OPTION ERROR:", e?.message || e);
      }
    }
    return failed;
  };

  const handleCreate = async () => {
    if (!normalizeText(question)) {
      return showAlert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "الرجاء إدخال السؤال" : "Please enter the question"
      );
    }

    if (options.length < 2) {
      return showAlert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "أضيفي خيارين على الأقل للاستطلاع" : "Add at least 2 options"
      );
    }

    if (!normalizeText(startTime) || !validateTime(startTime)) {
      return showAlert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "وقت البداية غير صحيح (HH:MM)" : "Invalid start time (HH:MM)"
      );
    }

    if (!normalizeText(endTime) || !validateTime(endTime)) {
      return showAlert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "وقت النهاية غير صحيح (HH:MM)" : "Invalid end time (HH:MM)"
      );
    }

    const payload = {
      id: 0,
      question: normalizeText(question),
      createdAt: new Date().toISOString(),
      isClosed: false,
      adminId,
    };

    try {
      setSaving(true);

      // 1) create
      const created = await createPoll(payload);
      let pollId = extractPollId(created);

      setCreatedOk(true);
      setTimeout(() => setCreatedOk(false), 1500);

      // 2) fallback pollId
      if (!pollId) {
        pollId = await findLatestCreatedPollId(payload.question);
      }

      if (!pollId) {
        showAlert(
          language === "ar" ? "تنبيه" : "Notice",
          language === "ar"
            ? "تم إنشاء الاستطلاع لكن لم نستطع الحصول على pollId لإضافة الخيارات. لازم الباك اند يرجّع id."
            : "Poll created but we couldn't get pollId to add options. Backend must return id."
        );

        // ✅ إشعار للطلاب حتى لو ما قدرنا نضيف الخيارات
        notifyStudentsFireAndForget(payload.question);

        await resetForm();
        await loadActivePolls();
        return;
      }

      // 3) add options
      const failed = await pushOptionsToServer(pollId, options);

      if (failed.length > 0) {
        showAlert(
          language === "ar" ? "تنبيه" : "Notice",
          language === "ar"
            ? `تم إنشاء الاستطلاع ✅ لكن فشل حفظ بعض الخيارات:\n- ${failed.join("\n- ")}`
            : `Poll created ✅ but some options failed:\n- ${failed.join("\n- ")}`
        );
      } else {
        showAlert(
          language === "ar" ? "نجاح" : "Success",
          language === "ar"
            ? "تم إنشاء الاستطلاع وإضافة الخيارات ✅"
            : "Poll created with options ✅"
        );
      }

      // ✅ إشعار للطلاب (Fire-and-forget) — مهم: NewPoll + Student
      notifyStudentsFireAndForget(payload.question);

      // ✅ بعد الإنشاء، نظف الكاش للخيارات
      setOptionsByPollId((prev) => {
        const next = { ...prev };
        delete next[pollId];
        return next;
      });

      await resetForm();
      await loadActivePolls();
    } catch (e) {
      showAlert(language === "ar" ? "خطأ" : "Error", e.message || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  const handleSelectForEdit = (poll) => {
    const pid = pickPollId(poll);
    if (!pid) return;

    if (isPollClosed(poll)) {
      showAlert(
        language === "ar" ? "تنبيه" : "Notice",
        language === "ar" ? "لا يمكن تعديل استطلاع مغلق 🔒" : "Closed poll cannot be edited 🔒"
      );
      return;
    }

    setEditingPollId(pid);
    setQuestion(normalizeText(poll?.question ?? poll?.Question));
    setOptionText("");
    setOptions([]); // نستخدمها كخيارات جديدة فقط
    showAlert(
      language === "ar" ? "تم" : "Done",
      language === "ar" ? "تم تفعيل وضع التعديل ✏️" : "Edit mode enabled ✏️"
    );
  };

  const handleUpdate = async () => {
    const pid = Number(editingPollId);
    if (!pid) return;

    if (!normalizeText(question)) {
      return showAlert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "الرجاء إدخال السؤال" : "Please enter the question"
      );
    }

    const payload = {
      id: pid,
      question: normalizeText(question),
      createdAt: new Date().toISOString(),
      isClosed: false,
      adminId,
    };

    try {
      setSaving(true);

      await updatePoll(pid, payload);

      if (options.length > 0) {
        const failed = await pushOptionsToServer(pid, options);

        if (failed.length > 0) {
          showAlert(
            language === "ar" ? "تنبيه" : "Notice",
            language === "ar"
              ? `تم تعديل السؤال ✅ لكن فشل إضافة بعض الخيارات:\n- ${failed.join("\n- ")}`
              : `Poll updated ✅ but some options failed:\n- ${failed.join("\n- ")}`
          );
        } else {
          showAlert(
            language === "ar" ? "تم" : "Done",
            language === "ar"
              ? "تم تعديل الاستطلاع وإضافة الخيارات ✅"
              : "Poll updated + options ✅"
          );
        }
      } else {
        showAlert(
          language === "ar" ? "تم" : "Done",
          language === "ar" ? "تم تعديل الاستطلاع ✅" : "Poll updated ✅"
        );
      }

      // ✅ نحدّث كاش الخيارات
      setOptionsByPollId((prev) => {
        const next = { ...prev };
        delete next[pid];
        return next;
      });

      await resetForm();
      await loadActivePolls();
    } catch (e) {
      showAlert(language === "ar" ? "خطأ" : "Error", e.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleClosePoll = (pollId) => {
    const pid = Number(pollId);
    if (!pid) return;

    const doClose = async () => {
      try {
        setSaving(true);
        await closePoll(pid);
        showAlert(
          language === "ar" ? "تم" : "Done",
          language === "ar" ? "تم إغلاق الاستطلاع 🔒" : "Poll closed 🔒"
        );
        await loadActivePolls();
      } catch (e) {
        showAlert(language === "ar" ? "خطأ" : "Error", e.message || "Close failed");
      } finally {
        setSaving(false);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(language === "ar" ? "تأكيد إغلاق الاستطلاع؟" : "Confirm close poll?"))
        doClose();
      return;
    }

    Alert.alert(
      language === "ar" ? "تأكيد الإغلاق" : "Confirm",
      language === "ar" ? "هل تريد إغلاق الاستطلاع؟" : "Close this poll?",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        { text: language === "ar" ? "إغلاق" : "Close", style: "destructive", onPress: doClose },
      ]
    );
  };

  const looksLikeFKDeleteError = (msg) => {
    const m = String(msg || "").toLowerCase();
    return (
      m.includes("foreign key") ||
      m.includes("reference constraint") ||
      m.includes("conflicted with the reference constraint") ||
      m.includes("fk_")
    );
  };

  const handleDeletePoll = (pollId) => {
    const pid = Number(pollId);
    if (!pid) return;

    const doDelete = async () => {
      try {
        setDeletingId(pid);

        await deletePoll(pid);

        showAlert(
          language === "ar" ? "تم" : "Done",
          language === "ar" ? "تم حذف الاستطلاع 🗑️" : "Poll deleted 🗑️"
        );

        if (Number(editingPollId) === pid) {
          await resetForm();
        }

        // ✅ نظف التفاصيل إذا كانت مفتوحة على نفس الاستطلاع
        if (expandedPollId === pid) setExpandedPollId(null);

        setOptionsByPollId((prev) => {
          const next = { ...prev };
          delete next[pid];
          return next;
        });

        await loadActivePolls();
      } catch (e) {
        const msg = e?.message || "";

        if (looksLikeFKDeleteError(msg)) {
          const txtAr =
            "لا يمكن حذف الاستطلاع لأنه مرتبط بخيارات (Options) في قاعدة البيانات.\nسأقوم بإغلاقه بدل الحذف حتى يختفي من قائمة الطالب.";
          const txtEn =
            "Cannot delete poll because it has related Options (FK constraint). I will close it instead so it disappears for students.";

          try {
            await closePoll(pid);
            showAlert(
              language === "ar" ? "تم" : "Done",
              language === "ar" ? `${txtAr}\n\n✅ تم الإغلاق.` : `${txtEn}\n\n✅ Closed.`
            );

            if (Number(editingPollId) === pid) {
              await resetForm();
            }

            if (expandedPollId === pid) setExpandedPollId(null);

            await loadActivePolls();
            return;
          } catch (e2) {
            showAlert(
              language === "ar" ? "خطأ" : "Error",
              language === "ar"
                ? `فشل الحذف وفشل الإغلاق أيضاً.\n\n${e2?.message || ""}`
                : `Delete failed and close failed too.\n\n${e2?.message || ""}`
            );
            return;
          }
        }

        showAlert(
          language === "ar" ? "خطأ" : "Error",
          language === "ar"
            ? `تعذّر حذف الاستطلاع.\n\n${msg}`
            : `Failed to delete poll.\n\n${msg}`
        );
      } finally {
        setDeletingId(null);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(language === "ar" ? "تأكيد حذف الاستطلاع؟" : "Confirm delete poll?"))
        doDelete();
      return;
    }

    Alert.alert(
      language === "ar" ? "تأكيد الحذف" : "Confirm",
      language === "ar" ? "هل تريد حذف الاستطلاع؟" : "Delete this poll?",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        { text: language === "ar" ? "حذف" : "Delete", style: "destructive", onPress: doDelete },
      ]
    );
  };

  // =========================
  // ✅ تحميل خيارات الاستطلاع + نتائج التصويت (voteCount)
  // =========================
  const ensureOptionsLoaded = async (pollId) => {
    const pid = Number(pollId);
    if (!pid) return;

    if (Array.isArray(optionsByPollId[pid]) && optionsByPollId[pid].length) return;
    if (loadingOptionsByPollId[pid]) return;

    try {
      setLoadingOptionsByPollId((prev) => ({ ...prev, [pid]: true }));
      const opts = await getOptionsByPollId(pid);
      setOptionsByPollId((prev) => ({ ...prev, [pid]: normalizeArray(opts) }));
    } catch {
      setOptionsByPollId((prev) => ({ ...prev, [pid]: [] }));
    } finally {
      setLoadingOptionsByPollId((prev) => ({ ...prev, [pid]: false }));
    }
  };

  const toggleDetails = async (pollId) => {
    const pid = Number(pollId);
    if (!pid) return;

    if (expandedPollId === pid) {
      setExpandedPollId(null);
      return;
    }

    setExpandedPollId(pid);
    await ensureOptionsLoaded(pid);
  };

  const computeTotalVotes = (opts) => {
    const arr = normalizeArray(opts);
    return arr.reduce((sum, o) => sum + Number(pickVoteCount(o) || 0), 0);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {isEditing
            ? language === "ar"
              ? "تعديل استطلاع"
              : "Edit Poll"
            : t?.("createPollTitle") || (language === "ar" ? "إنشاء استطلاع" : "Create Poll")}
        </Text>
        <Text style={styles.subtitle}>
          {isEditing
            ? language === "ar"
              ? "عدّلي السؤال ويمكنك إضافة خيارات جديدة"
              : "Edit question and optionally add new options"
            : t?.("createPollSubtitle") ||
              (language === "ar" ? "أنشئ استطلاعاً جديداً للطلاب" : "Create a new poll for students")}
        </Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {t?.("question") || (language === "ar" ? "السؤال" : "Question")}
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder={
              language === "ar"
                ? "مثال: هل تريد إضافة رحلات يوم السبت؟"
                : "Example: Do you want trips on Saturday?"
            }
            value={question}
            onChangeText={setQuestion}
            multiline
            numberOfLines={3}
            placeholderTextColor={colors.muted}
          />
        </View>

        {/* خيارات الاستطلاع */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {language === "ar"
              ? isEditing
                ? "خيارات جديدة (اختياري)"
                : "الخيارات (على الأقل 2)"
              : isEditing
              ? "New options (optional)"
              : "Options (min 2)"}
          </Text>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder={language === "ar" ? "مثال: نعم" : "Example: Yes"}
              value={optionText}
              onChangeText={setOptionText}
              placeholderTextColor={colors.muted}
            />
            <TouchableOpacity style={styles.addOptionBtn} onPress={addOptionLocal}>
              <Text style={styles.addOptionBtnText}>{language === "ar" ? "إضافة" : "Add"}</Text>
            </TouchableOpacity>
          </View>

          {options.length === 0 ? (
            <Text style={{ color: colors.muted, marginTop: 8 }}>
              {language === "ar" ? "أضيفي خيارات هنا." : "Add options here."}
            </Text>
          ) : (
            <View style={{ marginTop: 10 }}>
              {options.map((opt, idx) => (
                <View key={`${opt}-${idx}`} style={styles.optionChip}>
                  <Text style={{ fontWeight: "800", color: colors.text }}>{opt}</Text>
                  <TouchableOpacity onPress={() => removeOptionLocal(idx)}>
                    <Text style={{ color: "#EF4444", fontWeight: "900" }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* الأوقات والأيام (واجهة فقط) */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.label}>{language === "ar" ? "وقت البداية *" : "Start *"}</Text>
            <TextInput
              style={styles.input}
              placeholder="HH:MM (08:00)"
              value={startTime}
              onChangeText={setStartTime}
              placeholderTextColor={colors.muted}
              editable={!isEditing}
            />
          </View>

          <View style={{ width: 10 }} />

          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.label}>{language === "ar" ? "وقت النهاية *" : "End *"}</Text>
            <TextInput
              style={styles.input}
              placeholder="HH:MM (17:00)"
              value={endTime}
              onChangeText={setEndTime}
              placeholderTextColor={colors.muted}
              editable={!isEditing}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {language === "ar" ? "الأيام (اختياري)" : "Days (Optional)"}
          </Text>
          <View style={styles.daysContainer}>
            {days.map((day) => (
              <TouchableOpacity
                key={day}
                style={[
                  styles.dayButton,
                  selectedDays.includes(day) && styles.dayButtonSelected,
                  isEditing && { opacity: 0.6 },
                ]}
                onPress={() => !isEditing && toggleDay(day)}
                disabled={isEditing}
              >
                <Text
                  style={[
                    styles.dayButtonText,
                    selectedDays.includes(day) && styles.dayButtonTextSelected,
                  ]}
                >
                  {day}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {!isEditing ? (
          <TouchableOpacity
            style={[styles.createBtn, saving && { opacity: 0.7 }]}
            onPress={handleCreate}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator />
            ) : (
              <Text style={styles.createBtnText}>
                {language === "ar" ? "إنشاء الاستطلاع" : "Create Poll"}
                {createdOk ? <Text style={{ color: "#16A34A" }}> ✓</Text> : ""}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={{ flexDirection: "row", gap: 10 }}>
            <TouchableOpacity
              style={[styles.updateBtn, saving && { opacity: 0.7 }]}
              onPress={handleUpdate}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator />
              ) : (
                <Text style={styles.updateBtnText}>{language === "ar" ? "حفظ التعديل" : "Save"}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={resetForm} disabled={saving}>
              <Text style={styles.cancelBtnText}>{language === "ar" ? "إلغاء" : "Cancel"}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* قائمة الاستطلاعات */}
      <View style={styles.listBox}>
        <Text style={styles.previewTitle}>{language === "ar" ? "الاستطلاعات" : "Polls"}</Text>

        {loadingPolls ? (
          <View style={{ padding: 12, alignItems: "center" }}>
            <ActivityIndicator />
          </View>
        ) : activePolls.length === 0 ? (
          <Text style={{ color: colors.muted, padding: 8 }}>
            {language === "ar" ? "لا يوجد استطلاعات." : "No polls."}
          </Text>
        ) : (
          activePolls.map((p, idx) => {
            const closed = isPollClosed(p);
            const pid = pickPollId(p);
            const isExpanded = expandedPollId === pid;

            const opts = optionsByPollId[pid] || [];
            const totalVotes = computeTotalVotes(opts);

            return (
              <View key={String(pid || idx)} style={styles.pollCard}>
                <View style={styles.pollRowTop}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => handleSelectForEdit(p)}
                    style={{ flex: 1, paddingRight: 8 }}
                  >
                    <Text style={styles.pollRowText} numberOfLines={2}>
                      • {p?.question ?? p?.Question ?? "Poll"}
                    </Text>

                    <View style={[styles.badge, closed ? styles.badgeClosed : styles.badgeOpen]}>
                      <Text style={styles.badgeText}>
                        {closed
                          ? language === "ar"
                            ? "مغلق 🔒"
                            : "Closed 🔒"
                          : language === "ar"
                          ? "مفتوح ✅"
                          : "Open ✅"}
                      </Text>
                    </View>

                    <Text style={{ color: colors.muted, marginTop: 6, fontSize: 12 }}>
                      {language === "ar" ? "اضغطي للتعديل" : "Tap to edit"}
                    </Text>
                  </TouchableOpacity>

                  <View style={{ gap: 8, alignItems: "flex-end" }}>
                    <TouchableOpacity
                      style={[styles.detailsBtn, saving && { opacity: 0.6 }]}
                      onPress={() => toggleDetails(pid)}
                      disabled={saving}
                    >
                      <Text style={styles.detailsBtnText}>
                        {isExpanded
                          ? language === "ar"
                            ? "إخفاء"
                            : "Hide"
                          : language === "ar"
                          ? "تفاصيل"
                          : "Details"}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.closeBtn, (saving || closed) && { opacity: 0.5 }]}
                      onPress={() => handleClosePoll(pid)}
                      disabled={saving || closed}
                    >
                      <Text style={styles.closeBtnText}>{language === "ar" ? "إغلاق" : "Close"}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.deleteBtn, (deletingId === pid || saving) && { opacity: 0.5 }]}
                      onPress={() => handleDeletePoll(pid)}
                      disabled={saving || deletingId === pid}
                    >
                      <Text style={styles.deleteBtnText}>
                        {deletingId === pid ? "..." : language === "ar" ? "حذف" : "Delete"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {isExpanded ? (
                  <View style={styles.detailsBox}>
                    {loadingOptionsByPollId[pid] ? (
                      <View style={{ paddingVertical: 10, alignItems: "center" }}>
                        <ActivityIndicator />
                      </View>
                    ) : opts.length === 0 ? (
                      <Text style={{ color: colors.muted, fontWeight: "700" }}>
                        {language === "ar" ? "لا توجد خيارات لهذا الاستطلاع." : "No options for this poll."}
                      </Text>
                    ) : (
                      <>
                        <View style={styles.detailsHeader}>
                          <Text style={styles.detailsTitle}>
                            {language === "ar" ? "خيارات الاستطلاع والنتائج" : "Options & Results"}
                          </Text>
                          <Text style={styles.detailsTotal}>
                            {language === "ar"
                              ? `إجمالي الأصوات: ${totalVotes}`
                              : `Total votes: ${totalVotes}`}
                          </Text>
                        </View>

                        {opts.map((o, i) => {
                          const text =
                            pickOptionText?.(o) ||
                            String(o?.text ?? o?.Text ?? o?.option ?? "");
                          const oid = pickOptionId?.(o) || Number(o?.id ?? o?.Id ?? i);
                          const count = Number(pickVoteCount?.(o) ?? o?.voteCount ?? 0);
                          const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;

                          return (
                            <View key={`${pid}-${oid}-${i}`} style={styles.resultRow}>
                              <View style={{ flex: 1 }}>
                                <View style={styles.resultTopLine}>
                                  <Text style={styles.resultText} numberOfLines={1}>
                                    {text || (language === "ar" ? "خيار" : "Option")}
                                  </Text>

                                  <Text style={styles.resultCount}>
                                    {language === "ar"
                                      ? `${count} صوت (${percent}%)`
                                      : `${count} votes (${percent}%)`}
                                  </Text>
                                </View>

                                <View style={styles.progressTrack}>
                                  <View style={[styles.progressFill, { width: `${percent}%` }]} />
                                </View>
                              </View>
                            </View>
                          );
                        })}
                      </>
                    )}

                    <TouchableOpacity
                      style={styles.refreshDetailsBtn}
                      onPress={() => {
                        setOptionsByPollId((prev) => {
                          const next = { ...prev };
                          delete next[pid];
                          return next;
                        });
                        ensureOptionsLoaded(pid);
                      }}
                    >
                      <Text style={styles.refreshDetailsBtnText}>
                        {language === "ar" ? "تحديث النتائج" : "Refresh results"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 24, paddingBottom: 16 },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: colors.muted },

  form: { padding: 24 },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 14, fontWeight: "700", color: colors.text, marginBottom: 8 },

  input: {
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
    color: colors.text,
  },
  textArea: { height: 80, textAlignVertical: "top" },
  row: { flexDirection: "row", alignItems: "center" },

  daysContainer: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  dayButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.card,
  },
  dayButtonSelected: { backgroundColor: colors.primary },
  dayButtonText: { fontSize: 14, color: colors.text, fontWeight: "600" },
  dayButtonTextSelected: { color: "#FFF" },

  addOptionBtn: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
  },
  addOptionBtnText: { color: "#fff", fontWeight: "900" },

  optionChip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  createBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 6,
  },
  createBtnText: { color: "#FFF", fontSize: 16, fontWeight: "900" },

  updateBtn: {
    flex: 1,
    backgroundColor: "#16A34A",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  updateBtnText: { color: "#FFF", fontSize: 16, fontWeight: "900" },

  cancelBtn: {
    width: 120,
    backgroundColor: "#6B7280",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  cancelBtnText: { color: "#FFF", fontSize: 16, fontWeight: "900" },

  listBox: { paddingHorizontal: 24, paddingTop: 0 },
  previewTitle: { fontSize: 18, fontWeight: "800", color: colors.text, marginBottom: 12 },

  pollCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  pollRowTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },

  pollRowText: { color: colors.text, fontWeight: "700" },

  badge: {
    alignSelf: "flex-start",
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeOpen: { backgroundColor: "#DCFCE7" },
  badgeClosed: { backgroundColor: "#FEE2E2" },
  badgeText: { fontWeight: "900", fontSize: 12, color: "#111827" },

  detailsBtn: {
    backgroundColor: "#E5E7EB",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 78,
  },
  detailsBtnText: { color: "#111827", fontWeight: "900" },

  closeBtn: {
    backgroundColor: "#F59E0B",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 78,
  },
  closeBtnText: { color: "#FFF", fontWeight: "900" },

  deleteBtn: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 78,
  },
  deleteBtnText: { color: "#FFF", fontWeight: "900" },

  detailsBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  detailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  detailsTitle: { fontSize: 14, fontWeight: "900", color: colors.text },
  detailsTotal: { fontSize: 12, fontWeight: "900", color: colors.muted },

  resultRow: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  resultTopLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "center",
    marginBottom: 8,
  },
  resultText: { fontWeight: "900", color: colors.text, flex: 1 },
  resultCount: { fontWeight: "900", color: colors.muted },

  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: "#E5E7EB",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: colors.primary,
  },

  refreshDetailsBtn: {
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "#111827",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  refreshDetailsBtnText: { color: "#fff", fontWeight: "900" },
});
