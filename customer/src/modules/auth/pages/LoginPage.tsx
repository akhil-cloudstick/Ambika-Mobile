import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";

import { BrandMark } from "@/common/components/ui/BrandMark";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { Page } from "@/common/components/layout/Page";

import { AuthStepHeader } from "@/modules/auth/components/AuthStepHeader";
import { ForgotPasswordForm } from "@/modules/auth/components/ForgotPasswordForm";
import { LoginForm } from "@/modules/auth/components/LoginForm";
import { ResetPasswordForm } from "@/modules/auth/components/ResetPasswordForm";

import { useAuth } from "@/common/providers/AuthProvider";
import { useTheme } from "@/common/providers/ThemeProvider";
import * as authApi from "@/common/services/authService";
import { getBusinessCode, saveBusinessCode } from "@/common/services/businessCode";
import { clearDeviceToken, getDeviceToken, getOrCreateDeviceId, saveDeviceToken } from "@/common/services/deviceToken";
import { ERROR_MESSAGES, isTokenRejected, messageFrom } from "@/common/services/httpClient";
import { colors, spacing } from "@/common/theme/tokens";

import type { SessionResponse } from "@/common/types/auth-types";
import type { AuthStep } from "@/modules/auth/types/auth-step-types";

// --- Constants ---
const MIN_PASSWORD_LENGTH = 8;
const RESET_CODE_SENT = "We've sent a 6-digit code to your phone via WhatsApp.";

