// src/screens/PollsScreen.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  getActivePollsWithOptions,
  getOptionsByPollId, // ✅ نجيب الخيارات لو ما كانت جاية ضمن poll
  voteAsync,
} from "../api/poll.service";

import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

const normalizeArray = (x) =>
  Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : [];

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const pickPollId = (p) => toInt(p?.id ?? p?.Id ?? p?.pollId ?? p?.PollId ?? 0);
const pickIsClosed = (p) => Boolean(p?.isClosed ?? p?.IsClosed);

const pickQuestion = (p) =>
  String(p?.question ?? p?.Question ?? p?.text ?? p?.Text ?? "Poll").trim();

const pickOptionId = (o) =>
  toInt(
    o?.id ??
      o?.Id ??
      o?.optionId ??
      o?.OptionId ??
      o?.pollOptionId ??
      o?.PollOptionId ??
      0
  );

const pickOptionText = (o) =>
  String(
    o?.option ??
      o?.Option ??
      o?.text ??
      o?.Text ??
      o?.optionText ??
      o?.OptionText ??
      o?.name ??
      o?.Name ??
      ""
  ).trim();

// ✅ جرّبي تلتقطي الخيارات من أي اسم ممكن داخل poll
const pickOptionsFromPoll = (p) => {
  const candidates = [
    p?.pollOptions,
    p?.PollOptions,
    p?.options,
    p?.Options,
    p?.optionPolls,
    p?.OptionPolls,
    p?.pollOption,
    p?.PollOption,
  ];

  for (const c of candidates) {
    const arr = normalizeArray(c);
    if (arr.length) return arr;
  }
  return [];
};

// =======================
// ✅ studentId helpers (بدون ما نخرب شغل قديم)
// =======================
async function readStudentIdFromStorage() {
  // 1) مفاتيح مباشرة
  const keys = ["@studentId", "studentId", "@StudentId", "StudentId"];
  for (const k of keys) {
    const raw = await AsyncStorage.getItem(k);
    const id = toInt(raw);
    if (id) return id;
  }

  // 2) لو مخزنين user كـ JSON
  const userKeys = ["@user", "user", "@currentUser", "currentUser"];
  for (const k of userKeys) {
    const raw = await AsyncStorage.getItem(k);
    if (!raw) continue;
    try {
      const obj = JSON.parse(raw);
      const id = toInt(
        obj?.studentId ??
          obj?.StudentId ??
          obj?.user?.studentId ??
          obj?.user?.StudentId ??
          0
      );
      if (id) return id;
    } catch {
      // ignore
    }
  }

  return 0;
}

