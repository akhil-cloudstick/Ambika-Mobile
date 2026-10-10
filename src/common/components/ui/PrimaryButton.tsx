import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { C, GOLD_BTN_BORDER, GOLD_BTN_FILL, GOLD_BTN_TEXT } from "./base";
import { Spinner } from "./Spinner";
import { Txt } from "./Txt";
import { s } from "./formHelpers";

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "reject" | "danger";
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

// ---- .btn-primary ---------------------------------------------------------
export function PrimaryButton({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  style,
}: PrimaryButtonProps) {
  const primary = variant === "primary";
  // Primary = the web's .btn: dark text on solid gold.
  const fg = primary ? GOLD_BTN_TEXT : variant === "danger" ? "#fff" : variant === "reject" ? C.red : C.brandDeep;
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        s.btn,
        primary && gold.btn,
        variant === "outline" && s.btnOutline,
        variant === "reject" && s.btnReject,
        variant === "danger" && { backgroundColor: C.red },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? <Spinner color={fg} size={20} /> : <Txt style={[s.btnTxt, primary && gold.txt, { color: fg }]}>{label}</Txt>}
    </Pressable>
  );
}

(PrimaryButton as { stickyFooter?: boolean }).stickyFooter = true;

// Web .btn: #a97f10 border, uppercase Jost semibold with wide tracking.
const gold = StyleSheet.create({
  btn: { borderWidth: 1, borderColor: GOLD_BTN_BORDER, backgroundColor: GOLD_BTN_FILL },
  txt: { fontWeight: "600", fontSize: 13.5, letterSpacing: 1.6, textTransform: "uppercase" },
});
