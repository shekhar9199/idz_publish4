import React, { useState, useCallback, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  SectionList,
  Pressable,
  ActivityIndicator,
  Platform,
  RefreshControl,
  Animated,
  Alert,
  PanResponder,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { useLanguage } from "@/lib/language-context";
import { Notifications as NotificationsService } from "@/lib/firestore";
import type { NotificationData } from "@/lib/firestore";

const SWIPE_THRESHOLD = -80;
const DELETE_BTN_WIDTH = 80;

function getNotifStyle(notif: NotificationData) {
  const t = (notif.title || "") + " " + (notif.message || "");
  if (/cancel/i.test(t) || /rejected/i.test(t) || /denied/i.test(t))
    return { icon: "close-circle" as const, color: "#EF4444", bg: "rgba(239,68,68,0.15)" };
  if (/verified/i.test(t))
    return { icon: "shield-checkmark" as const, color: "#22C55E", bg: "rgba(34,197,94,0.15)" };
  if (/welcome.*bonus|referral.*bonus/i.test(t))
    return { icon: "gift" as const, color: "#22C55E", bg: "rgba(34,197,94,0.15)" };
  if (/spin|unlocked|reward/i.test(t))
    return { icon: "gift" as const, color: "#F59E0B", bg: "rgba(245,158,11,0.15)" };
  if (/wallet.*approved|recharge.*approved/i.test(t))
    return { icon: "wallet" as const, color: "#22C55E", bg: "rgba(34,197,94,0.15)" };
  if (/wallet.*rejected|recharge.*rejected/i.test(t))
    return { icon: "wallet" as const, color: "#EF4444", bg: "rgba(239,68,68,0.15)" };
  if (/payout/i.test(t))
    return { icon: "cash" as const, color: "#22C55E", bg: "rgba(34,197,94,0.15)" };
  if (/order.*completed/i.test(t))
    return { icon: "checkmark-done-circle" as const, color: "#22C55E", bg: "rgba(34,197,94,0.15)" };
  if (/order/i.test(t))
    return { icon: "receipt" as const, color: "#3B82F6", bg: "rgba(59,130,246,0.15)" };
  if (/bank|pan|account.*detail|edit.*approved|edit.*denied/i.test(t))
    return { icon: "card" as const, color: "#8B5CF6", bg: "rgba(139,92,246,0.15)" };
  if (/completed|accepted|approved/i.test(t))
    return { icon: "checkmark-circle" as const, color: "#22C55E", bg: "rgba(34,197,94,0.15)" };
  if (/in progress/i.test(t))
    return { icon: "time" as const, color: "#3B82F6", bg: "rgba(59,130,246,0.15)" };
  if (/message.*support|support.*message|chat|new message/i.test(t))
    return { icon: "chatbubble-ellipses" as const, color: "#8B5CF6", bg: "rgba(139,92,246,0.15)" };
  return { icon: "notifications" as const, color: "#3B82F6", bg: "rgba(59,130,246,0.15)" };
}

function getNotifRoute(notif: NotificationData): string | null {
  const t = (notif.title || "") + " " + (notif.message || "");
  if (/bank|pan|account.*detail|edit.*approved|edit.*denied/i.test(t))
    return "/bank-details";
  if (/order/i.test(t) && notif.order_id)
    return `/order-detail?orderId=${notif.order_id}`;
  if (/welcome.*bonus|referral.*bonus/i.test(t))
    return "/wallet";
  if (/wallet|recharge/i.test(t))
    return "/wallet";
  if (/payout/i.test(t))
    return "/withdraw";
  if (/chat|message.*support|support.*message/i.test(t))
    return "/chat";
  if (/spin|reward/i.test(t))
    return "/edit-profile";
  if (/transaction/i.test(t))
    return "/transactions";
  return null;
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function getDateGroup(dateStr: string): string {
  const now = new Date();
  const d = new Date(dateStr);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const notifDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (notifDay.getTime() >= today.getTime()) return "Today";
  if (notifDay.getTime() >= yesterday.getTime()) return "Yesterday";
  return "Older";
}

function SwipeableNotifCard({
  item,
  isDark,
  colors,
  expandedId,
  onPress,
  onDelete,
  deleteLabel,
  openLabel,
}: {
  item: NotificationData;
  isDark: boolean;
  colors: any;
  expandedId: string | null;
  onPress: () => void;
  onDelete: () => void;
  deleteLabel: string;
  openLabel: string;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const rowHeight = useRef(new Animated.Value(1)).current;
  const offsetX = useRef(0);
  const isSwiped = useRef(false);

  const style = getNotifStyle(item);
  const route = getNotifRoute(item);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => {
        return Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy * 1.5);
      },
      onPanResponderGrant: () => {
        translateX.stopAnimation((val) => {
          offsetX.current = val;
        });
      },
      onPanResponderMove: (_, gesture) => {
        const newX = Math.min(0, Math.max(-DELETE_BTN_WIDTH - 20, offsetX.current + gesture.dx));
        translateX.setValue(newX);
      },
      onPanResponderRelease: (_, gesture) => {
        const finalX = offsetX.current + gesture.dx;
        if (finalX < SWIPE_THRESHOLD || gesture.vx < -0.5) {
          isSwiped.current = true;
          Animated.spring(translateX, { toValue: -DELETE_BTN_WIDTH, useNativeDriver: true, tension: 60, friction: 10 }).start();
          offsetX.current = -DELETE_BTN_WIDTH;
        } else {
          isSwiped.current = false;
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true, tension: 60, friction: 10 }).start();
          offsetX.current = 0;
        }
      },
    })
  ).current;

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Animated.parallel([
      Animated.timing(translateX, { toValue: -500, duration: 250, useNativeDriver: true }),
      Animated.timing(rowHeight, { toValue: 0, duration: 250, useNativeDriver: false }),
    ]).start(() => {
      onDelete();
    });
  };

  const handleTap = () => {
    if (isSwiped.current) {
      isSwiped.current = false;
      Animated.spring(translateX, { toValue: 0, useNativeDriver: true, tension: 60, friction: 10 }).start();
      offsetX.current = 0;
      return;
    }
    onPress();
  };

  return (
    <Animated.View style={{ opacity: rowHeight, transform: [{ scaleY: rowHeight }] }}>
      <View style={styles.swipeContainer}>
        <Pressable
          onPress={handleDelete}
          style={[styles.deleteBtn, { backgroundColor: "#EF4444" }]}
        >
          <Ionicons name="trash-outline" size={20} color="#FFF" />
          <Text style={styles.deleteBtnText}>{deleteLabel}</Text>
        </Pressable>

        <Animated.View
          style={[styles.swipeRow, { transform: [{ translateX }] }]}
          {...panResponder.panHandlers}
        >
          <Pressable
            style={[
              styles.notifCard,
              {
                backgroundColor: isDark
                  ? item.read ? "#111111" : "#0d1520"
                  : item.read ? colors.card : "#f0f4ff",
                borderColor: isDark
                  ? item.read ? "rgba(255,255,255,0.06)" : "#1a2a4a"
                  : item.read ? "rgba(0,0,0,0.06)" : "#c7d5f0",
              },
            ]}
            onPress={handleTap}
          >
            <View style={[styles.notifIconWrap, { backgroundColor: style.bg }]}>
              <Ionicons name={style.icon} size={20} color={style.color} />
            </View>
            <View style={styles.notifContent}>
              <Text style={[styles.notifTitle, { color: colors.text, fontFamily: item.read ? "Inter_500Medium" : "Inter_600SemiBold" }]} numberOfLines={expandedId === item.id ? undefined : 1}>
                {item.title}
              </Text>
              <Text style={[styles.notifMessage, { color: colors.textSecondary }]} numberOfLines={expandedId === item.id ? undefined : 2}>
                {item.message}
              </Text>
              <View style={styles.notifFooter}>
                <Text style={[styles.notifTime, { color: colors.textSecondary + "90" }]}>
                  {expandedId === item.id
                    ? `${new Date(item.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, ${new Date(item.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`
                    : timeAgo(item.created_at)
                  }
                </Text>
                {route && (
                  <View style={styles.tapHint}>
                    <Text style={[styles.tapHintText, { color: colors.tint }]}>{openLabel}</Text>
                    <Ionicons name="chevron-forward" size={12} color={colors.tint} />
                  </View>
                )}
              </View>
            </View>
            {!item.read && (
              <View style={[styles.unreadDot, { backgroundColor: colors.tint }]} />
            )}
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

export default function NotificationsScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (showSpinner: boolean) => {
    if (!user?.id) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const data = await NotificationsService.getByUser(user.id);
      setNotifications(data);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications(true);
    }, [fetchNotifications])
  );

  const handleNotifPress = useCallback(async (item: NotificationData) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!item.read) {
      setNotifications((prev) => prev.map((n) => n.id === item.id ? { ...n, read: true } : n));
      NotificationsService.markRead(item.id).catch(() => {});
    }

    const route = getNotifRoute(item);
    if (route) {
      router.push(route as any);
    } else {
      setExpandedId((prev) => prev === item.id ? null : item.id);
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    if (!user?.id) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await NotificationsService.markAllRead(user.id);
    } catch {}
  }, [user?.id, notifications]);

  const handleDeleteNotif = useCallback(async (notifId: string) => {
    const prev = notifications;
    setNotifications((p) => p.filter((n) => n.id !== notifId));
    try {
      await NotificationsService.delete(notifId);
    } catch {
      setNotifications(prev);
      Alert.alert(t.error, t.failedDeleteNotif);
    }
  }, [notifications]);

  const handleClearAll = useCallback(() => {
    if (!user?.id || notifications.length === 0) return;
    Alert.alert(
      t.clearAllNotifs,
      "",
      [
        { text: t.cancel, style: "cancel" },
        {
          text: t.clear,
          style: "destructive",
          onPress: async () => {
            const prev = notifications;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            setNotifications([]);
            try {
              await NotificationsService.deleteAllByUser(user.id);
            } catch {
              setNotifications(prev);
              Alert.alert(t.error, t.failedClearNotifs);
            }
          },
        },
      ]
    );
  }, [user?.id, notifications]);

  const handleRefresh = () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    fetchNotifications(false);
  };

  const sections = React.useMemo(() => {
    const groups: Record<string, NotificationData[]> = {};
    const order = ["Today", "Yesterday", "Older"];
    const labelMap: Record<string, string> = { Today: t.today, Yesterday: t.yesterday, Older: t.older };
    notifications.forEach((n) => {
      const group = getDateGroup(n.created_at);
      if (!groups[group]) groups[group] = [];
      groups[group].push(n);
    });
    return order
      .filter((key) => groups[key] && groups[key].length > 0)
      .map((key) => ({ title: labelMap[key] || key, data: groups[key] }));
  }, [notifications, t]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerWrap, { paddingTop: topPadding + 12 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t.notifications}</Text>
          <View style={{ flex: 1 }} />
          {unreadCount > 0 && (
            <Pressable onPress={handleMarkAllRead} hitSlop={8} style={styles.markAllWrap}>
              <Ionicons name="checkmark-done" size={14} color={colors.tint} />
              <Text style={[styles.markAllText, { color: colors.tint }]}>{t.readAll}</Text>
            </Pressable>
          )}
          {notifications.length > 0 && (
            <Pressable
              onPress={handleClearAll}
              hitSlop={8}
              style={({ pressed }) => [
                styles.clearAllBtn,
                {
                  backgroundColor: pressed
                    ? "rgba(239,68,68,0.25)"
                    : isDark ? "rgba(239,68,68,0.12)" : "rgba(239,68,68,0.08)",
                  borderColor: "rgba(239,68,68,0.25)",
                },
              ]}
            >
              <Ionicons name="trash-outline" size={13} color="#EF4444" />
            </Pressable>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      ) : notifications.length === 0 ? (
        <View style={[styles.emptyContainer, { paddingBottom: bottomPadding + 90 }]}>
          <View style={[styles.emptyIconWrap, { backgroundColor: isDark ? "rgba(59,130,246,0.12)" : "rgba(59,130,246,0.08)" }]}>
            <Ionicons name="notifications-off-outline" size={48} color={colors.textSecondary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{t.noNotifications}</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            {t.allCaughtUp}
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderSectionHeader={({ section }) => (
            <View style={[styles.sectionHeader, { backgroundColor: colors.background }]}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{section.title}</Text>
            </View>
          )}
          renderItem={({ item }) => (
            <SwipeableNotifCard
              item={item}
              isDark={isDark}
              colors={colors}
              expandedId={expandedId}
              onPress={() => handleNotifPress(item)}
              onDelete={() => handleDeleteNotif(item.id)}
              deleteLabel={t.deleteText}
              openLabel={t.openText}
            />
          )}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding + 40 }]}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={true}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={5}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.tint}
              colors={[colors.tint]}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerWrap: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  markAllWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  markAllText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  clearAllBtn: {
    alignItems: "center",
    justifyContent: "center",
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  swipeContainer: {
    position: "relative",
    marginBottom: 8,
    borderRadius: 14,
    overflow: "hidden",
  },
  deleteBtn: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: DELETE_BTN_WIDTH,
    justifyContent: "center",
    alignItems: "center",
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    gap: 2,
  },
  deleteBtnText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  swipeRow: {},
  notifCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  notifIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  notifContent: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 14,
    marginBottom: 2,
  },
  notifMessage: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  notifFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  notifTime: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  tapHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  tapHintText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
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
  },
});
