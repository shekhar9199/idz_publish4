import React, { useState, useCallback, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Pressable,
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { useLanguage } from "@/lib/language-context";
import { Orders as OrdersService } from "@/lib/firestore";
import { cardShadow } from "@/lib/shadows";

interface Order {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  service_name: string;
  plan: string;
  price: string;
  status: string;
  details: string;
  created_at: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  pending: { label: "Pending", color: "#F59E0B", bg: "rgba(245,158,11,0.15)", icon: "time-outline" },
  in_progress: { label: "In Progress", color: "#3B82F6", bg: "rgba(59,130,246,0.15)", icon: "sync-outline" },
  accepted: { label: "Accepted", color: "#3B82F6", bg: "rgba(59,130,246,0.15)", icon: "checkmark-done-outline" },
  completed: { label: "Completed", color: "#10B981", bg: "rgba(16,185,129,0.15)", icon: "checkmark-circle-outline" },
  cancelled: { label: "Cancelled", color: "#EF4444", bg: "rgba(239,68,68,0.15)", icon: "close-circle-outline" },
  rejected: { label: "Rejected", color: "#EF4444", bg: "rgba(239,68,68,0.15)", icon: "close-circle-outline" },
};

const OrderCard = React.memo(function OrderCard({ order, colors, isDark }: { order: Order; colors: any; isDark: boolean }) {
  const statusInfo = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const { t } = useLanguage();
  const STATUS_LABELS: Record<string, string> = {
    pending: t.pending,
    in_progress: t.inProgress,
    accepted: t.accepted,
    completed: t.completed,
    cancelled: t.cancelled,
    rejected: t.rejected,
  };
  const statusLabel = STATUS_LABELS[order.status] || t.pending;
  const isPremium = order.service_name === "Premium Subscription";
  const iconColor = isPremium ? "#8B5CF6" : "#0D9488";
  const iconBg = isPremium
    ? (isDark ? "rgba(139,92,246,0.15)" : "rgba(139,92,246,0.1)")
    : (isDark ? "rgba(13,148,136,0.15)" : "rgba(13,148,136,0.1)");
  const date = new Date(order.created_at);
  const formattedDate = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const formattedTime = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

  return (
    <View style={[styles.card, { backgroundColor: isDark ? "#111B2E" : "#FFFFFF", borderWidth: 1, borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }, !isDark && cardShadow(colors.cardShadow)]}>
      <View style={styles.cardHeader}>
        <View style={styles.serviceInfo}>
          <View style={[styles.serviceIcon, { backgroundColor: iconBg }]}>
            {isPremium ? (
              <MaterialCommunityIcons name="diamond-stone" size={22} color={iconColor} />
            ) : (
              <MaterialCommunityIcons name="bullhorn-outline" size={22} color={iconColor} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.serviceName, { color: colors.text, fontSize: isPremium ? 15 : 14 }]} numberOfLines={isPremium ? 1 : 2} adjustsFontSizeToFit={isPremium} minimumFontScale={0.8}>
              {order.service_name}
            </Text>
            <Text style={[styles.planText, { color: colors.textSecondary }]} numberOfLines={1}>
              {order.plan}
            </Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
          <Ionicons name={statusInfo.icon as any} size={12} color={statusInfo.color} />
          <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusLabel}</Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }]} />

      <View style={styles.cardDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="pricetag-outline" size={14} color={colors.textSecondary} />
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{t.price}</Text>
          <Text style={[styles.detailValue, { color: "#0D9488" }]}>Rs. {order.price}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="receipt-outline" size={14} color={colors.textSecondary} />
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{t.orderId}</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>#{order.id}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{t.date}</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>{formattedDate}, {formattedTime}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: isDark ? "rgba(13,148,136,0.12)" : "rgba(13,148,136,0.08)", flex: 1 }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push({ pathname: "/order-detail", params: { orderId: order.id } });
          }}
        >
          <Ionicons name="document-text-outline" size={16} color="#0D9488" />
          <Text style={[styles.actionBtnText, { color: "#0D9488" }]}>{t.viewDetails}</Text>
        </Pressable>
        <View style={{ width: 10 }} />
        <Pressable
          style={[styles.actionBtn, { backgroundColor: isDark ? "rgba(59,130,246,0.12)" : "rgba(59,130,246,0.08)", flex: 1 }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push({ pathname: "/chat", params: { orderChat: "true", orderId: order.id.toString(), orderService: order.service_name, orderPlan: order.plan } });
          }}
        >
          <Ionicons name="chatbubble-outline" size={16} color="#3B82F6" />
          <Text style={[styles.actionBtnText, { color: "#3B82F6" }]}>{t.getYourOrder}</Text>
        </Pressable>
      </View>
    </View>
  );
});

