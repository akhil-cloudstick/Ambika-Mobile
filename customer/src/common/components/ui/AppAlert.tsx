import React, { useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, spacing } from "@/common/theme/tokens";

// --- Types ---

export type AlertButton = {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
};

type AlertEntry = { id: number; title: string; message?: string; buttons: AlertButton[] };

// --- Store ---

let queue: AlertEntry[] = [];
let counter = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return queue[0] ?? null;
}

function dismiss(id: number) {
  queue = queue.filter((a) => a.id !== id);
  emit();
}

// Themed drop-in for Alert.alert (same arguments): callable from hooks and handlers, queued if one is already open.
export function showAlert(title: string, message?: string, buttons: AlertButton[] = [{ text: "OK" }]) {
  counter += 1;
  queue = [...queue, { id: counter, title, message, buttons: buttons.length ? buttons : [{ text: "OK" }] }];
  emit();
}

// --- Helpers ---

function variantFor(button: AlertButton, isOnly: boolean) {
  if (button.style === "destructive") return "danger";
  if (button.style === "cancel" && !isOnly) return "outline";
  return "primary";
}

// --- Component ---

// Mounted once beside SheetHost in RootLayout; renders the head of the showAlert() queue as a bottom sheet.
export function AlertHost() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  if (!current) return null;

  const isOnly = current.buttons.length === 1;

  // Backdrop / back / drag dismiss like the cancel button (or a plain close when there is none).
  function handleClose() {
    if (!current) return;
    dismiss(current.id);
    current.buttons.find((b) => b.style === "cancel")?.onPress?.();
  }

  function handlePress(button: AlertButton) {
    if (!current) return;
    dismiss(current.id);
    button.onPress?.();
  }

  return (
    // Keyed so a queued alert remounts and animates in rather than swapping content in place.
    <BottomSheetModal key={current.id} visible onClose={handleClose} maxHeightPct={60}>
      <View style={styles.body}>
        <ThemedText variant="h2">{current.title}</ThemedText>
        {current.message ? (
          <ThemedText color={colors.muted} style={styles.message}>
            {current.message}
          </ThemedText>
        ) : null}
      </View>
      <View style={current.buttons.length === 2 ? styles.row : styles.stack}>
        {current.buttons.map((button, i) => (
          <GoldButton
            key={`${button.text}-${i}`}
            title={button.text}
            variant={variantFor(button, isOnly)}
            onPress={() => handlePress(button)}
            style={current.buttons.length === 2 ? styles.rowButton : undefined}
          />
        ))}
      </View>
    </BottomSheetModal>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  body: { marginBottom: spacing.xl },
  message: { marginTop: spacing.sm, lineHeight: 21 },
  row: { flexDirection: "row", gap: spacing.sm },
  rowButton: { flex: 1 },
  stack: { gap: spacing.sm },
});
