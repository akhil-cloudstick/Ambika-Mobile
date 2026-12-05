import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { BtnRow2, C, CheckItem, Field, Input, NoticeBanner, PIcon, PrimaryButton, Sheet, Txt, toast } from "@/common/components/ui";
import { ApiError } from "@/common/services/httpClient";
import { changeCustomerPassword } from "@/modules/customers/services/customerService";
import type { Customer } from "@/modules/customers/types/customer-types";

const MIN_LENGTH = 8;

// Same alphabet as the server's generated passwords: no 0/O or 1/l/I, since
// the customer reads it off a WhatsApp message and types it by hand.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generatePassword(): string {
  const bytes = new Uint32Array(MIN_LENGTH);
  // Hermes has no Web Crypto without a polyfill; the fallback is fine for a password staff hand over anyway.
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 2 ** 32);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

type ChangePasswordSheetProps = { c: Customer; visible: boolean; onClose: () => void };

/** Staff-side "Change App Password" for a customer's app sign-in. The server
 * also turns off the customer's fingerprint sign-in on every phone. */
export function ChangePasswordSheet({ c, visible, onClose }: ChangePasswordSheetProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [sendWhatsApp, setSendWhatsApp] = useState(!!c.phone);
  const [error, setError] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setPassword("");
      setConfirm("");
      setShow(false);
      setSendWhatsApp(!!c.phone);
      setError(null);
    }
  }

  const save = useMutation({
    mutationFn: () => changeCustomerPassword(c.id, password, sendWhatsApp),
    onSuccess: (r) => {
      if (r.whatsappError) toast.error("WhatsApp not sent", r.whatsappError);
      else toast.success("Password changed", r.whatsappSent ? "Sent to the customer on WhatsApp." : undefined);
      onClose();
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Could not change the password — try again."),
  });

  function generate() {
    const p = generatePassword();
    setPassword(p);
    setConfirm(p);
    setShow(true);
    setError(null);
  }

  function submit() {
    if (password.length < MIN_LENGTH) return setError(`The password must be at least ${MIN_LENGTH} characters.`);
    if (password !== confirm) return setError("The two passwords don't match.");
    setError(null);
    save.mutate();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Change App Password" maxHeightPct={85}>
      <Txt style={s.intro}>
        New sign-in password for <Txt style={s.strong}>{c.name}</Txt>&apos;s customer app.
      </Txt>
      <Field label="New password">
        <View style={s.row}>
          <View style={s.grow}>
            <Input
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoCorrect={false}
              style={s.withToggle}
            />
            <Pressable onPress={() => setShow((v) => !v)} hitSlop={10} style={s.toggle} accessibilityLabel={show ? "Hide password" : "Show password"}>
              <Txt style={s.toggleTxt}>{show ? "Hide" : "Show"}</Txt>
            </Pressable>
          </View>
          <Pressable onPress={generate} style={s.gen} accessibilityLabel="Generate password">
            <PIcon name="refresh" color={C.brandDeep} />
          </Pressable>
        </View>
        <Txt style={s.hint}>At least {MIN_LENGTH} characters · tap ↻ to generate one</Txt>
      </Field>
      <Field label="Confirm password">
        <Input value={confirm} onChangeText={setConfirm} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} />
      </Field>
      {c.phone ? (
        <CheckItem checked={sendWhatsApp} onPress={() => setSendWhatsApp((v) => !v)} title="Send on WhatsApp" sub={`to ${c.phone}`} />
      ) : null}
      <NoticeBanner>Fingerprint sign-in is turned off on the customer&apos;s phones until they sign in once with the new password.</NoticeBanner>
      {error ? <Txt style={s.error}>{error}</Txt> : null}
      <BtnRow2>
        <PrimaryButton label="Cancel" variant="outline" onPress={onClose} disabled={save.isPending} />
        <PrimaryButton label="Change Password" onPress={submit} loading={save.isPending} disabled={!password || !confirm} />
      </BtnRow2>
    </Sheet>
  );
}

const s = StyleSheet.create({
  intro: { fontSize: 13, lineHeight: 19, color: C.muted, marginVertical: 10 },
  strong: { fontWeight: "700", color: C.ink },
  row: { flexDirection: "row", gap: 8, alignItems: "center" },
  grow: { flex: 1, justifyContent: "center" },
  withToggle: { paddingRight: 56 },
  toggle: { position: "absolute", right: 12 },
  toggleTxt: { fontSize: 13, fontWeight: "700", color: C.brandDeep },
  gen: { width: 46, height: 46, borderRadius: 12, borderWidth: 1, borderColor: C.brand, backgroundColor: C.brandFaint, alignItems: "center", justifyContent: "center" },
  hint: { fontSize: 12, color: C.muted, marginTop: 6 },
  error: { color: C.red, fontSize: 12, fontWeight: "600", marginVertical: 6 },
});
