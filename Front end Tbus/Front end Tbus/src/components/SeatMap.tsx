import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import colors from "../config/theme";

export interface Seat {
  id: string | number;
  number: number;
  row: number;
  col: number; 
  status: "free" | "reserved";
}

interface SeatMapProps {
  seats: Seat[];
  selectedSeatId: string | number | null;
  onSelectSeat: (seat: Seat) => void;
}

export default function SeatMap({
  seats,
  selectedSeatId,
  onSelectSeat,
}: SeatMapProps) {
  const seatsByRow: { [row: number]: Seat[] } = {};
  seats.forEach((seat) => {
    if (!seatsByRow[seat.row]) seatsByRow[seat.row] = [];
    seatsByRow[seat.row].push(seat);
  });

  Object.keys(seatsByRow).forEach((rowKey) => {
    seatsByRow[Number(rowKey)].sort((a, b) => a.col - b.col);
  });

  const rows = Object.keys(seatsByRow).map(Number).sort((a, b) => a - b);

  const extraSeatsAll = seats
    .filter((s) => s.col === 4)
    .sort((a, b) => Number(a.number) - Number(b.number));

  const renderSeat = (seat: Seat) => {
    const isSelected = selectedSeatId === seat.id;
    const isReserved = seat.status === "reserved";

    const seatStyle: any[] = [styles.seat];
    const textStyle: any[] = [styles.seatNumber];

    if (isReserved) {
      seatStyle.push(styles.seatReserved);
      textStyle.push(styles.seatNumberReserved);
    } else if (isSelected) {
      seatStyle.push(styles.seatSelected);
      textStyle.push(styles.seatNumberSelected);
    } else {
      seatStyle.push(styles.seatFree);
      textStyle.push(styles.seatNumberFree);
    }

    return (
      <TouchableOpacity
        key={seat.id}
        style={seatStyle}
        onPress={() => !isReserved && onSelectSeat(seat)}
        disabled={isReserved}
        activeOpacity={0.85}
      >
        <Text style={textStyle}>{seat.number}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.frontLabel}>Front</Text>

      <View style={styles.busContainer}>
     
        {rows.map((row) => {
          const rowSeats = seatsByRow[row] || [];

        
          const leftSeats = rowSeats
            .filter((s) => s.col === 0 || s.col === 1)
            .sort((a, b) => a.col - b.col);

          const rightSeats = rowSeats
            .filter((s) => s.col === 2 || s.col === 3)
            .sort((a, b) => a.col - b.col);

          return (
            <View key={row} style={styles.row}>
              <View style={styles.seatGroup}>{leftSeats.map(renderSeat)}</View>

              <View style={styles.aisle} />

              <View style={styles.seatGroup}>{rightSeats.map(renderSeat)}</View>
            </View>
          );
        })}

   
        {extraSeatsAll.length > 0 && (
          <View style={styles.bottomExtraRow}>
            {extraSeatsAll.map(renderSeat)}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginVertical: 16,
  },
  frontLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: 8,
  },
  busContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  seatGroup: {
    flexDirection: "row",
    gap: 6,
  },
  aisle: {
    width: 22,
  },

  bottomExtraRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 10,
  },

  seat: {
    width: 26,
    height: 26,
    borderRadius: 3,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  seatFree: {
    backgroundColor: "#FFFFFF",
    borderColor: "#9CA3AF",
  },
  seatReserved: {
    backgroundColor: "#374151",
    borderColor: "#374151",
  },
  seatSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  seatNumber: {
    fontSize: 10,
    fontWeight: "600",
  },
  seatNumberFree: {
    color: colors.text,
  },
  seatNumberReserved: {
    color: "#FFFFFF",
  },
  seatNumberSelected: {
    color: "#FFFFFF",
  },
});
