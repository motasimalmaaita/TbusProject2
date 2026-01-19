// src/screens/studentComplaintsListScreen.js
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { getStudentComplaints } from "../api/complaint.service";
import { useAuth } from "../contexts/AuthContext";

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export default function ComplaintsListScreen({ route }) {
  const { user } = useAuth();

  const studentId = useMemo(() => {
    const fromRoute = toInt(route?.params?.studentId);
    if (fromRoute) return fromRoute;

    const u = user || {};
    return (
      toInt(u?.studentId ?? u?.StudentId ?? u?.id ?? u?.Id ?? u?.userId ?? u?.UserId) || 1
    );
  }, [route?.params?.studentId, user]);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setError("");
      const data = await getStudentComplaints(studentId);
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || "Failed to load complaints");
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const formatDate = (v) => {
    try {
      if (!v) return "";
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleString();
    } catch {
      return "";
    }
  };

  const renderItem = ({ item }) => {
    const status = item?.status ?? item?.Status ?? "Pending";
    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.title} numberOfLines={1}>
            {item?.title || item?.Title || "Complaint"}
          </Text>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>{String(status)}</Text>
          </View>
        </View>

        <Text style={styles.desc}>{item?.description ?? item?.Description ?? ""}</Text>

        <Text style={styles.meta}>
          #{item?.id ?? item?.Id ?? ""} • {formatDate(item?.createdAt ?? item?.CreatedAt)}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.muted}>Loading complaints...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Complaints</Text>
        <Text style={styles.headerSub}>StudentId: {studentId}</Text>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Error</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item, idx) => String(item?.id ?? item?.Id ?? idx)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<Text style={styles.muted}>No complaints yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  muted: { color: "#666" },

  header: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 6,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#111" },
  headerSub: { fontSize: 12, color: "#666", marginTop: 2 },

  card: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  title: { fontSize: 14, fontWeight: "700", flex: 1 },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "#f4f4f4",
  },
  badgeText: { fontSize: 12, fontWeight: "700", color: "#444" },

  desc: { marginTop: 8, color: "#333" },
  meta: { marginTop: 8, fontSize: 12, color: "#777" },

  errorBox: {
    margin: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ffd2d2",
    backgroundColor: "#fff5f5",
  },
  errorTitle: { fontWeight: "800", marginBottom: 4 },
  errorText: { color: "#b00020" },
});
