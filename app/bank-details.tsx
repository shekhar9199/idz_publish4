import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  BackHandler,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { useLanguage } from "@/lib/language-context";
import { Users } from "@/lib/firestore";

export default function BankDetailsScreen() {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 60 : insets.top;

  const [accountName, setAccountName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccountNumber, setConfirmAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [pan, setPan] = useState("");
  const [dob, setDob] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [editing, setEditing] = useState<false | "bank" | "pan">(false);
  const savedSnapshot = useRef({ accountName: "", bankName: "", accountNumber: "", ifsc: "", pan: "", dob: "" });
  const [hasSavedDetails, setHasSavedDetails] = useState(false);
  const [editAllowed, setEditAllowed] = useState(false);
  const [panEditAllowed, setPanEditAllowed] = useState(false);
  const [bankRejected, setBankRejected] = useState(false);
  const [bankRejectedMessage, setBankRejectedMessage] = useState("");
  const [panVerified, setPanVerified] = useState(false);
  const [panRejected, setPanRejected] = useState(false);
  const [panRejectedMessage, setPanRejectedMessage] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    Users.getById(user.id).then((profile) => {
      if (profile) {
        setAccountName(profile.bankAccountName || "");
        setBankName(profile.bankName || "");
        setAccountNumber(profile.bankAccountNumber || "");
        setConfirmAccountNumber(profile.bankAccountNumber || "");
        setIfsc(profile.bankIfsc || "");
        setPan(profile.bankPan || "");
        setDob(profile.bankDob || "");
        setVerified(profile.bankVerified || false);
        setEditAllowed(profile.bankEditAllowed || false);
        setPanEditAllowed(profile.panEditAllowed || false);
        setBankRejected(profile.bankRejected || false);
        setBankRejectedMessage(profile.bankRejectedMessage || "");
        setPanVerified(profile.panVerified || false);
        setPanRejected(profile.panRejected || false);
        setPanRejectedMessage(profile.panRejectedMessage || "");
        savedSnapshot.current = {
          accountName: profile.bankAccountName || "",
          bankName: profile.bankName || "",
          accountNumber: profile.bankAccountNumber || "",
          ifsc: profile.bankIfsc || "",
          pan: profile.bankPan || "",
          dob: profile.bankDob || "",
        };
        if (profile.bankAccountName && profile.bankAccountNumber) {
          setHasSavedDetails(true);
        }
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [user?.id]);

  useEffect(() => {
    if (!editing) return;

    const backSub = BackHandler.addEventListener("hardwareBackPress", () => {
      restoreSnapshot();
      setEditing(false);
      return true;
    });

    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.history.pushState({ editing: true }, "");
      const handlePopState = () => {
        restoreSnapshot();
        setEditing(false);
      };
      window.addEventListener("popstate", handlePopState);
      return () => {
        backSub.remove();
        window.removeEventListener("popstate", handlePopState);
      };
    }

    return () => backSub.remove();
  }, [editing]);

  function restoreSnapshot() {
    const s = savedSnapshot.current;
    setAccountName(s.accountName);
    setBankName(s.bankName);
    setAccountNumber(s.accountNumber);
    setConfirmAccountNumber(s.accountNumber);
    setIfsc(s.ifsc);
    setPan(s.pan);
    setDob(s.dob);
  }

  function maskAccNum(num: string) {
    return num || "";
  }

  function maskPan(p: string) {
    return p || "";
  }

  async function handleSave() {
    if (!accountName.trim()) { Alert.alert(t.required, t.enterAccountHolder); return; }
    if (!bankName.trim()) { Alert.alert(t.required, t.enterBankName); return; }
    if (!accountNumber.trim()) { Alert.alert(t.required, t.enterAccountNumber); return; }
    if (accountNumber.trim() !== confirmAccountNumber.trim()) { Alert.alert(t.mismatch, t.accountNumbersMismatch); return; }
    if (!ifsc.trim()) { Alert.alert(t.required, t.enterIfsc); return; }
    if (ifsc.trim().length !== 11) { Alert.alert(t.invalidInput, t.ifscMustBe11); return; }
    if (pan.trim() && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.trim().toUpperCase())) { Alert.alert(t.invalidInput, t.enterValidPan); return; }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);
    try {
      const existingBank = await Users.getByBankAccount(accountNumber.trim(), user!.id);
      if (existingBank) {
        Alert.alert(t.alreadyRegistered, t.bankAlreadyLinked);
        setSaving(false);
        return;
      }
      if (pan.trim()) {
        const existingPan = await Users.getByPan(pan.trim().toUpperCase(), user!.id);
        if (existingPan) {
          Alert.alert(t.alreadyRegistered, t.panAlreadyLinked);
          setSaving(false);
          return;
        }
      }
      await Users.update(user!.id, {
        bankAccountName: accountName.trim(),
        bankName: bankName.trim(),
        bankAccountNumber: accountNumber.trim(),
        bankIfsc: ifsc.trim().toUpperCase(),
        bankPan: pan.trim().toUpperCase(),
        bankDob: dob.trim(),
        bankVerified: false,
        bankEditAllowed: false,
        bankRejected: false,
        bankRejectedMessage: "",
        panVerified: false,
        panRejected: false,
        panRejectedMessage: "",
        panEditAllowed: false,
      });
      Alert.alert(t.submitted, t.accountDetailsSubmitted, [
        { text: t.ok, onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert(t.error, t.failedSaveAccount);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveBank() {
    if (!accountName.trim()) { Alert.alert(t.required, t.enterAccountHolder); return; }
    if (!bankName.trim()) { Alert.alert(t.required, t.enterBankName); return; }
    if (!accountNumber.trim()) { Alert.alert(t.required, t.enterAccountNumber); return; }
    if (accountNumber.trim() !== confirmAccountNumber.trim()) { Alert.alert(t.mismatch, t.accountNumbersMismatch); return; }
    if (!ifsc.trim()) { Alert.alert(t.required, t.enterIfsc); return; }
    if (ifsc.trim().length !== 11) { Alert.alert(t.invalidInput, t.ifscMustBe11); return; }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);
    try {
      const existingBank = await Users.getByBankAccount(accountNumber.trim(), user!.id);
      if (existingBank) {
        Alert.alert(t.alreadyRegistered, t.bankAlreadyLinked);
        setSaving(false);
        return;
      }
      await Users.update(user!.id, {
        bankAccountName: accountName.trim(),
        bankName: bankName.trim(),
        bankAccountNumber: accountNumber.trim(),
        bankIfsc: ifsc.trim().toUpperCase(),
        bankVerified: false,
        bankEditAllowed: false,
        bankRejected: false,
        bankRejectedMessage: "",
      });
      Alert.alert(t.submitted, t.bankDetailsSubmitted, [
        { text: t.ok, onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert(t.error, t.failedSaveBank);
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePan() {
    if (!pan.trim()) { Alert.alert(t.required, t.enterPanNumber); return; }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.trim().toUpperCase())) { Alert.alert(t.invalidInput, t.enterValidPan); return; }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);
    try {
      const existingPan = await Users.getByPan(pan.trim().toUpperCase(), user!.id);
      if (existingPan) {
        Alert.alert(t.alreadyRegistered, t.panAlreadyLinked);
        setSaving(false);
        return;
      }
      await Users.update(user!.id, {
        bankPan: pan.trim().toUpperCase(),
        bankDob: dob.trim(),
        panVerified: false,
        panRejected: false,
        panRejectedMessage: "",
        panEditAllowed: false,
      });
      Alert.alert(t.submitted, t.panDetailsSubmitted, [
        { text: t.ok, onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert(t.error, t.failedSavePan);
    } finally {
      setSaving(false);
    }
  }

  function handleEditBankPress() {
    if (editAllowed || bankRejected) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setConfirmAccountNumber(accountNumber);
      setEditing("bank");
      return;
    }
    if (!verified) {
      Alert.alert(t.notVerified, t.bankPendingVerification);
      return;
    }
    Alert.alert(t.editingLocked, t.contactAdminBank);
  }

  function handleEditPanPress() {
    if (panEditAllowed || panRejected) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setEditing("pan");
      return;
    }
    if (!panVerified && pan) {
      Alert.alert(t.notVerified, t.panPendingVerification);
      return;
    }
    Alert.alert(t.editingLocked, t.contactAdminPan);
  }

  const showCard = hasSavedDetails && !editing;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + 10, backgroundColor: colors.background, borderBottomColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }]}>
        <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); if (editing) { restoreSnapshot(); setEditing(false); } else { router.back(); } }} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{editing === "bank" ? t.editBankDetails : editing === "pan" ? t.editPanDetails : t.accountDetails}</Text>
        <View style={{ width: 36 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.tint} style={{ marginTop: 60 }} />
          ) : showCard ? (
            <>
              {/* ── Bank Account Section ── */}
              <View style={styles.cardSectionHeader}>
                <Text style={[styles.cardSectionLabel, { color: colors.textSecondary }]}>{t.bankAccount}</Text>
                <Pressable
                  onPress={handleEditBankPress}
                  style={({ pressed }) => [
                    styles.outsideEditBtn,
                    (bankRejected || editAllowed) ? styles.outsideEditBtnActive : null,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <Ionicons
                    name={(editAllowed || bankRejected) ? "create-outline" : "lock-closed-outline"}
                    size={14}
                    color={(bankRejected || editAllowed) ? "#6366F1" : colors.textSecondary}
                  />
                  <Text style={[styles.outsideEditBtnText, { color: (bankRejected || editAllowed) ? "#6366F1" : colors.textSecondary }]}>
                    {(editAllowed || bankRejected) ? t.edit : t.locked}
                  </Text>
                </Pressable>
              </View>
              <View style={[styles.bankCardOuter, { shadowColor: isDark ? "#0f3460" : "#6366F1" }]}>
                <LinearGradient
                  colors={isDark ? ["#1a1a2e", "#16213e", "#0f3460"] : ["#4338CA", "#6366F1", "#818CF8"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.bankCard}
                >
                  <View style={styles.cardCircle1} />
                  <View style={styles.cardCircle2} />
                  <View style={styles.cardCircle3} />

                  {/* Card Header: Title | Status */}
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>{t.bankAccountTitle}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      {verified ? (
                        <View style={styles.verifiedBadge}>
                          <Ionicons name="shield-checkmark" size={11} color="#34D399" />
                          <Text style={styles.verifiedText}>{t.verified}</Text>
                        </View>
                      ) : bankRejected ? (
                        <View style={styles.rejectedBadge}>
                          <Ionicons name="close-circle" size={11} color="#EF4444" />
                          <Text style={styles.rejectedBadgeText}>{t.rejected}</Text>
                        </View>
                      ) : (
                        <View style={styles.pendingBadge}>
                          <Ionicons name="time-outline" size={11} color="#FBBF24" />
                          <Text style={styles.pendingText}>{t.pending}</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Decorative chip row */}
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 18 }}>
                    <View style={styles.bankCardChip}>
                      <View style={styles.chipInner}>
                        <View style={[styles.chipLineH, { top: "30%" }]} />
                        <View style={[styles.chipLineH, { top: "60%" }]} />
                        <View style={[styles.chipLineV, { left: "50%" }]} />
                      </View>
                    </View>
                    <View style={styles.contactlessIcon}>
                      <Ionicons name="wifi" size={16} color="rgba(255,255,255,0.35)" style={{ transform: [{ rotate: "90deg" }] }} />
                    </View>
                  </View>

                  {/* Account Number */}
                  <View style={styles.bankCardAccSection}>
                    <Text style={styles.bankCardAccLabel}>{t.accountNumber}</Text>
                    <Text style={styles.bankCardAccNum} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                      {maskAccNum(accountNumber)}
                    </Text>
                  </View>

                  <View style={styles.bankCardDetailsRow}>
                    <View style={{ flex: 1, marginRight: 12 }}>
                      <Text style={styles.bankCardDetailLabel}>{t.accountHolder}</Text>
                      <Text style={styles.bankCardDetailValue} numberOfLines={1}>{accountName.toUpperCase()}</Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.bankCardDetailLabel}>{t.ifsc}</Text>
                      <Text style={styles.bankCardDetailValue}>{ifsc}</Text>
                    </View>
                  </View>

                  <View style={styles.bankCardDivider} />

                  <View style={styles.bankCardBankRow}>
                    <Ionicons name="business-outline" size={14} color="rgba(255,255,255,0.5)" />
                    <Text style={styles.bankCardBankName}>{bankName.toUpperCase()}</Text>
                    <View style={{ flex: 1 }} />
                    <Text style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.25)", letterSpacing: 1 }}>{t.savings}</Text>
                  </View>

                </LinearGradient>
              </View>

              {/* ── PAN Card ── */}
              {!!pan && (
                <>
                <View style={styles.cardSectionHeader}>
                  <Text style={[styles.cardSectionLabel, { color: colors.textSecondary }]}>{t.panCard}</Text>
                  <Pressable
                    onPress={handleEditPanPress}
                    style={({ pressed }) => [
                      styles.outsideEditBtn,
                      (panRejected || panEditAllowed) ? styles.outsideEditBtnActive : null,
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <Ionicons
                      name={(panEditAllowed || panRejected) ? "create-outline" : "lock-closed-outline"}
                      size={14}
                      color={(panRejected || panEditAllowed) ? "#6366F1" : colors.textSecondary}
                    />
                    <Text style={[styles.outsideEditBtnText, { color: (panRejected || panEditAllowed) ? "#6366F1" : colors.textSecondary }]}>
                      {(panEditAllowed || panRejected) ? t.edit : t.locked}
                    </Text>
                  </Pressable>
                </View>
                <View style={[styles.bankCardOuter, { shadowColor: isDark ? "#4A1A8A" : "#7C3AED" }]}>
                  <LinearGradient
                    colors={isDark ? ["#1B1B3A", "#2D1B69", "#4A1A8A"] : ["#7C3AED", "#8B5CF6", "#A78BFA"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.bankCard, { paddingVertical: 20 }]}
                  >
                    <View style={[styles.cardCircle1, { backgroundColor: "rgba(139,92,246,0.12)" }]} />
                    <View style={[styles.cardCircle2, { backgroundColor: "rgba(139,92,246,0.08)" }]} />

                    <View style={styles.cardHeaderRow}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <View style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" }}>
                          <Ionicons name="document-text" size={15} color="rgba(255,255,255,0.7)" />
                        </View>
                        <Text style={styles.cardTitle}>{t.panCardTitle}</Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        {panVerified ? (
                          <View style={styles.verifiedBadge}>
                            <Ionicons name="shield-checkmark" size={11} color="#34D399" />
                            <Text style={styles.verifiedText}>{t.verified}</Text>
                          </View>
                        ) : panRejected ? (
                          <View style={styles.rejectedBadge}>
                            <Ionicons name="close-circle" size={11} color="#EF4444" />
                            <Text style={styles.rejectedBadgeText}>{t.rejected}</Text>
                          </View>
                        ) : (
                          <View style={styles.pendingBadge}>
                            <Ionicons name="time-outline" size={11} color="#FBBF24" />
                            <Text style={styles.pendingText}>{t.pending}</Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <Text style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.4)", letterSpacing: 1.5, marginBottom: 4 }}>{t.panNumber}</Text>
                    <Text style={{ fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF", letterSpacing: 3, marginBottom: 16 }}>
                      {maskPan(pan)}
                    </Text>

                    <View style={[styles.bankCardDivider, { backgroundColor: "rgba(139,92,246,0.25)" }]} />

                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                      <View style={{ flex: 1, marginRight: 12 }}>
                        <Text style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.4)", letterSpacing: 1 }}>{t.name}</Text>
                        <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.85)", marginTop: 2 }} numberOfLines={1}>{accountName.toUpperCase()}</Text>
                      </View>
                      {!!dob && (
                        <View style={{ alignItems: "flex-end" }}>
                          <Text style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.4)", letterSpacing: 1 }}>{t.dob}</Text>
                          <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.85)", marginTop: 2 }}>{dob}</Text>
                        </View>
                      )}
                    </View>
                    <View style={{ alignItems: "flex-end", marginTop: 8 }}>
                      <Text style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>{t.incomeTaxDept}</Text>
                    </View>

                  </LinearGradient>
                </View>
                </>
              )}
              {!pan && (
                <Pressable
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setEditing("pan"); }}
                  style={({ pressed }) => [
                    styles.saveBtn,
                    { opacity: pressed ? 0.85 : 1, backgroundColor: isDark ? "#2D1B69" : "#7C3AED", marginTop: 20 },
                  ]}
                >
                  <Ionicons name="add-circle-outline" size={18} color="#FFF" />
                  <Text style={styles.saveBtnText}>{t.addPanDetails}</Text>
                </Pressable>
              )}
            </>
          ) : editing === "bank" ? (
            <>
              <View style={[styles.formSectionCard, { backgroundColor: isDark ? "#111827" : "#FFF", borderColor: isDark ? "#1F293780" : "#E5E7EB" }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: isDark ? "#1E3A5F" : "#DBEAFE", alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name="card-outline" size={18} color={isDark ? "#60A5FA" : "#2563EB"} />
                  </View>
                  <Text style={{ fontSize: 15, fontFamily: "Inter_700Bold", color: colors.text }}>{t.editBankAccount}</Text>
                </View>

                {bankRejected && !!bankRejectedMessage && (
                  <View style={[styles.infoCard, { backgroundColor: isDark ? "#1C1017" : "#FEF2F2", borderColor: isDark ? "#7F1D1D40" : "#EF444430", marginBottom: 12 }]}>
                    <Ionicons name="alert-circle" size={18} color="#EF4444" />
                    <Text style={[styles.infoText, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>{bankRejectedMessage}</Text>
                  </View>
                )}

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.accountHolderName}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="person-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.enterAccountHolderPlaceholder} placeholderTextColor={colors.textSecondary} value={accountName} onChangeText={setAccountName} autoCapitalize="words" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.bankNameLabel}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="business-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.enterBankNamePlaceholder} placeholderTextColor={colors.textSecondary} value={bankName} onChangeText={setBankName} autoCapitalize="words" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.accountNumberLabel}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="card-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.enterAccountNumberPlaceholder} placeholderTextColor={colors.textSecondary} value={accountNumber} onChangeText={setAccountNumber} keyboardType="number-pad" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.confirmAccountNumber}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="card-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.reEnterAccountNumber} placeholderTextColor={colors.textSecondary} value={confirmAccountNumber} onChangeText={setConfirmAccountNumber} keyboardType="number-pad" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.ifscCode}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="code-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder="e.g. SBIN0001234" placeholderTextColor={colors.textSecondary} value={ifsc} onChangeText={(v) => setIfsc(v.toUpperCase())} autoCapitalize="characters" maxLength={11} />
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.85 : 1, backgroundColor: "#F59E0B" }]}
                onPress={handleSaveBank}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="save-outline" size={18} color="#FFF" />
                    <Text style={styles.saveBtnText}>{t.saveBankDetails}</Text>
                  </>
                )}
              </Pressable>
            </>
          ) : editing === "pan" ? (
            <>
              <View style={[styles.formSectionCard, { backgroundColor: isDark ? "#111827" : "#FFF", borderColor: isDark ? "#1F293780" : "#E5E7EB" }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: isDark ? "#2D1B69" : "#EDE9FE", alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name="document-text-outline" size={18} color={isDark ? "#A78BFA" : "#7C3AED"} />
                  </View>
                  <Text style={{ fontSize: 15, fontFamily: "Inter_700Bold", color: colors.text }}>{t.editPanCard}</Text>
                </View>

                {panRejected && !!panRejectedMessage && (
                  <View style={[styles.infoCard, { backgroundColor: isDark ? "#1C1017" : "#FEF2F2", borderColor: isDark ? "#7F1D1D40" : "#EF444430", marginBottom: 12 }]}>
                    <Ionicons name="alert-circle" size={18} color="#EF4444" />
                    <Text style={[styles.infoText, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>{panRejectedMessage}</Text>
                  </View>
                )}

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.panNumberLabel}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="document-text-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder="e.g. ABCDE1234F" placeholderTextColor={colors.textSecondary} value={pan} onChangeText={(v) => setPan(v.toUpperCase())} autoCapitalize="characters" maxLength={10} />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.dateOfBirth}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder="DD/MM/YYYY" placeholderTextColor={colors.textSecondary} value={dob} onChangeText={(v) => {
                    const cleaned = v.replace(/[^0-9]/g, "");
                    let formatted = cleaned;
                    if (cleaned.length > 2) formatted = cleaned.slice(0, 2) + "/" + cleaned.slice(2);
                    if (cleaned.length > 4) formatted = cleaned.slice(0, 2) + "/" + cleaned.slice(2, 4) + "/" + cleaned.slice(4, 8);
                    setDob(formatted);
                  }} keyboardType="number-pad" maxLength={10} />
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.85 : 1, backgroundColor: "#F59E0B" }]}
                onPress={handleSavePan}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="save-outline" size={18} color="#FFF" />
                    <Text style={styles.saveBtnText}>{t.savePanDetails}</Text>
                  </>
                )}
              </Pressable>
            </>
          ) : (
            <>
              <View style={[styles.infoCard, { backgroundColor: isDark ? "#0F1A2E" : "#FFF7ED", borderColor: isDark ? "#92400E40" : "#F59E0B30" }]}>
                <Ionicons name="shield-checkmark" size={20} color="#F59E0B" />
                <Text style={[styles.infoText, { color: isDark ? "#FCD34D" : "#92400E" }]}>
                  {t.secureDetailsInfo}
                </Text>
              </View>

              <View style={[styles.formSectionCard, { backgroundColor: isDark ? "#111827" : "#FFF", borderColor: isDark ? "#1F293780" : "#E5E7EB" }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: isDark ? "#1E3A5F" : "#DBEAFE", alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name="card-outline" size={18} color={isDark ? "#60A5FA" : "#2563EB"} />
                  </View>
                  <Text style={{ fontSize: 15, fontFamily: "Inter_700Bold", color: colors.text }}>{t.bankAccountDetails}</Text>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.accountHolderName}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="person-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.enterAccountHolderPlaceholder} placeholderTextColor={colors.textSecondary} value={accountName} onChangeText={setAccountName} autoCapitalize="words" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.bankNameLabel}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="business-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.enterBankNamePlaceholder} placeholderTextColor={colors.textSecondary} value={bankName} onChangeText={setBankName} autoCapitalize="words" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.accountNumberLabel}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="card-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.enterAccountNumberPlaceholder} placeholderTextColor={colors.textSecondary} value={accountNumber} onChangeText={setAccountNumber} keyboardType="number-pad" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.confirmAccountNumber}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="card-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder={t.reEnterAccountNumber} placeholderTextColor={colors.textSecondary} value={confirmAccountNumber} onChangeText={setConfirmAccountNumber} keyboardType="number-pad" />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.ifscCode}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="code-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder="e.g. SBIN0001234" placeholderTextColor={colors.textSecondary} value={ifsc} onChangeText={(v) => setIfsc(v.toUpperCase())} autoCapitalize="characters" maxLength={11} />
                </View>
              </View>

              <View style={[styles.formSectionCard, { backgroundColor: isDark ? "#111827" : "#FFF", borderColor: isDark ? "#1F293780" : "#E5E7EB" }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: isDark ? "#2D1B69" : "#EDE9FE", alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name="document-text-outline" size={18} color={isDark ? "#A78BFA" : "#7C3AED"} />
                  </View>
                  <Text style={{ fontSize: 15, fontFamily: "Inter_700Bold", color: colors.text }}>{t.panCardDetails}</Text>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.panNumberLabel}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="document-text-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder="e.g. ABCDE1234F" placeholderTextColor={colors.textSecondary} value={pan} onChangeText={(v) => setPan(v.toUpperCase())} autoCapitalize="characters" maxLength={10} />
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t.dateOfBirth}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? "#0D1117" : "#F9FAFB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }]}>
                  <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: colors.text }]} placeholder="DD/MM/YYYY" placeholderTextColor={colors.textSecondary} value={dob} onChangeText={(v) => {
                    const cleaned = v.replace(/[^0-9]/g, "");
                    let formatted = cleaned;
                    if (cleaned.length > 2) formatted = cleaned.slice(0, 2) + "/" + cleaned.slice(2);
                    if (cleaned.length > 4) formatted = cleaned.slice(0, 2) + "/" + cleaned.slice(2, 4) + "/" + cleaned.slice(4, 8);
                    setDob(formatted);
                  }} keyboardType="number-pad" maxLength={10} />
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.85 : 1, backgroundColor: "#F59E0B" }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="save-outline" size={18} color="#FFF" />
                    <Text style={styles.saveBtnText}>{t.saveAccountDetails}</Text>
                  </>
                )}
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 18 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  scrollContent: { padding: 20, paddingBottom: 40 },

  bankCardOuter: {
    borderRadius: 18, overflow: "hidden", marginBottom: 20,
    shadowColor: "#0f3460", shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 14,
  },
  bankCard: {
    borderRadius: 18, padding: 22, paddingBottom: 18, position: "relative", overflow: "hidden",
  },
  cardCircle1: {
    position: "absolute", top: -50, right: -30, width: 160, height: 160,
    borderRadius: 80, backgroundColor: "rgba(255,255,255,0.04)",
  },
  cardCircle2: {
    position: "absolute", bottom: -70, left: -40, width: 200, height: 200,
    borderRadius: 100, backgroundColor: "rgba(255,255,255,0.025)",
  },
  cardCircle3: {
    position: "absolute", top: 30, right: 60, width: 80, height: 80,
    borderRadius: 40, backgroundColor: "rgba(255,255,255,0.015)",
  },
  cardHeaderRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20,
  },
  cardTitle: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.6)", letterSpacing: 1.2,
  },
  inCardEditBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(255,255,255,0.12)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.15)",
  },
  inCardEditBtnText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.8)" },
  rejectedBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(239,68,68,0.18)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
    borderWidth: 1, borderColor: "rgba(239,68,68,0.25)",
  },
  rejectedBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#EF4444" },
  inCardRejectionBox: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    marginTop: 14, padding: 12, borderRadius: 10,
    backgroundColor: "rgba(239,68,68,0.12)", borderWidth: 1, borderColor: "rgba(239,68,68,0.2)",
  },
  inCardRejectionTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#FCA5A5", marginBottom: 2 },
  inCardRejectionMsg: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(252,165,165,0.8)", lineHeight: 16 },
  inCardInfoBox: {
    flexDirection: "row", alignItems: "center", gap: 6,
    marginTop: 12, padding: 10, borderRadius: 8,
    backgroundColor: "rgba(251,191,36,0.1)", borderWidth: 1, borderColor: "rgba(251,191,36,0.2)",
  },
  inCardInfoText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#FBBF24" },
  inCardSuccessBox: {
    flexDirection: "row", alignItems: "center", gap: 6,
    marginTop: 12, padding: 10, borderRadius: 8,
    backgroundColor: "rgba(52,211,153,0.1)", borderWidth: 1, borderColor: "rgba(52,211,153,0.2)",
  },
  inCardSuccessText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#34D399" },
  cardSectionHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginBottom: 10, paddingHorizontal: 2,
  },
  cardSectionLabel: {
    fontSize: 14, fontFamily: "Inter_600SemiBold",
  },
  outsideEditBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
  },
  outsideEditBtnActive: {
    backgroundColor: "rgba(99,102,241,0.12)", borderWidth: 1, borderColor: "rgba(99,102,241,0.25)",
  },
  outsideEditBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  cardBottomEditRow: {
    alignItems: "flex-end", marginTop: 14,
  },
  bottomEditBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
  },
  bottomEditBtnActive: {
    backgroundColor: "rgba(99,102,241,0.55)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)",
  },
  bottomEditBtnDefault: {
    backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
  },
  bottomEditBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  bankCardChip: {
    width: 40, height: 28, borderRadius: 6, backgroundColor: "#D4A853",
    overflow: "hidden", position: "relative",
  },
  chipInner: { flex: 1, position: "relative" },
  chipLineH: {
    position: "absolute", left: 0, right: 0, height: 1,
    backgroundColor: "rgba(0,0,0,0.18)",
  } as any,
  chipLineV: {
    position: "absolute", top: 0, bottom: 0, width: 1,
    backgroundColor: "rgba(0,0,0,0.18)",
  } as any,
  contactlessIcon: {
    opacity: 0.6,
  },
  verifiedBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(52,211,153,0.12)", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20,
    borderWidth: 1, borderColor: "rgba(52,211,153,0.2)",
  },
  verifiedText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#34D399" },
  pendingBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(251,191,36,0.12)", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20,
    borderWidth: 1, borderColor: "rgba(251,191,36,0.2)",
  },
  pendingText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#FBBF24" },
  bankCardAccSection: { marginBottom: 20 },
  bankCardAccLabel: {
    fontSize: 9, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.35)",
    letterSpacing: 1.8, marginBottom: 6,
  },
  bankCardAccNum: {
    fontSize: 16, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.9)", letterSpacing: 3,
  },
  bankCardDetailsRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 14,
  },
  bankCardDetailLabel: {
    fontSize: 8, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.3)",
    letterSpacing: 1.4, marginBottom: 3,
  },
  bankCardDetailValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.85)" },
  bankCardDivider: {
    height: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.1)", marginBottom: 10,
  },
  bankCardBankRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
  },
  bankCardBankName: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.45)", letterSpacing: 0.8 },

  statusCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 16,
  },
  statusTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  statusDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },

  editBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 14, borderRadius: 12,
  },
  editBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  infoCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 24,
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  formSection: { marginBottom: 24 },
  formSectionCard: {
    borderRadius: 16, borderWidth: 1, padding: 18, marginBottom: 18,
  },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 6, marginTop: 14 },
  inputWrap: {
    flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 14, height: 48,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  saveBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 14, borderRadius: 12,
  },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#FFF" },
});
