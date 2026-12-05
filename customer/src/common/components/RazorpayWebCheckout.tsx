import React, { useEffect, useRef } from "react";
import { BackHandler, View, StyleSheet, ActivityIndicator, Pressable } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { Icon } from "@/common/components/ui/Icon";
import { nextSheetId, sheetStore } from "@/common/components/ui/SheetHost";
import { ThemedText } from "@/common/components/ui/ThemedText";
import { RAZORPAY_CHECKOUT_URL } from "@/common/services/httpClient";
import { PRINT_COLORS } from "@/common/config/brand";
import { colors, spacing } from "@/common/theme/tokens";
import { RAZORPAY_MESSAGES, razorpayFailureMessage } from "@/common/utils/razorpayError";

// Expo Go fallback for PaySheet: Razorpay's hosted Web Checkout in a WebView, bridged back via postMessage.

// --- Constants ---

// In a WebView `modal.ondismiss` can fire just before the success handler, so dismiss is debounced to let success win.
const DISMISS_GRACE_MS = 1200;

// --- Types ---

export type RazorpayWebCheckoutOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
};

export type RazorpayWebCheckoutSuccess = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayWebCheckoutProps = {
  // null hides the checkout; PaySheet controls visibility only through this.
  options: RazorpayWebCheckoutOptions | null;
  onSuccess: (result: RazorpayWebCheckoutSuccess) => void;
  onCancel: () => void;
  onFailed: (description: string) => void;
  onError: (message: string) => void;
};

// --- Helpers ---

// The page loads Razorpay's script, opens `new Razorpay(options)` and posts every outcome back as JSON.
function buildCheckoutHtml(options: RazorpayWebCheckoutOptions): string {
  const optionsJson = JSON.stringify(options).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, interactive-widget=resizes-content" />
  <style>
    /* 100dvh tracks the visible viewport as the keyboard opens; 100% is the fallback for older WebViews. */
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      height: 100dvh;
      background: ${PRINT_COLORS.tint};
      overflow: hidden;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      touch-action: none;
    }
    /* Best-effort: Razorpay's injected iframe doesn't track Android WebView resizes; !important beats its inline style. */
    iframe {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      height: 100dvh !important;
      border: none !important;
      margin: 0 !important;
      padding: 0 !important;
    }
  </style>
</head>
<body>
  <script src="${RAZORPAY_CHECKOUT_URL}"></script>
  <script>
    function post(message) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      }
    }

    function lockScroll() {
      window.scrollTo(0, 0);
      if (document.body) document.body.scrollTop = 0;
      if (document.documentElement) document.documentElement.scrollTop = 0;
    }

    window.addEventListener("scroll", lockScroll, { passive: false });
    document.addEventListener("scroll", lockScroll, { passive: false });
    window.addEventListener("focusin", function () {
      setTimeout(lockScroll, 50);
      setTimeout(lockScroll, 150);
      setTimeout(lockScroll, 300);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener("scroll", lockScroll, { passive: false });
      window.visualViewport.addEventListener("resize", function () {
        lockScroll();
        window.dispatchEvent(new Event("resize"));
      }, { passive: false });
    }

    try {
      var options = ${optionsJson};
      options.handler = function (response) {
        post({ type: "success", payload: response });
      };
      options.modal = {
        ondismiss: function () {
          post({ type: "dismiss" });
        }
      };
      var rzp = new Razorpay(options);
      rzp.on("payment.failed", function (response) {
        post({ type: "failed", payload: (response && response.error) || {} });
      });
      rzp.open();
    } catch (e) {
      post({ type: "error", payload: String(e && e.message ? e.message : e) });
    }
  </script>
</body>
</html>`;
}

// --- Main component ---

export function RazorpayWebCheckout({ options, onSuccess, onCancel, onFailed, onError }: RazorpayWebCheckoutProps) {
  const insets = useSafeAreaInsets();

  const idRef = useRef<string | undefined>(undefined);
  if (!idRef.current) idRef.current = nextSheetId();
  // True once any terminal outcome is known, so a later "dismiss" can't clobber it.
  const settledRef = useRef(false);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const id = idRef.current;

  // Reset per checkout attempt, or a stale settled flag would swallow the new attempt's first message.
  useEffect(() => {
    settledRef.current = false;
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  }, [options?.order_id]);

  useEffect(() => {
    if (!options) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      handleCancel();
      return true;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  // Published into SheetHost, not a <Modal>: an Android Modal ignores windowSoftInputMode="pan" and double-resizes the page.
  useEffect(() => {
    if (!options) {
      sheetStore.remove(id);
      return;
    }
    sheetStore.set(
      id,
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable onPress={handleCancel} hitSlop={10} style={styles.closeBtn}>
            <Icon name="chevronLeft" size={20} color={colors.ink} />
            {/* No font padding and a lineHeight equal to the icon size, so Android centres "Cancel" against the icon. */}
            <ThemedText variant="body" style={styles.cancelText}>
              Cancel
            </ThemedText>
          </Pressable>
        </View>
        <WebView
          key={options.order_id}
          originWhitelist={["*"]}
          source={{ html: buildCheckoutHtml(options) }}
          onMessage={handleMessage}
          javaScriptEnabled
          domStorageEnabled
          mixedContentMode="always"
          startInLoadingState
          scrollEnabled={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.brand} />
            </View>
          )}
          onError={() => settle(() => onError("Could not load the payment gateway. Check your connection and try again."))}
        />
      </View>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, insets.top]);

  useEffect(() => () => sheetStore.remove(id), [id]);

  // Idempotent: the first outcome wins, so a Cancel racing a success can't fire both.
  function settle(action: () => void) {
    if (settledRef.current) return;
    settledRef.current = true;
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    action();
  }

  function handleMessage(event: WebViewMessageEvent) {
    let msg: { type: string; payload?: any } | null = null;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch {
      settle(() => onError("Unexpected response from the payment gateway."));
      return;
    }
    if (!msg) return;
    switch (msg.type) {
      case "success":
        settle(() => onSuccess(msg.payload));
        break;
      case "dismiss":
        if (settledRef.current) return;
        dismissTimerRef.current = setTimeout(() => {
          dismissTimerRef.current = null;
          settle(onCancel);
        }, DISMISS_GRACE_MS);
        break;
      case "failed":
        settle(() => onFailed(razorpayFailureMessage({ description: msg.payload })));
        break;
      case "error":
        // The payload is a JavaScript exception from the checkout page — never customer text.
        settle(() => onError(RAZORPAY_MESSAGES.unavailable));
        break;
    }
  }

  // The header Cancel and hardware back are deliberate, so they skip the dismiss debounce.
  function handleCancel() {
    settle(onCancel);
  }

  return null;
}

// --- Styles ---

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.screenX,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  closeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  cancelText: { marginLeft: spacing.xxs, includeFontPadding: false, lineHeight: 20 },
  loading: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
});
