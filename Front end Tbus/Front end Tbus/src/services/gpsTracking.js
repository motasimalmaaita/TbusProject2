import * as Location from "expo-location";
import { Alert } from "react-native";
import { sendLocationUpdate } from "../api/tracking.service";

let watchSubscription = null;
let currentTripId = null;
let currentDriverId = null;
let isTracking = false;
let lastSentLocation = null;
const MIN_DISTANCE_CHANGE = 10;
const UPDATE_INTERVAL = 5000;

export const requestLocationPermission = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      return false;
    }
    return true;
  } catch (error) {
    console.error("Error requesting location permission:", error);
    return false;
  }
};

export const checkLocationEnabled = async () => {
  try {
    const enabled = await Location.hasServicesEnabledAsync();
    return enabled;
  } catch (error) {
    console.error("Error checking location services:", error);
    return false;
  }
};

export const startTracking = async (tripId, driverId = null) => {
  if (isTracking) {
    console.warn("Tracking already started");
    return false;
  }

  const hasPermission = await requestLocationPermission();
  if (!hasPermission) {
    Alert.alert(
      "Permission Denied",
      "Location permission is required for GPS tracking. Please enable it in settings."
    );
    return false;
  }

  const locationEnabled = await checkLocationEnabled();
  if (!locationEnabled) {
    Alert.alert(
      "Location Disabled",
      "Please enable location services in your device settings."
    );
    return false;
  }

  currentTripId = tripId;
  currentDriverId = driverId;
  isTracking = true;

  try {
    watchSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: UPDATE_INTERVAL,
        distanceInterval: MIN_DISTANCE_CHANGE,
      },
      async (location) => {
        const { latitude, longitude } = location.coords;
        const timestamp = new Date().toISOString();

        try {
          await sendLocationUpdate(
            currentTripId,
            latitude,
            longitude,
            timestamp,
            currentDriverId
          );
          lastSentLocation = { latitude, longitude, timestamp };
          console.log("Location update sent:", {
            tripId: currentTripId,
            latitude,
            longitude,
          });
        } catch (error) {
          console.error("Error sending location update:", error);
        }
      }
    );

    console.log("GPS tracking started for trip:", tripId);
    return true;
  } catch (error) {
    console.error("Error starting GPS tracking:", error);
    isTracking = false;
    currentTripId = null;
    currentDriverId = null;
    Alert.alert("Error", "Failed to start GPS tracking. Please try again.");
    return false;
  }
};

export const stopTracking = () => {
  if (watchSubscription) {
    watchSubscription.remove();
    watchSubscription = null;
  }

  isTracking = false;
  const stoppedTripId = currentTripId;
  currentTripId = null;
  currentDriverId = null;
  lastSentLocation = null;

  console.log("GPS tracking stopped for trip:", stoppedTripId);
  return true;
};

export const getTrackingStatus = () => {
  return {
    isTracking,
    tripId: currentTripId,
    driverId: currentDriverId,
    lastLocation: lastSentLocation,
  };
};

export const getCurrentLocation = async () => {
  try {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Error getting current location:", error);
    return null;
  }
};
