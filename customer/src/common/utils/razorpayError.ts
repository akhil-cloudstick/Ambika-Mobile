// --- Constants ---

export const RAZORPAY_MESSAGES = {
  cancelled: "Payment cancelled.",
  network: "Couldn't reach the payment gateway. Check your internet connection and try again.",
  failed: "The payment didn't go through. Please try again or use another payment method.",
  unavailable: "Couldn't open the payment gateway. Please try again in a moment.",
} as const;

// Razorpay Android SDK error codes, passed through by react-native-razorpay (the app ships Android only).
const CODE_CANCELLED = 0;
const CODE_NETWORK = 2;
// Razorpay's own descriptions are customer-safe sentences; anything longer or JSON-looking is a raw dump.
const MAX_READABLE_LENGTH = 160;

// --- Types ---

type RazorpayDetail = { description?: unknown; reason?: unknown };

// --- Helpers ---

// The SDK hands back its error as an object, a JSON string of {"error": {...}}, or a plain sentence.
function parseDetail(raw: unknown): RazorpayDetail {
  if (raw && typeof raw === "object") {
    const inner = (raw as { error?: unknown }).error;
    return (inner && typeof inner === "object" ? inner : raw) as RazorpayDetail;
  }
  if (typeof raw !== "string") return {};
  try {
    return parseDetail(JSON.parse(raw));
  } catch {
    return { description: raw };
  }
}

function isReadable(text: unknown): text is string {
  if (typeof text !== "string") return false;
  const t = text.trim();
  return t !== "" && t !== "undefined" && t !== "null" && t.length <= MAX_READABLE_LENGTH && !/[{}[\]]/.test(t);
}

// --- Main ---

// The one place a Razorpay checkout failure (native SDK or WebView) becomes customer-facing text.
export function razorpayFailureMessage(err: unknown): string {
  if (!err || typeof err !== "object") return RAZORPAY_MESSAGES.failed;
  const { code, description } = err as { code?: unknown; description?: unknown };
  const detail = parseDetail(description);
  if (code === CODE_CANCELLED || (typeof detail.reason === "string" && /cancel/i.test(detail.reason))) return RAZORPAY_MESSAGES.cancelled;
  if (code === CODE_NETWORK) return RAZORPAY_MESSAGES.network;
  return isReadable(detail.description) ? detail.description.trim() : RAZORPAY_MESSAGES.failed;
}
