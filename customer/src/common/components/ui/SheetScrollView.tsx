import React, { useContext, useMemo, useSyncExternalStore } from "react";
import { ScrollView } from "react-native";

import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { SheetScrollContext } from "@/common/components/ui/BottomSheetModal";

import type { ScrollViewProps } from "react-native";
import type { ScrollLock } from "@/common/components/ui/BottomSheetModal";

const NO_LOCK: ScrollLock = { get: () => false, set: () => {}, subscribe: () => () => {} };

// Use for scrollable content inside a BottomSheetModal: pulling down while at the top closes the sheet instead of
// bouncing the list. Outside a sheet it behaves like a plain ScrollView.
export function SheetScrollView(props: ScrollViewProps) {
  const ctx = useContext(SheetScrollContext);
  const native = useMemo(() => (ctx ? Gesture.Native().simultaneousWithExternalGesture(ctx.pan) : null), [ctx]);
  const lock = ctx?.lock ?? NO_LOCK;
  const isHeld = useSyncExternalStore(lock.subscribe, lock.get, lock.get);

  const list = (
    <ScrollView
      bounces={false}
      // Android 12+ stretches a list pulled past its top; that stretch and the sheet following the same drag fight.
      overScrollMode="never"
      scrollEventThrottle={16}
      {...props}
      scrollEnabled={isHeld ? false : props.scrollEnabled}
      onScroll={(e) => {
        ctx?.onScroll(e.nativeEvent.contentOffset.y);
        props.onScroll?.(e);
      }}
    />
  );

  return native ? <GestureDetector gesture={native}>{list}</GestureDetector> : list;
}
