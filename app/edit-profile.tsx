import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { useLanguage } from "@/lib/language-context";
import { cardShadow } from "@/lib/shadows";

export default function EditProfileScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const hasBasicChanges = name !== user?.name || email !== user?.email || phone !== (user?.phone || "");
  const hasPasswordChange = newPassword.length > 0;
  const hasChanges = hasBasicChanges || hasPasswordChange;

  async function handleSave() {
    if (!hasChanges) return;

    if (!name.trim()) {
      Alert.alert(t.error, t.nameCannotBeEmpty);
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      Alert.alert(t.error, t.enterValidEmail);
      return;
    }

    if (!currentPassword) {
      Alert.alert(t.error, t.enterCurrentPasswordToSave);
      return;
    }

    if (hasPasswordChange) {
      if (newPassword.length < 6) {
        Alert.alert(t.error, t.newPasswordMin6);
        return;
      }
      if (newPassword !== confirmPassword) {
        Alert.alert(t.error, t.passwordsDontMatch);
        return;
      }
    }

    setSaving(true);
    try {
      const data: any = { currentPassword };
      if (name !== user?.name) data.name = name.trim();
      if (email !== user?.email) data.email = email.trim().toLowerCase();
      if (phone !== (user?.phone || "")) data.phone = phone.trim();
      if (hasPasswordChange) {
        data.newPassword = newPassword;
      }

      await updateProfile(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const msg = hasPasswordChange
        ? t.passwordUpdated
        : t.profileUpdated;
      Alert.alert(t.success, msg, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "email-verification-sent") {
        Alert.alert(t.success, err.message, [
          { text: "OK", onPress: () => router.back() },
        ]);
        return;
      } else if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        Alert.alert(t.wrongPassword, t.wrongPasswordDesc);
      } else if (code === "auth/requires-recent-login") {
        Alert.alert(t.sessionExpired, t.sessionExpiredDesc);
      } else if (code === "auth/email-already-in-use") {
        Alert.alert(t.emailTaken, t.emailTakenDesc);
      } else if (code === "auth/weak-password") {
        Alert.alert(t.weakPassword, t.weakPasswordDesc);
      } else if (err.message === "Current password is incorrect") {
        Alert.alert(t.wrongPassword, t.wrongPasswordDesc);
      } else {
        Alert.alert(t.error, t.failedUpdateProfile);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding + 16 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              style={[styles.backBtn, { backgroundColor: colors.card }]}
            >
              <Ionicons name="arrow-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={[styles.pageTitle, { color: colors.text }]}>{t.editProfile}</Text>
            <View style={{ width: 40 }} />
          </View>

          <View style={[styles.avatarSection]}>
            <View style={[styles.avatarCircle, { backgroundColor: colors.tint }]}>
              <Text style={styles.avatarText}>
                {(name || "U").charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={[styles.avatarHint, { color: colors.textSecondary }]}>
              {t.avatarHint}
            </Text>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t.personalInfo}</Text>
          <View style={[styles.card, { backgroundColor: colors.card }, cardShadow(colors.cardShadow)]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{t.fullName}</Text>
              <View style={[styles.inputRow, { borderColor: colors.border }]}>
                <Ionicons name="person-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={name}
                  onChangeText={setName}
                  placeholder={t.enterYourName}
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={[styles.separator, { backgroundColor: colors.border }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{t.email}</Text>
              <View style={[styles.inputRow, { borderColor: colors.border }]}>
                <Ionicons name="mail-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t.enterYourEmail}
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={[styles.separator, { backgroundColor: colors.border }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{t.phoneNumber}</Text>
              <View style={[styles.inputRow, { borderColor: colors.border }]}>
                <Ionicons name="call-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder={t.enterPhoneNumber}
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t.changePassword}</Text>
          <View style={[styles.card, { backgroundColor: colors.card }, cardShadow(colors.cardShadow)]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{t.currentPassword}</Text>
              <View style={[styles.inputRow, { borderColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text, flex: 1 }]}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  placeholder={t.enterCurrentPassword}
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showCurrentPassword}
                />
                <Pressable onPress={() => setShowCurrentPassword(!showCurrentPassword)} style={styles.eyeBtn}>
                  <Ionicons name={showCurrentPassword ? "eye-off-outline" : "eye-outline"} size={20} color={colors.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.separator, { backgroundColor: colors.border }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{t.newPassword}</Text>
              <View style={[styles.inputRow, { borderColor: colors.border }]}>
                <Ionicons name="key-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text, flex: 1 }]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder={t.enterNewPassword}
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showNewPassword}
                />
                <Pressable onPress={() => setShowNewPassword(!showNewPassword)} style={styles.eyeBtn}>
                  <Ionicons name={showNewPassword ? "eye-off-outline" : "eye-outline"} size={20} color={colors.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.separator, { backgroundColor: colors.border }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{t.confirmNewPassword}</Text>
              <View style={[styles.inputRow, { borderColor: colors.border }]}>
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t.confirmNewPasswordPlaceholder}
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showNewPassword}
                />
              </View>
            </View>
          </View>

          <Text style={[styles.passwordHint, { color: colors.textSecondary }]}>
            {t.passwordHint}
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: hasChanges ? colors.tint : colors.border,
                opacity: pressed && hasChanges ? 0.85 : 1,
              },
            ]}
            onPress={handleSave}
            disabled={!hasChanges || saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                <Text style={styles.saveBtnText}>{t.saveChanges}</Text>
              </>
            )}
          </Pressable>

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  avatarText: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  avatarHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 20,
  },
  inputGroup: {
    paddingVertical: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    height: 46,
  },
  eyeBtn: {
    padding: 4,
    marginLeft: 4,
  },
  separator: {
    height: 1,
    marginHorizontal: -16,
  },
  passwordHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 20,
    marginTop: -8,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderRadius: 14,
    marginBottom: 12,
  },
  saveBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
  },
});
