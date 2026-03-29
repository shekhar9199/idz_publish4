import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  RefreshControl,
  Alert,
} from "react-native";
import { router, useFocusEffect, Redirect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { useLanguage } from "@/lib/language-context";
import { Users, Wallet } from "@/lib/firestore";

const PRESETS = [50, 100, 200, 500, 1000];
const MIN_ADD_AMOUNT = 50;


export default function WalletScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated, isLoading } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const [walletBalance, setWalletBalance] = useState(0);
  const [coinBalance, setCoinBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addMoneyVisible, setAddMoneyVisible] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [redeemVisible, setRedeemVisible] = useState(false);
  const [redeemCoins, setRedeemCoins] = useState("");
  const [redeemLoading, setRedeemLoading] = useState(false);

  const inputRef = useRef<TextInput>(null);

  const loadWalletData = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      const prof = await Users.getById(user.id);
      setWalletBalance(prof?.walletBalance || 0);
      setCoinBalance(prof?.walletCoins || prof?.coins || 0);
    } catch {
      setError(t.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { loadWalletData(); }, [loadWalletData]);

  useFocusEffect(
    useCallback(() => {
      loadWalletData();
    }, [loadWalletData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await loadWalletData();
    setRefreshing(false);
  }, [loadWalletData]);

  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/auth" />;

  const rupeeBalance = walletBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const payAmount = parseInt(customAmount, 10) || 0;

  function handlePresetTap(amount: number) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPreset(amount);
    setCustomAmount(String(amount));
  }

  function handleCustomChange(text: string) {
    const cleaned = text.replace(/[^0-9]/g, "");
    setCustomAmount(cleaned);
    const num = parseInt(cleaned, 10);
    setSelectedPreset(PRESETS.includes(num) ? num : null);
  }

  function handleProceedPay() {
    if (payAmount < MIN_ADD_AMOUNT) {
      Alert.alert(t.minimumAmount, t.minAddAmount.replace("{amount}", String(MIN_ADD_AMOUNT)));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Keyboard.dismiss();
    setAddMoneyVisible(false);
    setSelectedPreset(null);
    setCustomAmount("");
    router.push({ pathname: "/upi-payment", params: { amount: String(payAmount) } });
  }

  function handleCloseSheet() {
    Keyboard.dismiss();
    setAddMoneyVisible(false);
    setSelectedPreset(null);
    setCustomAmount("");
  }

  async function handleRedeemCoins() {
    const coins = parseInt(redeemCoins, 10);
    if (isNaN(coins) || coins <= 0) {
      Alert.alert(t.invalidInput, t.enterValidCoins);
      return;
    }
    if (coins < 100) {
      Alert.alert(t.minimum, t.min100CoinsRequired);
      return;
    }
    if (coins % 100 !== 0) {
      Alert.alert(t.invalidInput, t.coinsMultiples);
      return;
    }
    if (coins > coinBalance) {
      Alert.alert(t.insufficient, t.notEnoughCoinsAlert);
      return;
    }
    setRedeemLoading(true);
    try {
      const result = await Wallet.redeemCoins(user!.id, coins);
      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const rupees = (coins / 100) * 10;
        setCoinBalance((prev) => prev - coins);
        setWalletBalance((prev) => prev + rupees);
        setRedeemVisible(false);
        setRedeemCoins("");
        Alert.alert(t.success, result.message);
      } else {
        Alert.alert(t.error, result.message);
      }
    } catch {
      Alert.alert(t.error, t.failedRedeem);
    } finally {
      setRedeemLoading(false);
    }
  }

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <View style={[s.header, { paddingTop: topPadding + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: colors.text }]}>{t.wallet}</Text>
        <Pressable
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/transactions"); }}
          hitSlop={12}
          style={s.headerIcon}
        >
          <Ionicons name="receipt-outline" size={22} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: bottomPadding + 40 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
            progressBackgroundColor={colors.card}
          />
        }
      >
        {error ? (
          <View style={s.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.textSecondary} />
            <Text style={[s.errorText, { color: colors.text }]}>{error}</Text>
            <Pressable
              style={[s.retryBtn, { backgroundColor: colors.tint }]}
              onPress={() => { setError(null); setLoading(true); loadWalletData(); }}
            >
              <Ionicons name="refresh" size={18} color="#FFF" />
              <Text style={s.retryBtnText}>{t.retry}</Text>
            </Pressable>
          </View>
        ) : (
        <>
        <LinearGradient
          colors={isDark ? ["#14532D", "#064E3B", "#065F46"] : ["#059669", "#10B981", "#34D399"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.mainCard}
        >
          <View style={s.mainCardInner}>
            <View style={s.balanceRow}>
              <View style={s.balanceSection}>
                <Text style={s.balanceLabel}>{t.balance}</Text>
                {loading ? (
                  <ActivityIndicator size="small" color="rgba(255,255,255,0.8)" style={{ marginTop: 4 }} />
                ) : (
                  <Text style={s.balanceAmount}>{"\u20B9"}{rupeeBalance}</Text>
                )}
              </View>
              <View style={s.balanceDivider} />
              <View style={s.balanceSection}>
                <Text style={s.balanceLabel}>{t.digiCoins}</Text>
                {loading ? (
                  <ActivityIndicator size="small" color="rgba(255,255,255,0.8)" style={{ marginTop: 4 }} />
                ) : (
                  <View style={s.coinRow}>
                    <View style={s.coinIcon}>
                      <Text style={s.coinIconText}>D</Text>
                    </View>
                    <Text style={s.balanceAmount}>{coinBalance.toLocaleString("en-IN")}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          <View style={s.mainDeco1} />
          <View style={s.mainDeco2} />
          <View style={s.mainDeco3} />
        </LinearGradient>

        <View style={s.quickActions}>
          {[
            { icon: "add-circle" as const, label: t.addMoney, color: "#10B981", onPress: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setAddMoneyVisible(true); } },
            { icon: "swap-horizontal-outline" as const, label: t.redeem, color: "#F59E0B", onPress: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setRedeemVisible(true); } },
            { icon: "gift" as const, label: t.invite, color: "#8B5CF6", onPress: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.push("/invite-earn"); } },
          ].map((item) => (
            <Pressable
              key={item.label}
              style={({ pressed }) => [s.quickActionBtn, { backgroundColor: isDark ? "#111111" : "#FFF", borderWidth: 1, borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)", opacity: pressed ? 0.8 : 1 }]}
              onPress={item.onPress}
            >
              <View style={[s.quickActionIcon, { backgroundColor: item.color + "14" }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <Text style={[s.quickActionLabel, { color: colors.text }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [s.inviteBar, { opacity: pressed ? 0.92 : 1 }]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.push("/invite-earn"); }}
        >
          <LinearGradient
            colors={["#7C3AED", "#9333EA"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={s.inviteGradient}
          >
            <View style={s.inviteIconBg}>
              <Ionicons name="people" size={18} color="#FFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.inviteTitle}>{t.inviteEarnRewards}</Text>
              <Text style={s.inviteSub}>{t.shareCodeEarn}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.6)" />
          </LinearGradient>
        </Pressable>

        <View style={s.trustedBadge}>
          <Ionicons name="shield-checkmark" size={16} color="#10B981" />
          <Text style={[s.trustedText, { color: isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.35)" }]}>{t.safeTrusted}</Text>
        </View>
        </>
        )}
      </ScrollView>

      {addMoneyVisible && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable style={s.sheetBackdrop} onPress={handleCloseSheet} />
          <KeyboardAvoidingView
            style={s.sheetKAV}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={0}
          >
            <View
              style={[
                s.sheetBox,
                {
                  backgroundColor: isDark ? "#111827" : "#FFF",
                  paddingBottom: Math.max(insets.bottom, 16),
                },
              ]}
            >
              <View style={[s.sheetHandle, { backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }]} />

              <ScrollView
                bounces={false}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.sheetContent}
              >
                <Text style={[s.sheetTitle, { color: colors.text }]}>{t.addMoneyToWallet}</Text>

                <View style={s.presetGrid}>
                  {PRESETS.map((amt) => (
                    <Pressable
                      key={amt}
                      style={[
                        s.presetChip,
                        {
                          backgroundColor: selectedPreset === amt ? colors.tint + "15" : isDark ? "rgba(255,255,255,0.04)" : "#F1F5F9",
                          borderColor: selectedPreset === amt ? colors.tint : isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                        },
                      ]}
                      onPress={() => handlePresetTap(amt)}
                    >
                      <Text style={[s.presetText, { color: selectedPreset === amt ? colors.tint : colors.text }]}>
                        {"\u20B9"}{amt}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  style={[s.customInputWrap, { backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "#F1F5F9", borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }]}
                  onPress={() => inputRef.current?.focus()}
                >
                  <Text style={[s.customPrefix, { color: colors.textSecondary }]}>{"\u20B9"}</Text>
                  <TextInput
                    ref={inputRef}
                    style={[s.customInput, { color: colors.text }]}
                    placeholder={t.enterCustomAmount}
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="number-pad"
                    value={customAmount}
                    onChangeText={handleCustomChange}
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                  />
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    s.proceedBtn,
                    {
                      backgroundColor: payAmount >= MIN_ADD_AMOUNT ? colors.tint : isDark ? "#374151" : "#D1D5DB",
                      opacity: pressed && payAmount >= MIN_ADD_AMOUNT ? 0.85 : 1,
                    },
                  ]}
                  onPress={handleProceedPay}
                  disabled={payAmount < MIN_ADD_AMOUNT}
                >
                  <Text style={[s.proceedText, { color: payAmount >= MIN_ADD_AMOUNT ? "#FFF" : colors.textSecondary }]}>
                    {payAmount >= MIN_ADD_AMOUNT ? `${t.proceedToPay} \u20B9${payAmount}` : t.minRequired.replace("{amount}", String(MIN_ADD_AMOUNT))}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}

      {redeemVisible && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable style={s.sheetBackdrop} onPress={() => { Keyboard.dismiss(); setRedeemVisible(false); setRedeemCoins(""); }} />
          <KeyboardAvoidingView
            style={s.sheetKAV}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={0}
          >
            <View
              style={[
                s.sheetBox,
                {
                  backgroundColor: isDark ? "#111827" : "#FFF",
                  paddingBottom: Math.max(insets.bottom, 16),
                },
              ]}
            >
              <View style={[s.sheetHandle, { backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }]} />

              <ScrollView
                bounces={false}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.sheetContent}
              >
                <Text style={[s.sheetTitle, { color: colors.text }]}>{t.redeemCoins}</Text>

                <View style={{ backgroundColor: isDark ? "rgba(245,158,11,0.08)" : "#FFF7ED", borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: isDark ? "rgba(245,158,11,0.2)" : "#FDE68A" }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <Ionicons name="star" size={18} color="#F59E0B" />
                    <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.text }}>{t.yourCoins}</Text>
                  </View>
                  <Text style={{ fontSize: 28, fontFamily: "Inter_700Bold", color: "#F59E0B" }}>{coinBalance.toLocaleString("en-IN")}</Text>
                  <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textSecondary, marginTop: 4 }}>100 coins = {"\u20B9"}10</Text>
                </View>

                <View style={s.presetGrid}>
                  {[100, 200, 500, 1000].map((amt) => (
                    <Pressable
                      key={amt}
                      style={[
                        s.presetChip,
                        {
                          backgroundColor: redeemCoins === String(amt) ? "#F59E0B15" : isDark ? "rgba(255,255,255,0.04)" : "#F1F5F9",
                          borderColor: redeemCoins === String(amt) ? "#F59E0B" : isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                        },
                      ]}
                      onPress={() => setRedeemCoins(String(amt))}
                    >
                      <Text style={[s.presetText, { color: redeemCoins === String(amt) ? "#F59E0B" : colors.text }]}>
                        {amt}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  style={[s.customInputWrap, {
                    backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "#F1F5F9",
                    borderColor: redeemCoins && parseInt(redeemCoins, 10) > coinBalance ? "#EF4444" : isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                    borderWidth: redeemCoins && parseInt(redeemCoins, 10) > coinBalance ? 1.5 : 1,
                  }]}
                  onPress={() => {}}
                >
                  <Ionicons name="star" size={16} color={redeemCoins && parseInt(redeemCoins, 10) > coinBalance ? "#EF4444" : colors.textSecondary} style={{ marginRight: 4 }} />
                  <TextInput
                    style={[s.customInput, { color: redeemCoins && parseInt(redeemCoins, 10) > coinBalance ? "#EF4444" : colors.text }]}
                    placeholder={t.enterCoinsPlaceholder}
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="number-pad"
                    value={redeemCoins}
                    onChangeText={setRedeemCoins}
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                  />
                </Pressable>

                {redeemCoins && parseInt(redeemCoins, 10) > coinBalance ? (
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 8, backgroundColor: isDark ? "rgba(239,68,68,0.08)" : "#FEF2F2", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}>
                    <Ionicons name="alert-circle" size={16} color="#EF4444" />
                    <Text style={{ fontSize: 13, fontFamily: "Inter_500Medium", color: "#EF4444" }}>{t.notEnoughCoins.replace("{count}", coinBalance.toLocaleString("en-IN"))}</Text>
                  </View>
                ) : redeemCoins && parseInt(redeemCoins, 10) >= 100 && parseInt(redeemCoins, 10) % 100 === 0 ? (
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 8 }}>
                    <Text style={{ fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textSecondary }}>{t.youWillReceive}</Text>
                    <Text style={{ fontSize: 15, fontFamily: "Inter_700Bold", color: "#10B981" }}>{"\u20B9"}{((parseInt(redeemCoins, 10) / 100) * 10).toFixed(0)}</Text>
                    <Text style={{ fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textSecondary }}>{t.inWallet}</Text>
                  </View>
                ) : null}

                <Pressable
                  style={({ pressed }) => [
                    s.proceedBtn,
                    {
                      backgroundColor: parseInt(redeemCoins, 10) >= 100 && parseInt(redeemCoins, 10) <= coinBalance ? "#F59E0B" : isDark ? "#374151" : "#D1D5DB",
                      opacity: pressed && parseInt(redeemCoins, 10) >= 100 && parseInt(redeemCoins, 10) <= coinBalance ? 0.85 : 1,
                    },
                  ]}
                  onPress={handleRedeemCoins}
                  disabled={redeemLoading || !(parseInt(redeemCoins, 10) >= 100) || parseInt(redeemCoins, 10) > coinBalance}
                >
                  {redeemLoading ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Text style={[s.proceedText, { color: parseInt(redeemCoins, 10) >= 100 && parseInt(redeemCoins, 10) <= coinBalance ? "#FFF" : colors.textSecondary }]}>
                      {parseInt(redeemCoins, 10) > coinBalance ? t.insufficientCoins : parseInt(redeemCoins, 10) >= 100 ? t.redeemXCoins.replace("{count}", redeemCoins) : t.min100Coins}
                    </Text>
                  )}
                </Pressable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },

  headerIcon: { padding: 4 },
  mainCard: { borderRadius: 20, marginBottom: 20, overflow: "hidden" },
  mainCardInner: { padding: 22, zIndex: 1 },
  balanceRow: { flexDirection: "row", alignItems: "center" },
  balanceSection: { flex: 1, alignItems: "center" },
  balanceLabel: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.85)",
    textTransform: "uppercase", letterSpacing: 0.8,
  },
  balanceAmount: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#FFF", marginTop: 4 },
  coinRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 },
  coinIcon: {
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: "#FCD34D",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "#F59E0B",
  },
  coinIconText: {
    fontSize: 10, fontFamily: "Inter_700Bold", color: "#92400E",
    marginTop: -1,
  },
  balanceDivider: { width: 1, height: 40, backgroundColor: "rgba(255,255,255,0.15)" },
  mainDeco1: {
    position: "absolute", top: -40, right: -20,
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  mainDeco2: {
    position: "absolute", bottom: -30, left: -30,
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  mainDeco3: {
    position: "absolute", top: 10, left: 40,
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  trustedBadge: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 14, marginTop: 4,
  },
  trustedText: {
    fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.45)",
  },

  quickActions: { flexDirection: "row", gap: 10, marginBottom: 20 },
  quickActionBtn: {
    flex: 1, alignItems: "center", paddingVertical: 14, borderRadius: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  quickActionIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  quickActionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  inviteBar: { marginBottom: 20, borderRadius: 16, overflow: "hidden" },
  inviteGradient: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 14, paddingHorizontal: 16,
  },
  inviteIconBg: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center", justifyContent: "center",
  },
  inviteTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  inviteSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", marginTop: 1 },


  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheetKAV: { flex: 1, justifyContent: "flex-end" },
  sheetBox: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: "80%", overflow: "hidden",
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginTop: 10, marginBottom: 6 },
  sheetContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 18 },

  presetGrid: { flexDirection: "row", gap: 10, marginBottom: 14 },
  presetChip: {
    flex: 1, alignItems: "center", paddingVertical: 14, borderRadius: 14, borderWidth: 1.5,
  },
  presetText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  customInputWrap: {
    flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1,
    paddingHorizontal: 14, height: 52, marginBottom: 18,
  },
  customPrefix: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginRight: 6 },
  customInput: { flex: 1, fontSize: 16, fontFamily: "Inter_500Medium" },

  proceedBtn: {
    alignItems: "center", justifyContent: "center", paddingVertical: 16, borderRadius: 16,
  },
  proceedText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  errorContainer: { alignItems: "center" as const, paddingVertical: 60 },
  errorText: { fontSize: 16, fontFamily: "Inter_500Medium", textAlign: "center" as const, marginTop: 16, marginBottom: 20, paddingHorizontal: 20 },
  retryBtn: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  retryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
