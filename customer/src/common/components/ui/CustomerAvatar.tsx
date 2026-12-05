import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { ThemedText } from "@/common/components/ui/ThemedText";

import { resolveAssetUrl } from "@/common/services/httpClient";
import { getToken } from "@/common/services/tokenStorage";
import { colors, fontSize, fontWeight, radius } from "@/common/theme/tokens";

type Props = {
  name?: string;
  photoUrl?: string;
  size?: number;
};

function initialsOf(name?: string): string {
  return (name ?? "")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// Customer photo; /uploads/* is auth-gated, so the image request carries the bearer token. Falls back to initials.
export function CustomerAvatar({ name, photoUrl, size = 44 }: Props) {
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const uri = resolveAssetUrl(photoUrl);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  useEffect(() => {
    let active = true;
    getToken().then((t) => {
      if (active) setToken(t);
    });
    return () => {
      active = false;
    };
  }, []);

  const box = { width: size, height: size, borderRadius: radius.pill };

  if (uri && token && !failed) {
    return (
      <Image
        source={{ uri, headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" } }}
        style={[styles.avatar, box]}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <View style={[styles.avatar, box]}>
      <ThemedText style={styles.text} color={colors.brandInk}>
        {initialsOf(name) || "•"}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.brandPale, alignItems: "center", justifyContent: "center" },
  text: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
});
