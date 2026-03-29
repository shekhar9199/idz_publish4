import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  Alert,
  Linking,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { useLanguage } from "@/lib/language-context";
import { Settings as SettingsService } from "@/lib/firestore";

export default function ContactUsScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 60 : insets.top;

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [supportEmail, setSupportEmail] = useState("support@idigitalzone.in");
  const [socialLinks, setSocialLinks] = useState({ instagram: "https://instagram.com/idigitalzone.in", facebook: "https://facebook.com/idigitalzone", youtube: "https://youtube.com/@idigitalzone", x: "https://x.com/idigitalzone", whatsapp: "" });

  useEffect(() => {
    SettingsService.getSocialLinks().then((links) => {
      if (links.instagram || links.facebook || links.youtube || links.x || links.whatsapp) {
        setSocialLinks((prev) => ({
          instagram: links.instagram || prev.instagram,
          facebook: links.facebook || prev.facebook,
          youtube: links.youtube || prev.youtube,
          x: links.x || prev.x,
          whatsapp: links.whatsapp || prev.whatsapp,
        }));
      }
    }).catch(() => {});
    SettingsService.getSupportEmail().then((email) => {
      if (email) setSupportEmail(email);
    }).catch(() => {});
  }, []);

  function handleSendEmail() {
    if (!subject.trim() || !message.trim()) {
      Alert.alert(t.required, t.fillBothFields);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const body = `${message.trim()}\n\n---\nUser: ${user?.name || "N/A"}\nID: ${user?.uniqueId || "N/A"}\nEmail: ${user?.email || "N/A"}`;
    const mailtoUrl = `mailto:${supportEmail}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`;
    Linking.openURL(mailtoUrl).catch(() => {
      Alert.alert(t.error, t.couldNotOpenEmail);
    });
  }

  const cardBg = isDark ? "#111B2E" : "#FFFFFF";
  const cardBorder = isDark ? "rgba(255,255,255,0.06)" : "#EEF2F6";
  const inputBg = isDark ? "#0F172A" : "#F8FAFC";
  const inputBorder = isDark ? "rgba(255,255,255,0.08)" : "#E2E8F0";

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding + 8 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t.contactUs}</Text>
          <View style={{ width: 24 }} />
        </View>
        <Animated.View entering={FadeInDown.duration(400)}>
          <View style={[styles.infoCard, { backgroundColor: isDark ? "rgba(13,148,136,0.08)" : "rgba(13,148,136,0.05)", borderColor: isDark ? "rgba(13,148,136,0.2)" : "rgba(13,148,136,0.12)" }]}>
            <View style={[styles.infoIconWrap, { backgroundColor: colors.tint + "18" }]}>
              <Ionicons name="mail-outline" size={24} color={colors.tint} />
            </View>
            <Text style={[styles.infoTitle, { color: colors.text }]}>{t.sendUsMessage}</Text>
            <Text style={[styles.infoSub, { color: colors.textSecondary }]}>
              {t.describeQuery}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <View style={[styles.formCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t.subject}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, borderColor: inputBorder, color: colors.text }]}
              placeholder={t.subjectPlaceholder}
              placeholderTextColor={colors.textSecondary}
              value={subject}
              onChangeText={setSubject}
            />

            <Text style={[styles.label, { color: colors.textSecondary, marginTop: 16 }]}>{t.message}</Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: inputBg, borderColor: inputBorder, color: colors.text }]}
              placeholder={t.messagePlaceholder}
              placeholderTextColor={colors.textSecondary}
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />

            <Pressable
              style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1, marginTop: 20 }]}
              onPress={handleSendEmail}
            >
              <LinearGradient
                colors={["#0D9488", "#14B8A6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.sendBtn}
              >
                <Ionicons name="send-outline" size={18} color="#FFF" />
                <Text style={styles.sendBtnText}>{t.sendEmail}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <View style={[styles.contactRow, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <View style={styles.contactItem}>
              <View style={[styles.contactIconBg, { backgroundColor: "#3B82F618" }]}>
                <Ionicons name="mail" size={18} color="#3B82F6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.contactLabel, { color: colors.textSecondary }]}>{t.email}</Text>
                <Text style={[styles.contactValue, { color: colors.text }]}>{supportEmail}</Text>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <Text style={[styles.socialLabel, { color: colors.textSecondary }]}>{t.followUs}</Text>
          <View style={styles.socialRow}>
            {[
              { icon: "logo-instagram" as const, color: "#E1306C", bg: "rgba(225,48,108,0.12)", url: socialLinks.instagram },
              { icon: "logo-facebook" as const, color: "#1877F2", bg: "rgba(24,119,242,0.12)", url: socialLinks.facebook },
              { icon: "logo-youtube" as const, color: "#FF0000", bg: "rgba(255,0,0,0.1)", url: socialLinks.youtube },
              { icon: "logo-whatsapp" as const, color: "#25D366", bg: "rgba(37,211,102,0.12)", url: socialLinks.whatsapp },
            ].filter((s) => !!s.url).map((s) => (
              <Pressable key={s.icon} style={({ pressed }) => [styles.socialBtn, { backgroundColor: s.bg, opacity: pressed ? 0.7 : 1 }]} onPress={() => Linking.openURL(s.url).catch(() => {})}>
                <Ionicons name={s.icon} size={22} color={s.color} />
              </Pressable>
            ))}
            {!!socialLinks.x && (
              <Pressable
                style={({ pressed }) => [styles.socialBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)", opacity: pressed ? 0.7 : 1 }]}
                onPress={() => Linking.openURL(socialLinks.x).catch(() => {})}
              >
                <Image source={require("@/assets/x-logo.png")} style={[styles.xIcon, { tintColor: isDark ? "#FFFFFF" : "#14171A" }]} />
              </Pressable>
            )}
          </View>
        </Animated.View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  infoCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    marginBottom: 18,
  },
  infoIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginBottom: 6,
  },
  infoSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 19,
  },
  formCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    marginBottom: 18,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 8,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  textArea: {
    minHeight: 120,
    paddingTop: 12,
  },
  sendBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  sendBtnText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  contactRow: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  contactIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  contactLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  contactDivider: {
    height: 1,
    marginHorizontal: 16,
  },
  socialLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
    textTransform: "uppercase",
    textAlign: "center",
    marginTop: 24,
    marginBottom: 14,
  },
  socialRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
  },
  socialBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  xIcon: {
    width: 20,
    height: 20,
    resizeMode: "contain",
  },
});
