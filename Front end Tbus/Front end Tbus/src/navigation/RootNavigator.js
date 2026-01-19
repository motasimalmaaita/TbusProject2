// src/navigation/RootNavigator.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Platform, StyleSheet, Text, TouchableOpacity } from "react-native";

import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { setAuthToken } from "../api/client";
import { useLanguage } from "../contexts/LanguageContext";

import AdminDashboard from "../screens/AdminDashboard";
import AnnouncementsScreen from "../screens/AnnouncementsScreen";
import BusScheduleScreen from "../screens/BusScheduleScreen";
import BusTrackingScreen from "../screens/BusTrackingScreen";
import ContactUsScreen from "../screens/ContactUsScreen";
import CreatePoll from "../screens/CreatePoll";
import DriverDashboard from "../screens/DriverDashboard";
import LoginScreen from "../screens/LoginScreen";
import LostItemScreen from "../screens/LostItemScreen";
import ManageBuses from "../screens/ManageBuses";
import ManageLostItems from "../screens/ManageLostItems";
import ManageReservations from "../screens/ManageReservations";
import ManageTrips from "../screens/ManageTrips";
import MyTrips from "../screens/MyTrips";
import PollsScreen from "../screens/PollsScreen";
import SeatReservationScreen from "../screens/SeatReservationScreen";
import StudentHomeScreen from "../screens/StudentHomeScreen";
import SuggestionsScreen from "../screens/SuggestionsScreen";
import TripDetails from "../screens/TripDetails";

import AdminComplaintsAndSuggestions from "../screens/AdminComplaintsAndSuggestions";
import ComplaintsListScreen from "../screens/studentComplaintsListScreen";

// ✅ Notifications
import NotificationsScreen from "../screens/NotificationsScreen";

const Stack = createNativeStackNavigator();

/** ✅ زر تسجيل خروج (HeaderRight) */
function HeaderLogoutButton({ navigation, labelAr = "تسجيل خروج", labelEn = "Logout" }) {
  const { language } = useLanguage();
  const t2 = (ar, en) => (language === "ar" ? ar : en);

  const doLogout = async () => {
    const ok =
      Platform.OS === "web"
        ? window.confirm(t2("هل تريد تسجيل الخروج؟", "Do you want to logout?"))
        : await new Promise((resolve) => {
            Alert.alert(
              t2("تأكيد", "Confirm"),
              t2("هل تريد تسجيل الخروج؟", "Do you want to logout?"),
              [
                { text: t2("إلغاء", "Cancel"), style: "cancel", onPress: () => resolve(false) },
                { text: t2("خروج", "Logout"), style: "destructive", onPress: () => resolve(true) },
              ]
            );
          });

    if (!ok) return;

    // ✅ تنظيف شامل
    await AsyncStorage.multiRemove(["@token", "token", "role", "user"]);
    await setAuthToken(null);

    // ✅ رجوع للّوجين + reset
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  return (
    <TouchableOpacity style={styles.logoutBtn} onPress={doLogout}>
      <Text style={styles.logoutText}>{t2(labelAr, labelEn)}</Text>
    </TouchableOpacity>
  );
}

export default function RootNavigator() {
  const { t } = useLanguage();

  /** ✅ نضيف زر Logout لكل الشاشات ما عدا Login */
  const screenOptions = ({ navigation, route }) => {
    const isLogin = route?.name === "Login";

    return {
      headerShown: true,
      headerRight: () => (isLogin ? null : <HeaderLogoutButton navigation={navigation} />),
    };
  };

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login" screenOptions={screenOptions}>
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: t("lLogin") }} />

        {/* Student */}
        <Stack.Screen name="StudentHome" component={StudentHomeScreen} options={{ title: t("StudentHome") }} />
        <Stack.Screen name="BusSchedule" component={BusScheduleScreen} options={{ title: t("BusSchedule") }} />
        <Stack.Screen name="SeatReservation" component={SeatReservationScreen} options={{ title: t("SeatReservation") }} />
        <Stack.Screen name="BusTracking" component={BusTrackingScreen} options={{ title: t("BusTracking") }} />
        <Stack.Screen name="LostItem" component={LostItemScreen} options={{ title: t("LostItem") }} />
        <Stack.Screen name="Suggestions" component={SuggestionsScreen} options={{ title: t("Suggestions") }} />
        <Stack.Screen name="Polls" component={PollsScreen} options={{ title: t("Polls") }} />
        <Stack.Screen name="Announcements" component={AnnouncementsScreen} options={{ title: t("Announcements") }} />

        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{ title: t("Notifications") || "الإشعارات" }}
        />

        <Stack.Screen
          name="StudentComplaints"
          component={ComplaintsListScreen}
          options={{ title: t("Complaints") || "My Complaints" }}
        />

        {/* Admin */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} options={{ title: t("AdminDashboard") }} />
        <Stack.Screen
          name="AdminComplaintsAndSuggestions"
          component={AdminComplaintsAndSuggestions}
          options={{ title: t("Complaints") || "الشكاوي والاقتراحات" }}
        />
        <Stack.Screen name="ManageReservations" component={ManageReservations} options={{ title: t("ManageReservations") }} />
        <Stack.Screen name="ManageBuses" component={ManageBuses} options={{ title: t("ManageBuses") }} />
        <Stack.Screen name="ManageTrips" component={ManageTrips} options={{ title: t("ManageTrips") || "إدارة الرحلات" }} />
        <Stack.Screen name="CreatePoll" component={CreatePoll} options={{ title: t("CreatePoll") }} />
        <Stack.Screen name="ManageLostItems" component={ManageLostItems} options={{ title: t("ManageLostItems") }} />

        {/* Shared */}
        <Stack.Screen name="ContactUs" component={ContactUsScreen} options={{ title: t("ContactUs") }} />
        <Stack.Screen name="DriverDashboard" component={DriverDashboard} options={{ title: t("DriverDashboard") }} />
        <Stack.Screen name="MyTrips" component={MyTrips} options={{ title: t("MyTrips") || "My Trips" }} />
        <Stack.Screen name="TripDetails" component={TripDetails} options={{ title: t("TripDetails") || "Trip Details" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  logoutBtn: {
    backgroundColor: "#c24545",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginRight: 8,
  },
  logoutText: { color: "#fff", fontWeight: "800", fontSize: 12 },
});