// --- Main component ---
// Phone + password sign-in; the first password arrives on WhatsApp and a forgotten one is reset with a WhatsApp code.
export default function LoginPage() {
  const { completeLogin, sessionExpired } = useAuth();
  const { businessName } = useTheme();
  const [step, setStep] = useState<AuthStep>("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(sessionExpired ? ERROR_MESSAGES.sessionExpired : null);
  const [notice, setNotice] = useState<string | null>(null);
  const [biometricNotice, setBiometricNotice] = useState<string | null>(null);
  // A surviving device token means the cold-start biometric attempt was cancelled, so offer a retry.
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
  const [hasDeviceToken, setHasDeviceToken] = useState(false);
  // Never typed: the server finds the lender from the phone; only a white-label build or a remembered code is sent.
  const [businessCode, setBusinessCode] = useState("");

  const isPasswordConfirmed = !!confirmPassword && newPassword === confirmPassword && newPassword.length >= MIN_PASSWORD_LENGTH;
  const copy = {
    login: {
      eyebrow: businessName.toUpperCase(),
      heading: "Good to see\nyou again",
      sub: "Sign in with the mobile number registered at your branch.",
    },
    forgot: {
      eyebrow: "RESET PASSWORD",
      heading: "Forgot your\npassword?",
      sub: "Enter your registered mobile number. We'll send a 6-digit code on WhatsApp.",
    },
    reset: {
      eyebrow: "VERIFY",
      heading: "Enter the\n6-digit code",
      sub: notice ?? RESET_CODE_SENT,
    },
  }[step];

  useEffect(() => {
    getDeviceToken().then((token) => setHasDeviceToken(!!token));
    getBusinessCode().then(setBusinessCode);
  }, []);

  function handleGoTo(next: AuthStep) {
    setError(null);
    setNotice(null);
    setStep(next);
  }

  function handleTogglePasswordVisible() {
    setIsPasswordVisible((visible) => !visible);
  }

  async function handleBiometricLogin() {
    setError(null);
    setIsBiometricLoading(true);
    try {
      const deviceToken = await getDeviceToken();
      if (!deviceToken) {
        setHasDeviceToken(false);
        return;
      }
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
      if (!isEnrolled) {
        setError("Biometric unlock isn't set up on this device right now.");
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Sign in to ${businessName}`,
      });
      if (!result.success) return; // Cancelled: the token stays valid.
      try {
        const session = await authApi.deviceLogin(deviceToken);
        await completeLogin(session);
      } catch (err) {
        // Only a server rejection kills the token; offline or a server outage keeps it for a retry.
        if (isTokenRejected(err)) {
          await clearDeviceToken();
          setHasDeviceToken(false);
        }
        setError(messageFrom(err, "Biometric sign-in is no longer available on this device — please sign in with your password."));
      }
    } finally {
      setIsBiometricLoading(false);
    }
  }

  async function enrollDeviceBiometric() {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
      if (!hasHardware || !isEnrolled) {
        setBiometricNotice(
          "Your device doesn't have fingerprint unlock set up, so quick sign-in isn't available. You can still sign in with your password any time."
        );
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Enable quick sign-in with your fingerprint",
      });
      if (!result.success) return;
      const deviceId = await getOrCreateDeviceId();
      const { deviceToken } = await authApi.registerDevice(deviceId);
      await saveDeviceToken(deviceToken);
    } catch {
      // Device registration is best-effort — never block sign-in on it.
    }
  }

  async function finishSignIn(lender: string, session: SessionResponse) {
    await saveBusinessCode(lender);
    await completeLogin(session);
    await enrollDeviceBiometric();
  }

  async function handleLogin() {
    setError(null);
    const lender = businessCode;
    setIsLoading(true);
    try {
      const session = await authApi.login(phone.trim(), password, lender);
      await finishSignIn(lender, session);
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSendResetCode() {
    setError(null);
    setNotice(null);
    const lender = businessCode;
    setIsLoading(true);
    try {
      await authApi.forgotPassword(phone.trim(), lender);
      setCode("");
      setStep("reset");
      setNotice(RESET_CODE_SENT);
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResetPassword() {
    setError(null);
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Your new password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two passwords don't match.");
      return;
    }
    const lender = businessCode;
    setIsLoading(true);
    try {
      const session = await authApi.resetPassword(phone.trim(), code.trim(), newPassword, lender);
      // The server revoked every biometric sign-in with the old password.
      await clearDeviceToken();
      setHasDeviceToken(false);
      await finishSignIn(lender, session);
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Page withTabBar={false} background={colors.ivory}>
      <View pointerEvents="none" style={styles.watermark}>
        <BrandMark size={380} ring="transparent" />
      </View>

      <AuthStepHeader
        step={step}
        eyebrow={copy.eyebrow}
        heading={copy.heading}
        sub={copy.sub}
        onBack={() => handleGoTo(step === "reset" ? "forgot" : "login")}
      />

      {step === "login" ? (
        <LoginForm
          phone={phone}
          onPhoneChange={setPhone}
          password={password}
          onPasswordChange={setPassword}
          isPasswordVisible={isPasswordVisible}
          onTogglePasswordVisible={handleTogglePasswordVisible}
          error={error}
          isLoading={isLoading}
          hasDeviceToken={hasDeviceToken}
          isBiometricLoading={isBiometricLoading}
          onSubmit={handleLogin}
          onBiometricLogin={handleBiometricLogin}
          onForgotPassword={() => handleGoTo("forgot")}
        />
      ) : step === "forgot" ? (
        <ForgotPasswordForm phone={phone} onPhoneChange={setPhone} error={error} isLoading={isLoading} onSubmit={handleSendResetCode} />
      ) : (
        <ResetPasswordForm
          code={code}
          onCodeChange={setCode}
          newPassword={newPassword}
          onNewPasswordChange={setNewPassword}
          confirmPassword={confirmPassword}
          onConfirmPasswordChange={setConfirmPassword}
          isPasswordVisible={isPasswordVisible}
          onTogglePasswordVisible={handleTogglePasswordVisible}
          isPasswordConfirmed={isPasswordConfirmed}
          error={error}
          isLoading={isLoading}
          onResendCode={handleSendResetCode}
          onChangeNumber={() => handleGoTo("forgot")}
          onSubmit={handleResetPassword}
        />
      )}
      {biometricNotice ? (
        <ThemedText variant="small" color={colors.muted} style={styles.notice}>
          {biometricNotice}
        </ThemedText>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  watermark: { position: "absolute", right: -130, top: 110, opacity: 0.07 },
  notice: { marginTop: spacing.mdPlus, paddingHorizontal: spacing.xs },
});
