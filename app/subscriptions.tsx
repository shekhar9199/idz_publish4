import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { getOttApps } from "@/lib/admin-storage";
import type { OttApp } from "@/lib/admin-storage";
import { saveSubRequest } from "@/lib/storage";
import { Orders, Wallet, OttApps } from "@/lib/firestore";
import { useLanguage } from "@/lib/language-context";

function renderFormattedText(text: string, baseStyle: any) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  lines.forEach((line, li) => {
    if (li > 0) elements.push(<Text key={`br-${li}`}>{"\n"}</Text>);
    const parts = line.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
    parts.forEach((part, pi) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        elements.push(<Text key={`${li}-${pi}`} style={[baseStyle, { fontFamily: "Inter_700Bold" }]}>{part.slice(2, -2)}</Text>);
      } else if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
        elements.push(<Text key={`${li}-${pi}`} style={[baseStyle, { fontStyle: "italic" }]}>{part.slice(1, -1)}</Text>);
      } else {
        elements.push(<Text key={`${li}-${pi}`}>{part}</Text>);
      }
    });
  });
  return elements;
}

export default function SubscriptionsScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useLanguage();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [requestedApps, setRequestedApps] = useState<Set<string>>(new Set());
  const [loadingApp, setLoadingApp] = useState<string | null>(null);
  const [expandedDescs, setExpandedDescs] = useState<Set<string>>(new Set());
  const [apps, setApps] = useState<OttApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingOrderAppNames, setPendingOrderAppNames] = useState<Set<string>>(new Set());

  useEffect(() => {
    getOttApps().then((a) => { setApps(a); setLoading(false); }).catch(() => setLoading(false));
    if (user) {
      Orders.getByUser(user.id).then((orders) => {
        const pending = new Set<string>();
        orders.forEach((o: any) => {
          if (o.service_name === "Premium Subscription" && o.status === "pending") {
            if (o.plan) pending.add(o.plan);
          }
        });
        setPendingOrderAppNames(pending);
      }).catch(() => {});
    }
  }, [user]);

  async function handleRequest(app: OttApp) {
    if (!user) return;
    if (pendingOrderAppNames.has(app.name)) {
      Alert.alert(t.orderPendingBadge, t.orderPendingDesc.replace("{name}", app.name));
      return;
    }
    const stock = typeof app.stockCount === "number" ? app.stockCount : parseInt(String(app.stockCount ?? "0"), 10) || 0;
    if (stock <= 0) {
      Alert.alert(t.unavailable, t.appOutOfStock);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoadingApp(app.id);

    const priceRs = parseInt(app.price.replace(/,/g, ""), 10) || 0;

    try {
      const balance = await Wallet.getRupeeBalance(user.id);
      if (balance < priceRs) {
        Alert.alert(
          t.insufficientBalance,
          t.needAmountMsg.replace("{need}", priceRs.toLocaleString("en-IN")).replace("{have}", balance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })),
          [
            { text: t.cancel, style: "cancel" },
            { text: t.goToWallet, onPress: () => router.push("/wallet") },
          ]
        );
        setLoadingApp(null);
        return;
      }

      let newStock: number;
      try {
        newStock = await OttApps.decrementStock(app.id);
      } catch {
        Alert.alert(t.unavailable, t.appOutOfStock);
        setLoadingApp(null);
        return;
      }

      setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, stockCount: newStock, outOfStock: newStock <= 0 } : a));

      await saveSubRequest({
        appId: app.id,
        appName: app.name,
        userName: user.name,
        userEmail: user.email,
      });
      const order = await Orders.create({
        user_id: user.id,
        user_name: user.name,
        user_email: user.email,
        service_name: "Premium Subscription",
        plan: app.name,
        price: app.price,
        details: `Duration: ${app.durationMonths ? app.durationMonths + " Month(s)" : app.durationYear ? app.durationYear + " Year(s)" : "N/A"} | Paid via Wallet (\u20B9${priceRs})`,
      });

      await Wallet.addRupees(user.id, -priceRs);
      await Wallet.addTransaction({
        userId: user.id,
        type: "deduction",
        coins: 0,
        amountRupees: -priceRs,
        description: `Subscription: ${app.name}`,
        orderId: order.id,
        createdAt: new Date().toISOString(),
      });
      setRequestedApps((prev) => new Set(prev).add(app.id));
      setPendingOrderAppNames((prev) => new Set(prev).add(app.name));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(t.subsSubscribed, t.subsSubscribedMsg.replace("{name}", app.name).replace("{price}", String(priceRs)));
    } catch {
      Alert.alert(t.error, t.subsFailedProcess);
    } finally {
      setLoadingApp(null);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: topPadding + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={[styles.backBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t.subsPremiumApps}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={isDark ? ["rgba(13,148,136,0.12)", "rgba(13,148,136,0.03)"] : ["rgba(13,148,136,0.08)", "rgba(13,148,136,0.02)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroBanner, { borderColor: isDark ? "rgba(13,148,136,0.2)" : "rgba(13,148,136,0.15)" }]}
        >
          <View style={styles.heroIconRow}>
            <View style={[styles.heroIconWrap, { backgroundColor: "rgba(13,148,136,0.15)" }]}>
              <Ionicons name="diamond" size={20} color="#14B8A6" />
            </View>
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>{t.subsGetPremium}</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            {t.subsHeroDesc}
          </Text>
        </LinearGradient>

        {loading ? (
          <ActivityIndicator size="large" color={colors.tint} style={{ marginTop: 40 }} />
        ) : apps.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconWrap, { backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }]}>
              <Ionicons name="tv-outline" size={40} color={colors.textSecondary + "60"} />
            </View>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t.subsNoApps}</Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary + "80" }]}>{t.subsCheckBack}</Text>
          </View>
        ) : (
          apps.map((app, index) => {
            const isRequested = requestedApps.has(app.id);
            const hasPendingOrder = pendingOrderAppNames.has(app.name);
            const isLoading = loadingApp === app.id;
            const sc = typeof app.stockCount === "number" ? app.stockCount : parseInt(String(app.stockCount ?? "0"), 10) || 0;
            const isOutOfStock = sc <= 0;
            const stockColor = sc <= 0 ? "#EF4444" : sc <= 5 ? "#F59E0B" : "#22C55E";
            const stockLabel = sc <= 0 ? t.outOfStock : sc <= 5 ? t.subsOnlyLeft.replace("{count}", String(sc)) : t.subsInStock.replace("{count}", String(sc));
            const priceRs = parseInt(app.price.replace(/,/g, ""), 10) || 0;
            const durationText = app.durationYear && parseInt(app.durationYear) > 0 ? t.subsYearly : app.durationMonths && parseInt(app.durationMonths) > 1 ? t.subsMonthsCount.replace("{count}", app.durationMonths) : t.subsMonthlyLabel;
            const durationSuffix = app.durationYear && parseInt(app.durationYear) > 0 ? "/yr" : app.durationMonths && parseInt(app.durationMonths) > 1 ? `/${app.durationMonths}mo` : t.perMonth;

            return (
              <View
                key={app.id}
                style={[
                  styles.appCard,
                  {
                    backgroundColor: isDark ? "#111111" : colors.card,
                    borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                    opacity: isOutOfStock ? 0.75 : 1,
                  },
                  !isDark && {
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.06,
                    shadowRadius: 8,
                    elevation: 2,
                  },
                ]}
              >
                <View style={styles.appCardTop}>
                  <View style={[styles.appIconWrap, { backgroundColor: app.color + "15" }]}>
                    <MaterialCommunityIcons name={app.icon as any} size={28} color={app.color} />
                  </View>
                  <View style={styles.appInfo}>
                    <Text style={[styles.appName, { color: colors.text }]}>{app.name}</Text>
                    {app.description ? (
                      <>
                        <Text
                          style={[styles.appDesc, { color: colors.textSecondary }]}
                          numberOfLines={expandedDescs.has(app.id) ? undefined : 2}
                        >
                          {renderFormattedText(app.description, styles.appDesc)}
                        </Text>
                        {app.description.length > 60 && (
                          <Pressable
                            onPress={() => {
                              setExpandedDescs((prev) => {
                                const next = new Set(prev);
                                if (next.has(app.id)) next.delete(app.id);
                                else next.add(app.id);
                                return next;
                              });
                            }}
                            hitSlop={6}
                          >
                            <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.tint, marginTop: 2 }}>
                              {expandedDescs.has(app.id) ? t.subsShowLess : t.subsReadMore}
                            </Text>
                          </Pressable>
                        )}
                      </>
                    ) : (
                      <Text style={[styles.appDesc, { color: colors.textSecondary }]}>{t.subsDetailsComingSoon}</Text>
                    )}
                  </View>
                </View>

                <View style={styles.stockBadgeRow}>
                  <View style={[styles.stockBadge, { backgroundColor: stockColor + "14" }]}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: stockColor }} />
                    <Text style={{ fontSize: 11, fontFamily: "Inter_600SemiBold", color: stockColor }}>{stockLabel}</Text>
                  </View>
                </View>

                <View style={[styles.appCardFooter, { borderTopColor: colors.border }]}>
                  <View>
                    <Text style={[styles.durationLabel, { color: colors.textSecondary }]}>{durationText}</Text>
                    <View style={styles.priceRow}>
                      <Text style={[styles.priceCurrency, { color: colors.tint }]}>{"\u20B9"}</Text>
                      <Text style={[styles.priceValue, { color: colors.text }]}>{priceRs.toLocaleString("en-IN")}</Text>
                      <Text style={[styles.priceSuffix, { color: colors.textSecondary }]}>{durationSuffix}</Text>
                    </View>
                  </View>
                  {isOutOfStock ? (
                    <View style={[styles.actionBtn, { backgroundColor: isDark ? "rgba(148,163,184,0.15)" : "#F1F5F9" }]}>
                      <Ionicons name="ban-outline" size={15} color="#94A3B8" />
                      <Text style={[styles.actionBtnText, { color: "#94A3B8" }]}>{t.unavailable}</Text>
                    </View>
                  ) : hasPendingOrder ? (
                    <View style={[styles.actionBtn, { backgroundColor: "#F59E0B18" }]}>
                      <Ionicons name="time-outline" size={15} color="#F59E0B" />
                      <Text style={[styles.actionBtnText, { color: "#F59E0B" }]}>{t.pending}</Text>
                    </View>
                  ) : (
                    <Pressable
                      style={({ pressed }) => [
                        styles.actionBtn,
                        {
                          backgroundColor: isRequested ? "#22C55E18" : colors.tint,
                          opacity: pressed ? 0.85 : 1,
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                      onPress={() => handleRequest(app)}
                      disabled={isRequested || !!loadingApp}
                    >
                      {isLoading ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : isRequested ? (
                        <>
                          <Ionicons name="checkmark-circle" size={15} color="#22C55E" />
                          <Text style={[styles.actionBtnText, { color: "#22C55E" }]}>{t.subsDone}</Text>
                        </>
                      ) : (
                        <>
                          <Text style={[styles.actionBtnText, { color: "#FFFFFF" }]}>{t.buyNow}</Text>
                          <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                        </>
                      )}
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  heroBanner: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 22,
    alignItems: "center",
  },
  heroIconRow: {
    marginBottom: 10,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 6,
  },
  heroSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 280,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 56,
    gap: 8,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  emptySubtext: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  appCard: {
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    overflow: "hidden",
  },
  appCardTop: {
    flexDirection: "row",
    padding: 18,
    paddingBottom: 12,
    gap: 14,
  },
  appIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  appInfo: {
    flex: 1,
    justifyContent: "center",
  },
  appName: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  appDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  stockBadgeRow: {
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  stockBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  appCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  durationLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase" as const,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  priceCurrency: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    marginRight: 1,
  },
  priceValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  priceSuffix: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginLeft: 2,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
  },
  actionBtnText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
});
