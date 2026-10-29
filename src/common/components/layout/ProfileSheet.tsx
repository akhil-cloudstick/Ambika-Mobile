import { View } from "react-native";
import { C, Sheet, SheetListItem, Txt, Avatar } from "@/common/components/ui";
import { useAuth } from "@/common/providers/AuthProvider";
import { useTheme } from "@/common/theme/ThemeProvider";

type ProfileSheetProps = { visible: boolean; onClose: () => void };

// ---------------------------------------------------------------------------
// Profile (tap on the dashboard avatar) — sign out lives here.
// ---------------------------------------------------------------------------
export function ProfileSheet({ visible, onClose }: ProfileSheetProps) {
  const { employee, signOut } = useAuth();
  const { businessName } = useTheme();
  return (
    <>
      <Sheet visible={visible} onClose={onClose} title="Profile" maxHeightPct={50}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 }}>
          <Avatar name={employee?.name} size={44} radius={13} fontSize={15} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontWeight: "700", fontSize: 15 }}>{employee?.name}</Txt>
            <Txt style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
              {[employee?.role, (employee as { branch?: { name: string } } | null)?.branch?.name, businessName].filter(Boolean).join(" · ")}
            </Txt>
          </View>
        </View>
        <SheetListItem
          icon="logout"
          title="Sign out"
          sub="End this session on this device"
          first
          warn
          onPress={() => {
            onClose();
            signOut();
          }}
        />
      </Sheet>
    </>
  );
}
