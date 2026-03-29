import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { router, Redirect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { useLanguage } from "@/lib/language-context";
import { Wallet } from "@/lib/firestore";
import type { WalletTransaction } from "@/lib/firestore";

const INITIAL_COUNT = 10;

export default function PayoutHistoryScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { t } = useLanguage();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [payouts, setPayouts] = useState<WalletTransaction[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      const txns = await Wallet.getTransactions(user.id);
      setPayouts(txns.filter(item => item.type === "admin_payout" || item.type === "withdrawal"));
    } catch {
      setError(t.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  }, [user, t]);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/auth" />;

  function formatDate(iso: string) {
    const d = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return t.justNow;
    if (diff < 3600000) return t.mAgo.replace("{count}", String(Math.floor(diff / 60000)));
    if (diff < 86400000) return t.hAgo.replace("{count}", String(Math.floor(diff / 3600000)));
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined });
  }

  const totalPaid = payouts.reduce((sum, p) => sum + Math.abs(p.amountRupees), 0);
  const displayList = showAll ? payouts : payouts.slice(0, INITIAL_COUNT);
  const remainingCount = payouts.length - INITIAL_COUNT;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t.payoutHistory}</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} colors={[colors.tint]} progressBackgroundColor={colors.card} />
        }
      >
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.errorText, { color: colors.text }]}>{error}</Text>
            <Pressable
              style={[styles.retryBtn, { backgroundColor: colors.tint }]}
              onPress={() => { setError(null); setLoading(true); loadData(); }}
            >
              <Ionicons name="refresh" size={18} color="#FFF" />
              <Text style={styles.retryBtnText}>{t.retry}</Text>
            </Pressable>
          </View>
        ) : loading ? (
          <ActivityIndicator size="large" color={colors.tint} style={{ marginVertical: 40 }} />
        ) : (
          <>
            <View style={[styles.summaryCard, { backgroundColor: isDark ? "#1E293B" : "#F0F9FF", borderColor: isDark ? "rgba(59,130,246,0.2)" : "rgba(59,130,246,0.15)" }]}>
              <View style={{ alignItems: "center" }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "#0D948820", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
                  <Ionicons name="wallet-outline" size={24} color="#0D9488" />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t.totalPayoutsReceived}</Text>
                <Text style={[styles.summaryAmount, { color: colors.text }]}>{"\u20B9"}{totalPaid.toLocaleString("en-IN")}</Text>
                <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textSecondary, marginTop: 4 }}>
                  {payouts.length} {payouts.length !== 1 ? t.payouts : t.payout}
                </Text>
              </View>
            </View>

            {payouts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="receipt-outline" size={56} color={colors.textSecondary} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>{t.noPayoutsYet}</Text>
                <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                  {t.noPayoutsDesc}
                </Text>
              </View>
            ) : (
              <View style={styles.historySection}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.payoutHistory}</Text>
                <View style={[styles.historyCard, { backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#FFF", borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }]}>
                  {displayList.map((p, i) => {
                    const desc = p.description || "";
                    const bankMatch = desc.match(/to\s+(.+?)\s+\*{4}(\d+)$/);
                    const noteMatch = desc.match(/\(([^)]+)\)/);

                    return (
                      <View key={p.id}>
                        {i > 0 && <View style={[styles.sep, { backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" }]} />}
                        <View style={styles.historyRow}>
                          <View style={[styles.historyIcon, { backgroundColor: "#0D948815" }]}>
                            <Ionicons name="arrow-down-circle" size={18} color="#0D9488" />
                          </View>
                          <View style={styles.historyInfo}>
                            <Text style={[styles.historyAmount, { color: colors.text }]}>
                              {"\u20B9"}{Math.abs(p.amountRupees).toLocaleString("en-IN")}
                            </Text>
                            <Text style={[styles.historyMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                              {bankMatch ? `${bankMatch[1]} ****${bankMatch[2]}` : t.bankTransfer} · {formatDate(p.createdAt)}
                            </Text>
                            {noteMatch && (
                              <Text style={[styles.historyNote, { color: colors.textSecondary }]} numberOfLines={1}>
                                {noteMatch[1]}
                              </Text>
                            )}
                          </View>
                          <View style={[styles.statusBadge, { backgroundColor: "#0D948815" }]}>
                            <Text style={[styles.statusText, { color: "#0D9488" }]}>{t.paid}</Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
                {payouts.length > INITIAL_COUNT && !showAll && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.showMoreBtn,
                      {
                        backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "#F1F5F9",
                        borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowAll(true); }}
                  >
                    <Text style={[styles.showMoreText, { color: colors.tint }]}>
                      {(remainingCount > 1 ? t.showMorePayoutsPlural : t.showMorePayouts).replace("{count}", String(remainingCount))}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.tint} />
                  </Pressable>
                )}
              </View>
            )}

            <View style={{ height: 40 }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  scroll: { paddingHorizontal: 16, paddingTop: 20 },

  summaryCard: {
    alignItems: "center", paddingVertical: 24, borderRadius: 20, borderWidth: 1, marginBottom: 20,
  },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 4 },
  summaryAmount: { fontSize: 32, fontFamily: "Inter_700Bold" },

  emptyContainer: { alignItems: "center", paddingVertical: 48 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", marginTop: 16 },
  emptyDesc: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 8, paddingHorizontal: 32, lineHeight: 20 },

  historySection: { marginBottom: 10 },
  historyCard: { borderRadius: 20, borderWidth: 1, overflow: "hidden" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 14 },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: 48 },
  historyRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 16 },
  historyIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  historyInfo: { flex: 1 },
  historyAmount: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  historyMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  historyNote: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1, fontStyle: "italic" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  showMoreBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 14, borderRadius: 16, borderWidth: 1, marginTop: 12,
  },
  showMoreText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  errorContainer: { alignItems: "center" as const, paddingVertical: 60 },
  errorText: { fontSize: 16, fontFamily: "Inter_500Medium", textAlign: "center" as const, marginTop: 16, marginBottom: 20, paddingHorizontal: 20 },
  retryBtn: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  retryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
