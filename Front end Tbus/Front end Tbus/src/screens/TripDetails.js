import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { getTripDetails } from "../api/driver.service";
import PrimaryButton from "../components/PrimaryButton";
import colors from "../config/theme";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import {
  getTrackingStatus,
  startTracking,
  stopTracking,
} from "../services/gpsTracking";

export default function TripDetails({ route, navigation }) {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { tripId } = route.params || {};
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trackingStatus, setTrackingStatus] = useState(null);

  useEffect(() => {
    loadTripDetails();
    checkTrackingStatus();
    const interval = setInterval(checkTrackingStatus, 2000);
    return () => clearInterval(interval);
  }, [tripId]);

  const loadTripDetails = async () => {
    try {
      setLoading(true);
      const tripData = await getTripDetails(tripId);
      setTrip(tripData);
    } catch (error) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar"
          ? "فشل تحميل تفاصيل الرحلة"
          : "Failed to load trip details"
      );
    } finally {
      setLoading(false);
    }
  };

  const checkTrackingStatus = () => {
    const status = getTrackingStatus();
    setTrackingStatus(status);
    if (status.isTracking && status.tripId === tripId) {
      setTrip((prev) => (prev ? { ...prev, status: "In Progress" } : null));
    }
  };

  const handleStartTrip = async () => {
    const driverId = user?.id || user?.driverId || null;
    const success = await startTracking(tripId, driverId);

    if (success) {
      setTrip((prev) => (prev ? { ...prev, status: "In Progress" } : null));
      Alert.alert(
        language === "ar" ? "تم" : "Success",
        language === "ar"
          ? "تم بدء الرحلة وتم تفعيل GPS"
          : "Trip started and GPS tracking enabled"
      );
    }
  };

  const handleEndTrip = () => {
    Alert.alert(
      language === "ar" ? "تأكيد" : "Confirm",
      language === "ar"
        ? "هل تريد إنهاء الرحلة وإيقاف GPS؟"
        : "Do you want to end the trip and stop GPS tracking?",
      [
        {
          text: language === "ar" ? "إلغاء" : "Cancel",
          style: "cancel",
        },
        {
          text: language === "ar" ? "إنهاء" : "End",
          onPress: () => {
            stopTracking();
            setTrip((prev) => (prev ? { ...prev, status: "Completed" } : null));
            Alert.alert(
              language === "ar" ? "تم" : "Success",
              language === "ar" ? "تم إنهاء الرحلة" : "Trip ended successfully"
            );
          },
        },
      ]
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString(language === "ar" ? "ar-SA" : "en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusText = (status) => {
    if (trackingStatus?.isTracking && trackingStatus.tripId === tripId) {
      return language === "ar" ? "قيد التنفيذ" : "In Progress";
    }
    switch (status) {
      case "In Progress":
        return language === "ar" ? "قيد التنفيذ" : "In Progress";
      case "Completed":
        return language === "ar" ? "مكتملة" : "Completed";
      case "Not Started":
      default:
        return language === "ar" ? "لم تبدأ" : "Not Started";
    }
  };

  const isTrackingActive =
    trackingStatus?.isTracking && trackingStatus.tripId === tripId;
  const canStart = trip?.status === "Not Started" && !isTrackingActive;
  const canEnd = trip?.status === "In Progress" || isTrackingActive;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {language === "ar" ? "الرحلة غير موجودة" : "Trip not found"}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {language === "ar" ? "تفاصيل الرحلة" : "Trip Details"}
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.infoRow}>
          <Text style={styles.label}>
            {language === "ar" ? "🚌 الباص:" : "🚌 Bus:"}
          </Text>
          <Text style={styles.value}>{trip.busNumber || "-"}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>
            {language === "ar" ? "📍 المسار:" : "📍 Route:"}
          </Text>
          <Text style={styles.value}>{trip.route || "-"}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>
            {language === "ar" ? "📅 التاريخ:" : "📅 Date:"}
          </Text>
          <Text style={styles.value}>{formatDate(trip.date)}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>
            {language === "ar" ? "🕐 الوقت:" : "🕐 Time:"}
          </Text>
          <Text style={styles.value}>{trip.time || "-"}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>
            {language === "ar" ? "📊 الحالة:" : "📊 Status:"}
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  isTrackingActive || trip.status === "In Progress"
                    ? colors.primary
                    : trip.status === "Completed"
                    ? colors.success
                    : colors.muted,
              },
            ]}
          >
            <Text style={styles.statusText}>{getStatusText(trip.status)}</Text>
          </View>
        </View>

        {trip.tripId && (
          <View style={styles.infoRow}>
            <Text style={styles.label}>
              {language === "ar" ? "🆔 رقم الرحلة:" : "🆔 Trip ID:"}
            </Text>
            <Text style={styles.value}>{trip.tripId}</Text>
          </View>
        )}

        {isTrackingActive && (
          <View style={styles.trackingIndicator}>
            <View style={styles.trackingDot} />
            <Text style={styles.trackingText}>
              {language === "ar"
                ? "GPS مفعّل - يتم تتبع الموقع"
                : "GPS Active - Location tracking enabled"}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.buttonContainer}>
        {canStart && (
          <PrimaryButton
            title={
              language === "ar"
                ? "بدء الرحلة (تفعيل GPS)"
                : "Start Trip (Enable GPS)"
            }
            onPress={handleStartTrip}
          />
        )}

        {canEnd && (
          <PrimaryButton
            title={
              language === "ar"
                ? "إنهاء الرحلة (إيقاف GPS)"
                : "End Trip (Stop GPS)"
            }
            onPress={handleEndTrip}
            style={styles.endButton}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  },
  card: {
    backgroundColor: colors.card,
    marginHorizontal: 24,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    color: colors.muted,
    flex: 1,
  },
  value: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 2,
    textAlign: "right",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFF",
  },
  trackingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    padding: 12,
    backgroundColor: colors.primary + "20",
    borderRadius: 8,
  },
  trackingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
    marginRight: 8,
  },
  trackingText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "600",
  },
  buttonContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
    gap: 12,
  },
  endButton: {
    backgroundColor: colors.danger,
  },
  errorText: {
    fontSize: 16,
    color: colors.muted,
  },
});
