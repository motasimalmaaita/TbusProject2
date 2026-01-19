// src/screens/ManageBuses.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import colors from "../config/theme";

import {
  addBus,
  deleteBus,
  getAllBuses,
  getBusTrips,
  updateBus,
} from "../api/bus.service";

const DUMMY_DRIVERS = ["أحمد علي", "محمد حسن", "خالد عمر", "علي أحمد", "حسن محمد"];

// ✅ Local meta (driver + busNumber) since backend doesn't expose driver & sometimes busNumber
const BUS_META_KEY = "@admin_bus_meta";
// shape: { [busId]: { driver: string, busNumber: string } }

export default function ManageBuses() {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [editingBusId, setEditingBusId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Edit form (UI)
  const [newDriver, setNewDriver] = useState("");
  const [newSeats, setNewSeats] = useState("");
  const [newBusNumberEdit, setNewBusNumberEdit] = useState(""); // ✅ editable bus number (optional)

  // Add form (UI)
  const [showAddBus, setShowAddBus] = useState(false);
  const [newBusNumber, setNewBusNumber] = useState("");
  const [newBusDriver, setNewBusDriver] = useState(""); // UI only (stored locally)
  const [newBusSeats, setNewBusSeats] = useState("");

  const showAlert = (title, message) => {
    if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  };

  const readBusMeta = async () => {
    try {
      const raw = await AsyncStorage.getItem(BUS_META_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const writeBusMeta = async (meta) => {
    try {
      await AsyncStorage.setItem(BUS_META_KEY, JSON.stringify(meta || {}));
    } catch {}
  };

  // normalize any bus object from backend
  const normalizeBus = (b) => {
    const id = b?.id ?? b?.Id ?? b?.busId ?? b?.BusId;
    const busNumber =
      b?.busNumber ?? b?.BusNumber ?? b?.number ?? b?.Number ?? "";
    const capacity =
      b?.capacity ?? b?.Capacity ?? b?.totalSeats ?? b?.TotalSeats ?? 0;

    // driver isn't in swagger -> keep for UI if exists
    const driver = b?.driver ?? b?.Driver ?? "";

    return {
      raw: b,
      id: Number(id),
      busNumber: String(busNumber || ""),
      driver: String(driver || ""),
      totalSeats: Number(capacity || 0),
      route: b?.route ?? b?.Route ?? "",
      currentLocation: b?.currentLocation ?? b?.CurrentLocation ?? "",
      availableSeats: b?.availableSeats ?? b?.AvailableSeats ?? null,
    };
  };

  const loadBuses = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      const meta = await readBusMeta();
      const res = await getAllBuses();
      const arr = Array.isArray(res) ? res : [];

      setBuses(
        arr.map((b) => {
          const nb = normalizeBus(b);
          const local = meta?.[nb.id] || {};

          const busNumber = nb.busNumber?.trim()
            ? nb.busNumber
            : local.busNumber?.trim()
            ? local.busNumber
            : `Bus ${nb.id}`;

          const driver = nb.driver?.trim()
            ? nb.driver
            : local.driver?.trim()
            ? local.driver
            : "";

          return { ...nb, busNumber, driver };
        })
      );
    } catch (e) {
      showAlert("خطأ", e.message || "فشل تحميل الباصات");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // first load
  useEffect(() => {
    loadBuses();
  }, []);

  // reload whenever screen is focused
  useFocusEffect(
    useCallback(() => {
      loadBuses(true);
    }, [])
  );

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await loadBuses(true);
    } finally {
      setRefreshing(false);
    }
  };

  // ========= Edit =========
  const handleEdit = (bus) => {
    setEditingBusId(bus.id);
    setNewDriver(bus.driver || "");
    setNewSeats(String(bus.totalSeats || ""));
    setNewBusNumberEdit(bus.busNumber || ""); // ✅
  };

  const handleCancel = () => {
    setEditingBusId(null);
    setNewDriver("");
    setNewSeats("");
    setNewBusNumberEdit("");
  };

  const handleSave = async (bus) => {
    const seats = Number(newSeats);
    if (!seats || seats <= 0) {
      return showAlert("تنبيه", "الرجاء إدخال عدد مقاعد صحيح");
    }

    const editedBusNumber = (newBusNumberEdit || "").trim();
    const finalBusNumber = editedBusNumber || bus.busNumber || `Bus ${bus.id}`;

    // swagger body:
    // { id, busNumber, route, currentLocation, capacity, availableSeats }
    const payload = {
      id: bus.id,
      busNumber: finalBusNumber,
      route: bus.route || "",
      currentLocation: bus.currentLocation || "",
      capacity: seats,
      availableSeats:
        bus.availableSeats !== null && bus.availableSeats !== undefined
          ? Number(bus.availableSeats)
          : seats,
    };

    try {
      setLoading(true);
      await updateBus(bus.id, payload);

      // ✅ store locally (driver + busNumber)
      const meta = await readBusMeta();
      meta[bus.id] = {
        ...(meta[bus.id] || {}),
        driver: newDriver.trim(),
        busNumber: finalBusNumber,
      };
      await writeBusMeta(meta);

      // Update UI immediately
      setBuses((prev) =>
        prev.map((x) =>
          x.id === bus.id
            ? {
                ...x,
                totalSeats: seats,
                driver: newDriver.trim(),
                busNumber: finalBusNumber,
              }
            : x
        )
      );

      setEditingBusId(null);
      setNewDriver("");
      setNewSeats("");
      setNewBusNumberEdit("");

      showAlert("نجح", "تم تحديث بيانات الباص بنجاح ✅");
    } catch (e) {
      showAlert("خطأ", e.message || "فشل تحديث الباص");
    } finally {
      setLoading(false);
    }
  };

  // ========= Delete (SAFE) =========
  const safeDeleteBus = async (bus) => {
    if (deletingId) return;
    setDeletingId(bus.id);

    try {
      const tripsRes = await getBusTrips(bus.id);
      const trips = Array.isArray(tripsRes)
        ? tripsRes
        : Array.isArray(tripsRes?.data)
        ? tripsRes.data
        : [];

      if (trips.length > 0) {
        showAlert(
          "لا يمكن الحذف",
          `هذا الباص مرتبط بـ ${trips.length} رحلة/رحلات.\n\nافصلي الربط أو ألغِ الرحلات أولاً قبل الحذف.`
        );
        return;
      }

      await deleteBus(bus.id);
      setBuses((prev) => prev.filter((x) => x.id !== bus.id));

      // ✅ remove local meta
      const meta = await readBusMeta();
      if (meta?.[bus.id]) {
        delete meta[bus.id];
        await writeBusMeta(meta);
      }

      showAlert("تم", "تم حذف الباص ✅");
    } catch (e) {
      showAlert("خطأ", e.message || "فشل حذف الباص");
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDelete = (bus) => {
    const doDelete = () => safeDeleteBus(bus);

    if (Platform.OS === "web") {
      if (window.confirm(`هل تريد حذف ${bus.busNumber}؟`)) doDelete();
      return;
    }

    Alert.alert("تأكيد الحذف", `هل تريد حذف ${bus.busNumber}؟`, [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف", style: "destructive", onPress: doDelete },
    ]);
  };

  // ========= Add =========
  const handleAddBus = async () => {
    const seats = Number(newBusSeats);
    const busNumber = newBusNumber.trim();
    const driverName = newBusDriver.trim();

    if (!busNumber || !seats || seats <= 0) {
      return showAlert("تنبيه", "الرجاء إدخال رقم الباص وعدد المقاعد بشكل صحيح");
    }

    const payload = {
      id: 0,
      busNumber,
      route: "",
      currentLocation: "",
      capacity: seats,
      availableSeats: seats,
    };

    try {
      setLoading(true);
      await addBus(payload);

      // reload from server to get real id
      await loadBuses(true);

      // ✅ save driver + busNumber locally for the newly created bus
      // We don't know id from response (backend), so we try to match by busNumber
      try {
        const meta = await readBusMeta();
        const found = buses
          .slice()
          .reverse()
          .find((b) => String(b.busNumber).trim() === busNumber);

        if (found?.id) {
          meta[found.id] = { driver: driverName, busNumber };
          await writeBusMeta(meta);
        }
      } catch {}

      setNewBusNumber("");
      setNewBusDriver("");
      setNewBusSeats("");
      setShowAddBus(false);

      showAlert("نجح", "تم إضافة الباص بنجاح ✅");
    } catch (e) {
      showAlert("خطأ", e.message || "فشل إضافة الباص");
    } finally {
      setLoading(false);
    }
  };

  const summary = useMemo(() => {
    const totalSeats = buses.reduce(
      (sum, b) => sum + (Number(b.totalSeats) || 0),
      0
    );
    const driversCount = new Set(
      buses.map((b) => (b.driver || "").trim()).filter(Boolean)
    ).size;
    return { totalSeats, driversCount };
  }, [buses]);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>إدارة الباصات</Text>
        <Text style={styles.subtitle}>أضف الباصات وحدد بياناتها</Text>
      </View>

      {/* Add Bus */}
      <View style={styles.addBusSection}>
        {!showAddBus ? (
          <TouchableOpacity
            style={styles.addBusButton}
            onPress={() => setShowAddBus(true)}
            disabled={loading || !!deletingId}
          >
            <Text style={styles.addBusButtonText}>+ إضافة باص جديد</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.addBusForm}>
            <Text style={styles.addBusTitle}>إضافة باص جديد</Text>

            <TextInput
              style={styles.input}
              placeholder="رقم الباص (مثال: Bus 9)"
              value={newBusNumber}
              onChangeText={setNewBusNumber}
              placeholderTextColor={colors.muted}
            />

            <TextInput
              style={styles.input}
              placeholder="اسم السائق)"
              value={newBusDriver}
              onChangeText={setNewBusDriver}
              placeholderTextColor={colors.muted}
            />

            <TextInput
              style={styles.input}
              placeholder="عدد المقاعد (مثال: 40)"
              value={newBusSeats}
              onChangeText={setNewBusSeats}
              keyboardType="numeric"
              placeholderTextColor={colors.muted}
            />

            <View style={styles.addBusActions}>
              <TouchableOpacity
                style={[
                  styles.addBusSaveButton,
                  (loading || deletingId) && { opacity: 0.7 },
                ]}
                onPress={handleAddBus}
                disabled={loading || !!deletingId}
              >
                <Text style={styles.addBusSaveButtonText}>
                  {loading ? "..." : "إضافة"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.addBusCancelButton}
                onPress={() => {
                  setShowAddBus(false);
                  setNewBusNumber("");
                  setNewBusDriver("");
                  setNewBusSeats("");
                }}
                disabled={loading || !!deletingId}
              >
                <Text style={styles.addBusCancelButtonText}>إلغاء</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Loading */}
      {loading && buses.length === 0 ? (
        <View style={{ padding: 24, alignItems: "center" }}>
          <ActivityIndicator size="large" />
        </View>
      ) : null}

      {/* Buses List */}
      <View style={styles.busesList}>
        {buses.map((bus) => {
          const isDeletingThis = deletingId === bus.id;

          return (
            <View key={String(bus.id)} style={styles.busCard}>
              <View style={styles.busHeader}>
                <Text style={styles.busNumber}>{bus.busNumber}</Text>

                <TouchableOpacity
                  style={[
                    styles.smallBtn,
                    styles.deleteBtn,
                    (loading || deletingId) && { opacity: 0.8 },
                  ]}
                  onPress={() => confirmDelete(bus)}
                  disabled={loading || !!deletingId}
                >
                  <Text style={styles.smallBtnText}>
                    {isDeletingThis ? "..." : "حذف"}
                  </Text>
                </TouchableOpacity>
              </View>

              {editingBusId === bus.id ? (
                <View style={styles.editForm}>
                  {/* ✅ Bus number (optional) */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>رقم الباص (اختياري)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder={`مثال: ${bus.busNumber || `Bus ${bus.id}`}`}
                      value={newBusNumberEdit}
                      onChangeText={setNewBusNumberEdit}
                      placeholderTextColor={colors.muted}
                    />
                    <Text style={styles.helperText}>
                      إذا تركتيه فاضي راح يضل نفس الرقم الحالي.
                    </Text>
                  </View>

                  {/* Driver (local only) */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>السائق </Text>
                    <TextInput
                      style={styles.input}
                      placeholder="مثال: محمد يونس"
                      value={newDriver}
                      onChangeText={setNewDriver}
                      placeholderTextColor={colors.muted}
                    />

                    <Text style={styles.helperText}>
                      يمكنك اختيار من القائمة أو إدخال اسم جديد
                    </Text>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.driverSelectorContainer}
                    >
                      <View style={styles.driverSelector}>
                        {DUMMY_DRIVERS.map((driver) => (
                          <TouchableOpacity
                            key={driver}
                            style={[
                              styles.driverOption,
                              newDriver === driver && styles.driverOptionSelected,
                            ]}
                            onPress={() => setNewDriver(driver)}
                            disabled={loading || !!deletingId}
                          >
                            <Text
                              style={[
                                styles.driverText,
                                newDriver === driver && styles.driverTextSelected,
                              ]}
                            >
                              {driver}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>

                  {/* Seats */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>عدد المقاعد *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="مثال: 40"
                      value={newSeats}
                      onChangeText={setNewSeats}
                      keyboardType="numeric"
                      placeholderTextColor={colors.muted}
                    />
                  </View>

                  <View style={styles.editActions}>
                    <TouchableOpacity
                      style={[
                        styles.saveButton,
                        (loading || deletingId) && { opacity: 0.7 },
                      ]}
                      onPress={() => handleSave(bus)}
                      disabled={loading || !!deletingId}
                    >
                      <Text style={styles.saveButtonText}>حفظ</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={handleCancel}
                      disabled={loading || !!deletingId}
                    >
                      <Text style={styles.cancelButtonText}>إلغاء</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.busInfo}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>👤 السائق:</Text>
                    <Text style={styles.infoValue}>{bus.driver ? bus.driver : "—"}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>🪑 عدد المقاعد:</Text>
                    <Text style={styles.infoValue}>{bus.totalSeats || 0}</Text>
                  </View>
                </View>
              )}

              {editingBusId !== bus.id && (
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEdit(bus)}
                  disabled={loading || !!deletingId}
                >
                  <Text style={styles.editButtonText}>✏️ تعديل</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>

      {/* Summary */}
      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>ملخص الباصات</Text>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>إجمالي الباصات:</Text>
          <Text style={styles.summaryValue}>{buses.length}</Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>إجمالي المقاعد:</Text>
          <Text style={styles.summaryValue}>{summary.totalSeats}</Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>عدد السائقين:</Text>
          <Text style={styles.summaryValue}>{summary.driversCount}</Text>
        </View>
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

  addBusSection: { padding: 24, paddingTop: 0 },
  addBusButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
  },
  addBusButtonText: { color: "#FFF", fontSize: 16, fontWeight: "700" },

  addBusForm: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  addBusTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 16 },
  addBusActions: { flexDirection: "row", gap: 8, marginTop: 8 },
  addBusSaveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  addBusSaveButtonText: { color: "#FFF", fontWeight: "600", fontSize: 14 },
  addBusCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.muted,
    alignItems: "center",
  },
  addBusCancelButtonText: { color: colors.text, fontWeight: "600", fontSize: 14 },

  busesList: { padding: 24, paddingTop: 0 },
  busCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  busHeader: {
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  busNumber: { fontSize: 22, fontWeight: "700", color: colors.primary },

  busInfo: { marginBottom: 12 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  infoLabel: { fontSize: 14, color: colors.muted },
  infoValue: { fontSize: 14, fontWeight: "500", color: colors.text },

  editForm: { marginBottom: 12 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },

  input: {
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
  },

  helperText: { fontSize: 12, color: colors.muted, marginTop: 4, marginBottom: 8 },
  driverSelectorContainer: { marginTop: 8 },
  driverSelector: { flexDirection: "row", gap: 8 },
  driverOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.muted,
    backgroundColor: colors.background,
  },
  driverOptionSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  driverText: { fontSize: 14, fontWeight: "600", color: colors.text },
  driverTextSelected: { color: "#FFF" },

  editActions: { flexDirection: "row", gap: 8 },
  saveButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  saveButtonText: { color: "#FFF", fontWeight: "600", fontSize: 14 },
  cancelButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.muted,
    alignItems: "center",
  },
  cancelButtonText: { color: colors.text, fontWeight: "600", fontSize: 14 },

  editButton: {
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  editButtonText: { color: "#FFF", fontWeight: "600", fontSize: 14 },

  summary: { margin: 24, marginTop: 0, padding: 16, backgroundColor: colors.card, borderRadius: 12 },
  summaryTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 12 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  summaryLabel: { fontSize: 14, color: colors.muted },
  summaryValue: { fontSize: 14, fontWeight: "600", color: colors.primary },

  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  deleteBtn: { backgroundColor: "#EF4444" },
  smallBtnText: { color: "#FFF", fontWeight: "800", fontSize: 12 },
});