export default function PollsScreen({ route }) {
  const { language } = useLanguage();

  const routeStudentId = toInt(route?.params?.studentId ?? 0);
  const [studentId, setStudentId] = useState(routeStudentId || 0);

  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [votingKey, setVotingKey] = useState(null);

  // ✅ نخزن الخيارات لكل pollId هون
  const [optionsByPollId, setOptionsByPollId] = useState({});
  const [loadingOptions, setLoadingOptions] = useState({}); // pollId -> boolean

  const showAlert = (title, message) => {
    if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  };

  // ✅ إذا ما انبعت studentId من الراوت، نجيبه من AsyncStorage (بعدة مفاتيح)
  useEffect(() => {
    const loadStudentId = async () => {
      try {
        if (routeStudentId) {
          setStudentId(routeStudentId);
          return;
        }
        const id = await readStudentIdFromStorage();
        if (id) setStudentId(id);
      } catch {
        // ignore
      }
    };
    loadStudentId();
  }, [routeStudentId]);

  const loadPolls = async () => {
    try {
      setLoading(true);

      const res = await getActivePollsWithOptions(); // ✅ polls + (maybe options)
      const arr = normalizeArray(res);

      // فقط الاستطلاعات المفتوحة
      const onlyActive = arr.filter((p) => !pickIsClosed(p));
      setPolls(onlyActive);

      // ✅ خزّني الخيارات اللي بالفعل وصلت من الباك ضمن poll (إذا موجودة)
      const seed = {};
      for (const p of onlyActive) {
        const pid = pickPollId(p);
        if (!pid) continue;

        const opts = pickOptionsFromPoll(p);
        if (opts.length) seed[pid] = opts;
      }
      setOptionsByPollId(seed);
    } catch (e) {
      showAlert(language === "ar" ? "خطأ" : "Error", e?.message || "Failed");
      setPolls([]);
      setOptionsByPollId({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolls();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ إذا في استطلاع ما عنده خيارات، نجيبها من endpoint getOptionsByPollId
  const ensureOptionsForPoll = async (poll) => {
    const pid = pickPollId(poll);
    if (!pid) return;

    // إذا عندنا خيارات مسبقاً، لا تعيد fetch
    if (Array.isArray(optionsByPollId[pid]) && optionsByPollId[pid].length) return;

    // إذا أصلاً عم نحملها
    if (loadingOptions[pid]) return;

    try {
      setLoadingOptions((prev) => ({ ...prev, [pid]: true }));

      const fetched = await getOptionsByPollId(pid);
      const arr = normalizeArray(fetched);

      setOptionsByPollId((prev) => ({ ...prev, [pid]: arr }));
    } catch {
      // ما نخرب الشاشة—بس خليها فاضية
      setOptionsByPollId((prev) => ({ ...prev, [pid]: [] }));
    } finally {
      setLoadingOptions((prev) => ({ ...prev, [pid]: false }));
    }
  };

  // ✅ بعد ما polls تتحدث، جيبي خيارات كل Poll اللي ناقصها
  useEffect(() => {
    if (!polls.length) return;

    polls.forEach((p) => {
      const pid = pickPollId(p);
      if (!pid) return;

      const inlineOpts = pickOptionsFromPoll(p);
      const cached = optionsByPollId[pid];

      if ((inlineOpts?.length || 0) === 0 && (!cached || cached.length === 0)) {
        ensureOptionsForPoll(p);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polls]);

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      setOptionsByPollId({});
      setLoadingOptions({});
      await loadPolls();
    } finally {
      setRefreshing(false);
    }
  };

  const ensureStudentIdBeforeVote = async () => {
    if (studentId) return studentId;
    const id = await readStudentIdFromStorage();
    if (id) setStudentId(id);
    return id;
  };

  const handleVote = async (poll, opt) => {
    const pid = pickPollId(poll);
    const oid = pickOptionId(opt);

    // ✅ أهم تعديل: قبل التصويت نحاول نجيب studentId لو مش موجود
    const sid = await ensureStudentIdBeforeVote();

    if (!sid) {
      return showAlert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar"
          ? "studentId غير موجود. لازم يكون محفوظ بعد تسجيل الدخول (مثلاً @studentId)."
          : "Missing studentId. It must be stored after login (e.g., @studentId)."
      );
    }

    if (!pid || !oid) {
      return showAlert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar"
          ? "pollId/optionId غير صحيح. (غالباً الباك ما رجّع id للخيار)"
          : "Invalid pollId/optionId."
      );
    }

    const key = `${pid}-${oid}`;
    try {
      setVotingKey(key);

      // ✅ نرسل sid المؤكد
      await voteAsync(sid, pid, oid);

      showAlert(
        language === "ar" ? "تم" : "Done",
        language === "ar" ? "تم التصويت ✅" : "Voted ✅"
      );

      await loadPolls();
    } catch (e) {
      showAlert(language === "ar" ? "خطأ" : "Error", e?.message || "Vote failed");
    } finally {
      setVotingKey(null);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{language === "ar" ? "الاستطلاعات" : "Polls"}</Text>
        <Text style={styles.subtitle}>
          {language === "ar" ? "شارك في الاستطلاعات اليومية" : "Participate in daily polls"}
        </Text>
      </View>

      {loading ? (
        <View style={{ padding: 20, alignItems: "center" }}>
          <ActivityIndicator />
        </View>
      ) : polls.length === 0 ? (
        <Text style={{ color: colors.muted, paddingHorizontal: 20 }}>
          {language === "ar" ? "لا يوجد استطلاعات فعّالة حالياً." : "No active polls right now."}
        </Text>
      ) : (
        polls.map((p, idx) => {
          const pid = pickPollId(p);
          const q = pickQuestion(p);

          const inlineOpts = pickOptionsFromPoll(p);
          const cachedOpts = optionsByPollId[pid];
          const options = (cachedOpts?.length ? cachedOpts : inlineOpts) || [];

          const isLoadingThisOptions = Boolean(loadingOptions[pid]);

          return (
            <View key={String(pid || idx)} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.question} numberOfLines={2}>
                  {q}
                </Text>

                <View style={[styles.badge, styles.badgeOpen]}>
                  <Text style={styles.badgeText}>{language === "ar" ? "مفتوح" : "Open"}</Text>
                </View>
              </View>

              {isLoadingThisOptions ? (
                <View style={{ marginTop: 12, alignItems: "center" }}>
                  <ActivityIndicator />
                </View>
              ) : options.length === 0 ? (
                <Text style={styles.noOptions}>
                  {language === "ar"
                    ? "لا توجد خيارات لهذا الاستطلاع حالياً."
                    : "No options for this poll yet."}
                </Text>
              ) : (
                <View style={{ marginTop: 12 }}>
                  {options.map((o, i) => {
                    const text = pickOptionText(o);
                    const oid = pickOptionId(o);
                    const key = `${pid}-${oid || i}`;

                    return (
                      <TouchableOpacity
                        key={`${oid || i}-${text || "opt"}`}
                        style={[styles.optionBtn, votingKey === key && { opacity: 0.6 }]}
                        onPress={() => handleVote(p, o)}
                        disabled={votingKey === key}
                      >
                        <Text style={styles.optionText}>
                          {text || (language === "ar" ? "خيار" : "Option")}
                        </Text>
                        {votingKey === key ? <ActivityIndicator /> : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })
      )}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 24, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: "900", color: colors.text },
  subtitle: { marginTop: 6, fontSize: 13, color: colors.muted },

  card: {
    backgroundColor: colors.card,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "center",
  },
  question: { flex: 1, fontSize: 16, fontWeight: "900", color: colors.text },

  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgeOpen: { backgroundColor: "#DCFCE7" },
  badgeText: { fontSize: 12, fontWeight: "900", color: "#111827" },

  noOptions: { marginTop: 12, color: colors.muted, fontWeight: "700" },

  optionBtn: {
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  optionText: { fontWeight: "900", color: colors.text },
});
