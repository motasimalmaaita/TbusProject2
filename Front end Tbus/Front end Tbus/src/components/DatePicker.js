import { useState } from "react";
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

let DateTimePicker;
try {
  DateTimePicker = require("@react-native-community/datetimepicker").default;
} catch (e) {
  DateTimePicker = null;
}

export default function DatePickerComponent({
  value,
  onChange,
  placeholder,
  label,
}) {
  const { language } = useLanguage();
  const [showPicker, setShowPicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    value ? new Date(value) : new Date()
  );

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatDateDisplay = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);

    const options = {
      year: "numeric",
      month: "long",
      day: "numeric",
      calendar: "gregory",
    };

    if (language === "ar") {
      const months = [
        "يناير",
        "فبراير",
        "مارس",
        "أبريل",
        "مايو",
        "يونيو",
        "يوليو",
        "أغسطس",
        "سبتمبر",
        "أكتوبر",
        "نوفمبر",
        "ديسمبر",
      ];
      const day = date.getDate();
      const month = months[date.getMonth()];
      const year = date.getFullYear();
      return `${day} ${month} ${year}`;
    } else {
      return date.toLocaleDateString("en-US", options);
    }
  };

  const handleDateChange = (event, date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
    }

    if (date) {
      setSelectedDate(date);
      const formattedDate = formatDate(date);
      onChange(formattedDate);
    }

    if (Platform.OS === "ios") {
      setShowPicker(false);
    }
  };

  const displayValue = value ? formatDateDisplay(value) : placeholder;

  //هون الفكره تبعتي حتى لو المكتبة مش موجودة التطبيق يظل شغال
  if (!DateTimePicker) {
    return (
      <View>
        {label && <Text style={styles.label}>{label}</Text>}
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowPicker(true)}
        >
          <Text style={[styles.dateText, !value && styles.placeholderText]}>
            {displayValue || placeholder}
          </Text>
          <Text style={styles.calendarIcon}>📅</Text>
        </TouchableOpacity>

        <Modal
          visible={showPicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {language === "ar" ? "اختر التاريخ" : "Select Date"}
              </Text>
              <SimpleDatePicker
                selectedDate={selectedDate}
                onDateChange={(date) => {
                  setSelectedDate(date);
                  const formattedDate = formatDate(date);
                  onChange(formattedDate);
                }}
                language={language}
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={() => setShowPicker(false)}
                >
                  <Text style={styles.modalButtonText}>
                    {language === "ar" ? "إلغاء" : "Cancel"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonConfirm]}
                  onPress={() => {
                    const formattedDate = formatDate(selectedDate);
                    onChange(formattedDate);
                    setShowPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalButtonText,
                      styles.modalButtonTextConfirm,
                    ]}
                  >
                    {language === "ar" ? "تأكيد" : "Confirm"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View>
      {label && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity
        style={styles.dateButton}
        onPress={() => setShowPicker(true)}
      >
        <Text style={[styles.dateText, !value && styles.placeholderText]}>
          {displayValue || placeholder}
        </Text>
        <Text style={styles.calendarIcon}>📅</Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={handleDateChange}
          minimumDate={new Date(2020, 0, 1)}
          maximumDate={new Date(2030, 11, 31)}
        />
      )}

      {Platform.OS === "ios" && showPicker && (
        <View style={styles.iosButtons}>
          <TouchableOpacity
            style={styles.iosButton}
            onPress={() => setShowPicker(false)}
          >
            <Text style={styles.iosButtonText}>
              {language === "ar" ? "إلغاء" : "Cancel"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iosButton, styles.iosButtonConfirm]}
            onPress={() => setShowPicker(false)}
          >
            <Text style={[styles.iosButtonText, styles.iosButtonTextConfirm]}>
              {language === "ar" ? "تأكيد" : "Confirm"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// Date Picker بسيط بدون مكتبة
function SimpleDatePicker({ selectedDate, onDateChange, language }) {
  const [currentDate, setCurrentDate] = useState(selectedDate);
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();
  const currentDay = currentDate.getDate();

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

  const months =
    language === "ar"
      ? [
          "يناير",
          "فبراير",
          "مارس",
          "أبريل",
          "مايو",
          "يونيو",
          "يوليو",
          "أغسطس",
          "سبتمبر",
          "أكتوبر",
          "نوفمبر",
          "ديسمبر",
        ]
      : [
          "January",
          "February",
          "March",
          "April",
          "May",
          "June",
          "July",
          "August",
          "September",
          "October",
          "November",
          "December",
        ];

  const weekDays =
    language === "ar"
      ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"]
      : ["S", "M", "T", "W", "T", "F", "S"];

  const changeMonth = (delta) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentMonth + delta);
    setCurrentDate(newDate);
  };

  const changeYear = (delta) => {
    const newDate = new Date(currentDate);
    newDate.setFullYear(currentYear + delta);
    setCurrentDate(newDate);
  };

  const selectDay = (day) => {
    const newDate = new Date(currentYear, currentMonth, day);
    setCurrentDate(newDate);
    onDateChange(newDate);
  };

  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day);
  }

  return (
    <View style={styles.simplePicker}>
      <View style={styles.pickerHeader}>
        <TouchableOpacity onPress={() => changeYear(-1)}>
          <Text style={styles.pickerButton}>{"<<"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => changeMonth(-1)}>
          <Text style={styles.pickerButton}>{"<"}</Text>
        </TouchableOpacity>
        <Text style={styles.pickerMonthYear}>
          {months[currentMonth]} {currentYear}
        </Text>
        <TouchableOpacity onPress={() => changeMonth(1)}>
          <Text style={styles.pickerButton}>{">"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => changeYear(1)}>
          <Text style={styles.pickerButton}>{">>"}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.weekDaysRow}>
        {weekDays.map((day, index) => (
          <View key={index} style={styles.weekDay}>
            <Text style={styles.weekDayText}>{day}</Text>
          </View>
        ))}
      </View>
      <View style={styles.daysGrid}>
        {days.map((day, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.dayCell,
              day === currentDay && styles.dayCellSelected,
              !day && styles.dayCellEmpty,
            ]}
            onPress={() => day && selectDay(day)}
            disabled={!day}
          >
            {day && (
              <Text
                style={[
                  styles.dayText,
                  day === currentDay && styles.dayTextSelected,
                ]}
              >
                {day}
              </Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
  },
  dateButton: {
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dateText: {
    fontSize: 16,
    color: colors.text,
    flex: 1,
  },
  placeholderText: {
    color: colors.muted,
  },
  calendarIcon: {
    fontSize: 20,
    marginLeft: 8,
  },
  iosButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    gap: 12,
  },
  iosButton: {
    flex: 1,
    padding: 12,
    backgroundColor: colors.card,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  iosButtonConfirm: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iosButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  iosButtonTextConfirm: {
    color: "#FFF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    width: "90%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 20,
    textAlign: "center",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  modalButtonConfirm: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  modalButtonTextConfirm: {
    color: "#FFF",
  },
  simplePicker: {
    padding: 10,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  pickerButton: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
    padding: 8,
  },
  pickerMonthYear: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  weekDaysRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  weekDay: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  weekDayText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    margin: 2,
  },
  dayCellEmpty: {
    opacity: 0,
  },
  dayCellSelected: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
  dayTextSelected: {
    color: "#FFF",
    fontWeight: "700",
  },
});