export default function OrdersScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const hasCachedData = useRef(false);
  const lastUserId = useRef<string | null>(null);

  const STATUS_FILTERS = [
    { key: "all", label: t.all },
    { key: "pending", label: t.pending },
    { key: "in_progress", label: t.inProgress },
    { key: "accepted", label: t.accepted },
    { key: "completed", label: t.completed },
    { key: "cancelled", label: t.cancelled },
    { key: "rejected", label: t.rejected },
  ];

  const filteredOrders = React.useMemo(() => statusFilter === "all" ? orders : orders.filter((o) => o.status === statusFilter), [orders, statusFilter]);

  const fetchOrders = useCallback(async (showSpinner: boolean) => {
    if (!user?.id) {
      setOrders([]);
      setLoading(false);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const data = await OrdersService.getByUser(user.id);
      setOrders(data);
      hasCachedData.current = true;
      lastUserId.current = user.id;
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      const userChanged = lastUserId.current !== user?.id;
      if (hasCachedData.current && !userChanged) {
        fetchOrders(false);
      } else {
        fetchOrders(true);
      }
    }, [fetchOrders, user?.id])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    fetchOrders(false);
  };

  const renderItem = useCallback(({ item }: { item: Order }) => (
    <OrderCard order={item} colors={colors} isDark={isDark} />
  ), [colors, isDark]);

  const keyExtractor = useCallback((item: Order) => item.id, []);

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.emptyContainer, { paddingTop: topPadding + 40, paddingBottom: bottomPadding + 90 }]}>
          <View style={[styles.emptyIconWrap, { backgroundColor: isDark ? "rgba(13,148,136,0.12)" : "rgba(13,148,136,0.08)" }]}>
            <Ionicons name="lock-closed-outline" size={48} color="#0D9488" />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Login Required</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Please login to view your orders
          </Text>
          <Pressable
            style={styles.emptyBtn}
            onPress={() => router.push("/auth")}
          >
            <LinearGradient
              colors={["#0D9488", "#065F46"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emptyBtnGradient}
            >
              <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Login</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t.myOrders}</Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{t.trackServices}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.key;
          const filterColor = f.key === "all" ? "#0D9488" : (STATUS_CONFIG[f.key]?.color || "#0D9488");
          return (
            <Pressable
              key={f.key}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setStatusFilter(f.key);
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active
                    ? filterColor
                    : isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
                },
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color: active ? "#FFFFFF" : colors.textSecondary,
                  },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading && !hasCachedData.current ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      ) : orders.length === 0 && !loading ? (
        <View style={[styles.emptyContainer, { paddingBottom: insets.bottom + 160 }]}>
          <View style={[styles.emptyIconWrap, { backgroundColor: isDark ? "rgba(13,148,136,0.12)" : "rgba(13,148,136,0.08)" }]}>
            <Ionicons name="bag-outline" size={48} color="#0D9488" />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Orders Yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Your service orders will appear here once you book a service
          </Text>
          <Pressable
            style={styles.emptyBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push("/(tabs)/services");
            }}
          >
            <LinearGradient
              colors={["#0D9488", "#065F46"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emptyBtnGradient}
            >
              <Ionicons name="compass-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Explore Services</Text>
            </LinearGradient>
          </Pressable>
        </View>
      ) : filteredOrders.length === 0 && !loading ? (
        <View style={[styles.emptyContainer, { paddingBottom: insets.bottom + 160 }]}>
          <View style={[styles.emptyIconWrap, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}>
            <Ionicons name="filter-outline" size={48} color={colors.textSecondary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Matching Orders</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            No orders found with the selected filter
          </Text>
          <Pressable
            style={styles.emptyBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setStatusFilter("all");
            }}
          >
            <LinearGradient
              colors={["#0D9488", "#065F46"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emptyBtnGradient}
            >
              <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Show All Orders</Text>
            </LinearGradient>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding + 100 }]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={Platform.OS !== "web"}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#0D9488"
              colors={["#0D9488"]}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    height: 34,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
  },
  filterChipText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 18,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  card: {
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 16,
    paddingBottom: 12,
  },
  serviceInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  serviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  serviceName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  planText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
  },
  cardDetails: {
    padding: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  detailValue: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  cardActions: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyIconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyBtn: {
    borderRadius: 12,
    overflow: "hidden",
  },
  emptyBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 14,
    gap: 8,
  },
  emptyBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
  },
});
