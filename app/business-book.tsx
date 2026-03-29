import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  RefreshControl,
  Platform,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Keyboard,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useAdmin } from "@/lib/admin-context";
import { useTheme } from "@/lib/useTheme";
import { Orders as OrdersService, Expenses, ExtraEarnings, Wallet, Users, Notifications as NotificationsService } from "@/lib/firestore";
import type { OrderData, ExpenseData, ExtraEarningData, WalletTransaction } from "@/lib/firestore";
import { cardShadow } from "@/lib/shadows";
import Svg, { Path, Circle, Defs, LinearGradient as SvgLinearGradient, Stop, Line as SvgLine } from "react-native-svg";

type DateFilter = "today" | "week" | "month" | "all";
type ViewTab = "overview" | "orders" | "expenses" | "earnings" | "payouts";

const EXPENSE_CATEGORIES = ["Operations", "Marketing", "Software", "Salaries", "Infrastructure", "Other"];
const EARNING_CATEGORIES = ["Freelance", "Consulting", "Offline Sales", "Partnership", "Investment", "Other"];
const SCREEN_WIDTH = Dimensions.get("window").width;

function getDateRange(filter: DateFilter): { start: Date | null; end: Date | null } {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);
  switch (filter) {
    case "today":
      return { start: todayStart, end: todayEnd };
    case "week": {
      const weekStart = new Date(todayStart);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      return { start: weekStart, end: todayEnd };
    }
    case "month": {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: monthStart, end: todayEnd };
    }
    default:
      return { start: null, end: null };
  }
}

function isInRange(dateStr: string, start: Date | null, end: Date | null): boolean {
  if (!start) return true;
  const d = new Date(dateStr);
  if (end) return d >= start && d <= end;
  return d >= start;
}

function fmt(val: number): string {
  if (val >= 100000) return "\u20B9" + (val / 100000).toFixed(1) + "L";
  if (val >= 1000) return "\u20B9" + (val / 1000).toFixed(1) + "K";
  return "\u20B9" + val.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtFull(val: number): string {
  return "\u20B9" + val.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getRevenueByDay(orders: OrderData[], days: number): { labels: string[]; values: number[] } {
  const now = new Date();
  const labels: string[] = [];
  const values: number[] = [];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayEnd = new Date(dayStart.getTime() + 86400000);
    const dayRevenue = orders
      .filter((o) => o.status === "completed")
      .filter((o) => {
        const od = new Date(o.created_at);
        return od >= dayStart && od < dayEnd;
      })
      .reduce((s, o) => s + (parseFloat(o.price) || 0), 0);
    values.push(dayRevenue);
    if (days <= 7) {
      labels.push(dayNames[d.getDay()]);
    } else {
      labels.push(d.getDate() + " " + monthNames[d.getMonth()]);
    }
  }
  return { labels, values };
}

function getRevenueByMonth(orders: OrderData[]): { labels: string[]; values: number[] } {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const completed = orders.filter((o) => o.status === "completed");
  if (completed.length === 0) return { labels: ["Now"], values: [0] };

  const dates = completed.map((o) => new Date(o.created_at));
  const minDate = new Date(Math.min(...dates.map((d) => d.getTime())));
  const now = new Date();
  const startMonth = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  const endMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const labels: string[] = [];
  const values: number[] = [];
  const current = new Date(startMonth);

  while (current <= endMonth) {
    const mStart = new Date(current);
    const mEnd = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    const monthRevenue = completed
      .filter((o) => {
        const od = new Date(o.created_at);
        return od >= mStart && od < mEnd;
      })
      .reduce((s, o) => s + (parseFloat(o.price) || 0), 0);
    labels.push(monthNames[current.getMonth()] + (current.getFullYear() !== now.getFullYear() ? " " + current.getFullYear().toString().slice(2) : ""));
    values.push(monthRevenue);
    current.setMonth(current.getMonth() + 1);
  }
  return { labels, values };
}

function AreaLineChart({ labels, values, isDark, colors }: { labels: string[]; values: number[]; isDark: boolean; colors: any }) {
  const chartWidth = SCREEN_WIDTH - 72;
  const chartHeight = 150;
  const paddingTop = 20;
  const paddingBottom = 24;
  const graphHeight = chartHeight - paddingTop - paddingBottom;
  const maxVal = Math.max(...values, 1);

  const points = values.map((val, i) => {
    const x = values.length === 1 ? chartWidth / 2 : (i / (values.length - 1)) * chartWidth;
    const y = paddingTop + graphHeight - (val / maxVal) * graphHeight;
    return { x, y };
  });

  const linePath = points.map((p, i) => (i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`)).join(" ");
  const areaPath = linePath + ` L${points[points.length - 1].x},${chartHeight - paddingBottom} L${points[0].x},${chartHeight - paddingBottom} Z`;

  const labelStep = values.length <= 7 ? 1 : Math.ceil(values.length / 6);

  return (
    <View style={{ marginTop: 8 }}>
      <Svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        <Defs>
          <SvgLinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#10B981" stopOpacity="0.3" />
            <Stop offset="1" stopColor="#10B981" stopOpacity="0.02" />
          </SvgLinearGradient>
        </Defs>
        {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
          const y = paddingTop + graphHeight * (1 - frac);
          return (
            <SvgLine key={i} x1={0} y1={y} x2={chartWidth} y2={y} stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"} strokeWidth={1} />
          );
        })}
        <Path d={areaPath} fill="url(#areaGrad)" />
        <Path d={linePath} fill="none" stroke="#10B981" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => {
          const isLast = i === points.length - 1;
          if (!isLast && values.length > 10) return null;
          return (
            <Circle key={i} cx={p.x} cy={p.y} r={isLast ? 5 : 3} fill={isLast ? "#10B981" : isDark ? "#1E40AF" : "#3B82F6"} stroke="#FFF" strokeWidth={isLast ? 2 : 1.5} />
          );
        })}
      </Svg>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4, paddingHorizontal: 2 }}>
        {labels.map((l, i) => {
          if (i % labelStep !== 0 && i !== labels.length - 1) return <View key={i} />;
          const isLast = i === labels.length - 1;
          return (
            <Text key={i} style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: isLast ? "#10B981" : colors.textSecondary }} numberOfLines={1}>{l}</Text>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2, paddingHorizontal: 2 }}>
        <Text style={{ fontSize: 9, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>{fmt(0)}</Text>
        <Text style={{ fontSize: 9, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>{fmt(maxVal)}</Text>
      </View>
    </View>
  );
}

export default function BusinessBookScreen() {
  const { colors, isDark } = useTheme();
  const { isAdmin, isAdminLoading } = useAdmin();
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 20 : insets.top;

  const [viewTab, setViewTab] = useState<ViewTab>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [expenses, setExpenses] = useState<ExpenseData[]>([]);
  const [extraEarnings, setExtraEarnings] = useState<ExtraEarningData[]>([]);
  const [walletTxns, setWalletTxns] = useState<WalletTransaction[]>([]);
  const [dateFilter, setDateFilter] = useState<DateFilter>("month");
  const [chartPeriod, setChartPeriod] = useState<"7d" | "30d" | "all">("7d");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDropdown, setFilterDropdown] = useState(false);

  const [expenseModal, setExpenseModal] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("Operations");
  const [savingExpense, setSavingExpense] = useState(false);

  const [earningModal, setEarningModal] = useState(false);
  const [earningTitle, setEarningTitle] = useState("");
  const [earningAmount, setEarningAmount] = useState("");
  const [earningCategory, setEarningCategory] = useState("Freelance");
  const [savingEarning, setSavingEarning] = useState(false);

  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [payoutSearch, setPayoutSearch] = useState("");
  const [payoutModal, setPayoutModal] = useState<{ visible: boolean; userId: string; userName: string; bankAccountName: string; bankAccountNumber: string; bankIfsc: string; bankName: string; balance: number; earningBalance: number }>({ visible: false, userId: "", userName: "", bankAccountName: "", bankAccountNumber: "", bankIfsc: "", bankName: "", balance: 0, earningBalance: 0 });
  const [payoutAmountInput, setPayoutAmountInput] = useState("");
  const [payoutNoteInput, setPayoutNoteInput] = useState("");
  const [payoutProcessing, setPayoutProcessing] = useState(false);

  const cardBg = isDark ? "#111111" : "#FFFFFF";
  const borderColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

  const fetchData = useCallback(async () => {
    setError(false);
    try {
      const results = await Promise.allSettled([
        OrdersService.getAll(),
        Expenses.getAll(),
        ExtraEarnings.getAll(),
        Wallet.getAllTransactions(),
        Users.getAll(),
      ]);
      if (results[0].status === "fulfilled") setOrders(results[0].value);
      if (results[1].status === "fulfilled") setExpenses(results[1].value);
      if (results[2].status === "fulfilled") setExtraEarnings(results[2].value);
      if (results[3].status === "fulfilled") setWalletTxns(results[3].value);
      if (results[4].status === "fulfilled") setAllUsers(results[4].value);
      const anyFailed = results.some((r) => r.status === "rejected");
      if (anyFailed && results.every((r) => r.status === "rejected")) throw new Error("All data sources failed");
    } catch (e) {
      console.error("Failed to fetch business book data:", e);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const { start: rangeStart, end: rangeEnd } = getDateRange(dateFilter);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (!isInRange(o.created_at, rangeStart, rangeEnd)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          o.id?.toLowerCase().includes(q) ||
          o.user_name?.toLowerCase().includes(q) ||
          o.service_name?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, rangeStart, rangeEnd, searchQuery]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => isInRange(e.createdAt, rangeStart, rangeEnd));
  }, [expenses, rangeStart, rangeEnd]);

  const filteredExtraEarnings = useMemo(() => {
    return extraEarnings.filter((e) => isInRange(e.createdAt, rangeStart, rangeEnd));
  }, [extraEarnings, rangeStart, rangeEnd]);

  const filteredTxns = useMemo(() => {
    return walletTxns.filter((t) => isInRange(t.createdAt, rangeStart, rangeEnd));
  }, [walletTxns, rangeStart, rangeEnd]);

  const distributionCosts = useMemo(() => {
    const sumByType = (type: string) =>
      filteredTxns.filter((t) => t.type === type).reduce((s, t) => s + (t.amountRupees || 0), 0);
    const referralBonus = sumByType("referral_bonus");
    const welcomeBonus = sumByType("welcome_bonus");
    const levelCommission = sumByType("level_commission");
    const coinRedemptions = sumByType("redemption");
    const allBonuses = referralBonus + welcomeBonus;
    const total = allBonuses + levelCommission + coinRedemptions;
    return { referralBonus, welcomeBonus, levelCommission, coinRedemptions, allBonuses, total };
  }, [filteredTxns]);

  const stats = useMemo(() => {
    const totalOrders = filteredOrders.length;
    const completedOrders = filteredOrders.filter((o) => o.status === "completed");
    const pendingOrders = filteredOrders.filter((o) => o.status === "pending" || o.status === "in_progress");
    const orderRevenue = completedOrders.reduce((s, o) => s + (parseFloat(o.price) || 0), 0);
    const extraEarningsTotal = filteredExtraEarnings.reduce((s, e) => s + (e.amount || 0), 0);
    const totalRevenue = orderRevenue + extraEarningsTotal;
    const pipelineValue = pendingOrders.reduce((s, o) => s + (parseFloat(o.price) || 0), 0);
    const totalExpenses = filteredExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const allExpenses = totalExpenses + distributionCosts.total;
    const netProfit = totalRevenue - allExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    return { totalOrders, orderRevenue, extraEarningsTotal, totalRevenue, totalExpenses, allExpenses, netProfit, pipelineValue, pipelineCount: pendingOrders.length, profitMargin, completedCount: completedOrders.length };
  }, [filteredOrders, filteredExpenses, filteredExtraEarnings, distributionCosts]);

  const categoryEarnings = useMemo(() => {
    const completed = filteredOrders.filter((o) => o.status === "completed");
    const totalRevenue = completed.reduce((s, o) => s + (parseFloat(o.price) || 0), 0);
    const metaAdsOrders = completed.filter((o) => o.service_name?.toLowerCase().includes("meta ads"));
    const premiumOrders = completed.filter((o) => o.service_name?.toLowerCase().includes("premium"));
    const metaAdsRevenue = metaAdsOrders.reduce((s, o) => s + (parseFloat(o.price) || 0), 0);
    const premiumRevenue = premiumOrders.reduce((s, o) => s + (parseFloat(o.price) || 0), 0);
    const metaAdsPercent = totalRevenue > 0 ? (metaAdsRevenue / totalRevenue) * 100 : 0;
    const premiumPercent = totalRevenue > 0 ? (premiumRevenue / totalRevenue) * 100 : 0;
    return {
      metaAds: { revenue: metaAdsRevenue, count: metaAdsOrders.length, percent: metaAdsPercent },
      premium: { revenue: premiumRevenue, count: premiumOrders.length, percent: premiumPercent },
    };
  }, [filteredOrders]);

  const chartData = useMemo(() => {
    if (chartPeriod === "all") return getRevenueByMonth(orders);
    const days = chartPeriod === "7d" ? 7 : 30;
    return getRevenueByDay(orders, days);
  }, [orders, chartPeriod]);

  const earningTypes = ["level_commission", "referral_bonus", "welcome_bonus"];
  const payoutTypes = ["admin_payout", "withdrawal"];

  const usersWithEarnings = useMemo(() => {
    const txnsByUser: Record<string, WalletTransaction[]> = {};
    for (const t of walletTxns) {
      if (!txnsByUser[t.userId]) txnsByUser[t.userId] = [];
      txnsByUser[t.userId].push(t);
    }
    return allUsers
      .map((u: any) => {
        const userTxns = txnsByUser[u.id] || [];
        const totalEarned = userTxns.filter(t => earningTypes.includes(t.type) && (t.amountRupees || 0) > 0).reduce((s, t) => s + (t.amountRupees || 0), 0);
        const totalPaidOut = userTxns.filter(t => payoutTypes.includes(t.type)).reduce((s, t) => s + Math.abs(t.amountRupees || 0), 0);
        const earningBalance = Math.max(0, totalEarned - totalPaidOut);
        return { ...u, totalEarned, totalPaidOut, earningBalance, walletBalance: u.walletBalance || 0 };
      })
      .filter((u: any) => u.totalEarned > 0)
      .sort((a: any, b: any) => b.earningBalance - a.earningBalance);
  }, [allUsers, walletTxns]);

  const filteredPayoutUsers = useMemo(() => {
    if (!payoutSearch.trim()) return usersWithEarnings;
    const q = payoutSearch.toLowerCase().trim();
    return usersWithEarnings.filter((u: any) =>
      u.name?.toLowerCase().includes(q) || u.uniqueId?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.phone?.includes(q)
    );
  }, [usersWithEarnings, payoutSearch]);

  const payoutStats = useMemo(() => {
    const totalPaidOut = walletTxns.filter(t => payoutTypes.includes(t.type)).reduce((s, t) => s + Math.abs(t.amountRupees || 0), 0);
    const totalEarningBalance = usersWithEarnings.reduce((s: number, u: any) => s + u.earningBalance, 0);
    const payoutCount = walletTxns.filter(t => t.type === "admin_payout").length;
    return { totalPaidOut, totalEarningBalance, payoutCount };
  }, [walletTxns, usersWithEarnings]);

  const recentPayouts = useMemo(() => {
    return walletTxns
      .filter(t => t.type === "admin_payout")
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      .slice(0, 20);
  }, [walletTxns]);

  async function handleAddExpense() {
    if (!expenseTitle.trim() || !expenseAmount.trim()) {
      Alert.alert("Missing Info", "Please fill in title and amount");
      return;
    }
    const amount = parseFloat(expenseAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount");
      return;
    }
    setSavingExpense(true);
    try {
      const expense = await Expenses.create({
        title: expenseTitle.trim(),
        amount,
        category: expenseCategory,
        createdAt: new Date().toISOString(),
      });
      setExpenses((prev) => [expense, ...prev]);
      setExpenseTitle("");
      setExpenseAmount("");
      setExpenseCategory("Operations");
      setExpenseModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Error", "Failed to add expense");
    } finally {
      setSavingExpense(false);
    }
  }

  async function handleAddEarning() {
    if (!earningTitle.trim() || !earningAmount.trim()) {
      Alert.alert("Missing Info", "Please fill in title and amount");
      return;
    }
    const amount = parseFloat(earningAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount");
      return;
    }
    setSavingEarning(true);
    try {
      const earning = await ExtraEarnings.create({
        title: earningTitle.trim(),
        amount,
        category: earningCategory,
        createdAt: new Date().toISOString(),
      });
      setExtraEarnings((prev) => [earning, ...prev]);
      setEarningTitle("");
      setEarningAmount("");
      setEarningCategory("Freelance");
      setEarningModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Error", "Failed to add earning");
    } finally {
      setSavingEarning(false);
    }
  }

  async function handleDeleteEarning(id: string) {
    Alert.alert("Delete Earning", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await ExtraEarnings.delete(id);
            setExtraEarnings((prev) => prev.filter((e) => e.id !== id));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch {
            Alert.alert("Error", "Failed to delete");
          }
        },
      },
    ]);
  }

  async function handleDeleteExpense(id: string) {
    Alert.alert("Delete Expense", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await Expenses.delete(id);
            setExpenses((prev) => prev.filter((e) => e.id !== id));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch {
            Alert.alert("Error", "Failed to delete");
          }
        },
      },
    ]);
  }

  function copyOrderId(id: string) {
    Clipboard.setStringAsync(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert("Copied", "Order ID copied");
  }

  const DATE_FILTERS: { key: DateFilter; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "week", label: "Week" },
    { key: "month", label: "Month" },
    { key: "all", label: "All Time" },
  ];

  if (isAdminLoading || loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={[styles.backBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }]}>
            <Ionicons name="arrow-back" size={18} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Business Book</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color="#0D9488" />
        </View>
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={[styles.backBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }]}>
            <Ionicons name="arrow-back" size={18} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Business Book</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centerWrap}>
          <Ionicons name="lock-closed-outline" size={40} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, marginTop: 12, fontFamily: "Inter_500Medium" }}>Admin access required</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={[styles.backBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }]}>
            <Ionicons name="arrow-back" size={18} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Business Book</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centerWrap}>
          <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
          <Text style={{ color: colors.textSecondary, marginTop: 12, fontFamily: "Inter_500Medium" }}>Failed to load data</Text>
          <Pressable onPress={() => { setLoading(true); fetchData(); }} style={{ marginTop: 16, backgroundColor: "#0D9488", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 }}>
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 14 }}>Retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={[styles.backBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }]}>
          <Ionicons name="arrow-back" size={18} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Business Book</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.tabRow}>
        {([
          { key: "overview" as ViewTab, label: "Overview" },
          { key: "orders" as ViewTab, label: "Orders" },
          { key: "expenses" as ViewTab, label: "Expenses" },
          { key: "earnings" as ViewTab, label: "Earnings" },
          { key: "payouts" as ViewTab, label: "Payouts" },
        ]).map((t) => (
          <Pressable
            key={t.key}
            style={[styles.tabBtn, { backgroundColor: viewTab === t.key ? "#0D9488" : isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setViewTab(t.key); }}
          >
            <Text style={[styles.tabBtnText, { color: viewTab === t.key ? "#FFF" : colors.textSecondary }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0D9488" />}
      >
        {viewTab === "overview" && (
          <>
            <Pressable
              style={[styles.dropdownBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              onPress={() => setFilterDropdown(true)}
            >
              <Ionicons name="calendar-outline" size={15} color="#0D9488" />
              <Text style={[styles.dropdownBtnText, { color: colors.text }]}>{DATE_FILTERS.find((f) => f.key === dateFilter)?.label}</Text>
              <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
            </Pressable>

            <LinearGradient
              colors={isDark ? ["#0F2027", "#203A43"] : ["#0D9488", "#065F46"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View style={styles.heroTop}>
                <View>
                  <Text style={styles.heroLabel}>Net Profit</Text>
                  <Text style={[styles.heroAmount, { color: stats.netProfit >= 0 ? "#FFF" : "#FCA5A5" }]}>{fmtFull(stats.netProfit)}</Text>
                </View>
                <View style={[styles.marginBadge, { backgroundColor: stats.profitMargin >= 0 ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)" }]}>
                  <Ionicons name={stats.profitMargin >= 0 ? "trending-up" : "trending-down"} size={14} color="#FFF" />
                  <Text style={styles.marginText}>{stats.profitMargin.toFixed(1)}%</Text>
                </View>
              </View>
              <View style={styles.heroStatsRow}>
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatValue}>{fmtFull(stats.totalRevenue)}</Text>
                  <Text style={styles.heroStatLabel}>Revenue</Text>
                </View>
                <View style={[styles.heroStatSep, { backgroundColor: "rgba(255,255,255,0.15)" }]} />
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatValue}>{fmtFull(stats.allExpenses)}</Text>
                  <Text style={styles.heroStatLabel}>Expenses</Text>
                </View>
                <View style={[styles.heroStatSep, { backgroundColor: "rgba(255,255,255,0.15)" }]} />
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatValue}>{stats.totalOrders}</Text>
                  <Text style={styles.heroStatLabel}>Orders</Text>
                </View>
              </View>
            </LinearGradient>

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
              <View style={styles.cardHeader}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>Earning Graph</Text>
                <View style={styles.chartToggle}>
                  {(["7d", "30d", "all"] as const).map((p) => (
                    <Pressable
                      key={p}
                      style={[styles.chartToggleBtn, { backgroundColor: chartPeriod === p ? "#0D9488" : isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
                      onPress={() => setChartPeriod(p)}
                    >
                      <Text style={[styles.chartToggleText, { color: chartPeriod === p ? "#FFF" : colors.textSecondary }]}>{p === "7d" ? "7D" : p === "30d" ? "30D" : "All"}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <AreaLineChart labels={chartData.labels} values={chartData.values} isDark={isDark} colors={colors} />
            </View>

            <View style={styles.quickStatsRow}>
              <View style={[styles.quickCard, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
                <View style={[styles.quickIcon, { backgroundColor: "#10B98115" }]}>
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                </View>
                <Text style={[styles.quickValue, { color: colors.text }]}>{stats.completedCount}</Text>
                <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>Completed</Text>
              </View>
              <View style={[styles.quickCard, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
                <View style={[styles.quickIcon, { backgroundColor: "#F59E0B15" }]}>
                  <Ionicons name="hourglass" size={18} color="#F59E0B" />
                </View>
                <Text style={[styles.quickValue, { color: colors.text }]}>{stats.pipelineCount}</Text>
                <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>Pipeline</Text>
              </View>
              <View style={[styles.quickCard, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
                <View style={[styles.quickIcon, { backgroundColor: "#3B82F615" }]}>
                  <Ionicons name="cash" size={18} color="#3B82F6" />
                </View>
                <Text style={[styles.quickValue, { color: colors.text }]}>{fmt(stats.pipelineValue)}</Text>
                <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>In Pipeline</Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Category Earnings</Text>
              <View style={[styles.divider, { backgroundColor: borderColor }]} />
              <View style={{ flexDirection: "row", gap: 10 }}>
                {[
                  { label: "Meta Ads", icon: "megaphone-outline" as const, color: "#8B5CF6", bg: "#8B5CF615", data: categoryEarnings.metaAds },
                  { label: "Premium/OTT", icon: "diamond-outline" as const, color: "#F97316", bg: "#F9731615", data: categoryEarnings.premium },
                ].map((cat) => (
                  <View key={cat.label} style={{ flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)", backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.015)" }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: cat.bg, justifyContent: "center", alignItems: "center" }}>
                        <Ionicons name={cat.icon} size={16} color={cat.color} />
                      </View>
                      <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.textSecondary }} numberOfLines={1}>{cat.label}</Text>
                    </View>
                    <Text style={{ fontSize: 18, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 2 }}>{fmt(cat.data.revenue)}</Text>
                    <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: colors.textSecondary, marginBottom: 8 }}>{cat.data.count} order{cat.data.count !== 1 ? "s" : ""}</Text>
                    <View style={{ height: 6, borderRadius: 3, backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)", overflow: "hidden" }}>
                      <View style={{ height: 6, borderRadius: 3, backgroundColor: cat.color, width: `${Math.max(cat.data.percent, cat.data.revenue > 0 ? 3 : 0)}%` }} />
                    </View>
                    <Text style={{ fontSize: 10, fontFamily: "Inter_600SemiBold", color: cat.color, marginTop: 4, textAlign: "right" }}>{cat.data.percent.toFixed(1)}%</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Breakdown</Text>
              <View style={[styles.divider, { backgroundColor: borderColor }]} />
              {[
                { label: "Order Revenue", value: fmtFull(stats.orderRevenue), color: "#10B981", icon: "arrow-up-circle" as const },
                ...(stats.extraEarningsTotal > 0 ? [{ label: "Extra Earnings", value: fmtFull(stats.extraEarningsTotal), color: "#10B981", icon: "cash-outline" as const }] : []),
                { label: "Total Revenue", value: fmtFull(stats.totalRevenue), color: "#10B981", icon: "trending-up" as const },
                { label: "Manual Expenses", value: `- ${fmtFull(stats.totalExpenses)}`, color: "#EF4444", icon: "arrow-down-circle" as const },
                { label: "Distribution Costs", value: `- ${fmtFull(distributionCosts.total)}`, color: "#EF4444", icon: "people" as const },
                { label: "Net Profit", value: fmtFull(stats.netProfit), color: stats.netProfit >= 0 ? "#10B981" : "#EF4444", icon: "analytics" as const },
              ].map((item, i, arr) => (
                <View key={i} style={[styles.breakdownRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor }]}>
                  <View style={[styles.breakdownIcon, { backgroundColor: item.color + "12" }]}>
                    <Ionicons name={item.icon} size={16} color={item.color} />
                  </View>
                  <Text style={[styles.breakdownLabel, { color: colors.text }]}>{item.label}</Text>
                  <Text style={[styles.breakdownValue, { color: item.color }]}>{item.value}</Text>
                </View>
              ))}
            </View>

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Distribution Costs</Text>
              <View style={[styles.divider, { backgroundColor: borderColor }]} />
              {[
                { label: "Referral Bonus", value: distributionCosts.referralBonus, icon: "people-outline" as const },
                { label: "Welcome Bonus", value: distributionCosts.welcomeBonus, icon: "star-outline" as const },
                { label: "Level Income", value: distributionCosts.levelCommission, icon: "trending-up-outline" as const },
                { label: "Coin Redemptions", value: distributionCosts.coinRedemptions, icon: "wallet-outline" as const },
              ].map((item, i, arr) => (
                <View key={i} style={[styles.distRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor }]}>
                  <Ionicons name={item.icon} size={14} color={colors.textSecondary} style={{ marginRight: 10 }} />
                  <Text style={[styles.distLabel, { color: colors.textSecondary }]}>{item.label}</Text>
                  <Text style={[styles.distValue, { color: item.value > 0 ? "#EF4444" : colors.textSecondary }]}>
                    {item.value > 0 ? `- ${fmtFull(item.value)}` : fmtFull(0)}
                  </Text>
                </View>
              ))}
              <View style={[styles.distTotalRow, { borderTopColor: borderColor }]}>
                <Text style={[styles.distTotalLabel, { color: colors.text }]}>Total</Text>
                <Text style={[styles.distTotalValue, { color: "#EF4444" }]}>- {fmtFull(distributionCosts.total)}</Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Recent Orders</Text>
              <View style={[styles.divider, { backgroundColor: borderColor }]} />
              {filteredOrders.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No orders yet</Text>
              ) : (
                filteredOrders.slice(0, 5).map((o, i) => {
                  const statusColor = o.status === "completed" ? "#10B981" : o.status === "pending" ? "#F59E0B" : o.status === "cancelled" ? "#EF4444" : "#3B82F6";
                  return (
                    <View key={o.id} style={[styles.recentRow, i < Math.min(filteredOrders.length, 5) - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor }]}>
                      <View style={[styles.recentDot, { backgroundColor: statusColor }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.recentName, { color: colors.text }]} numberOfLines={1}>{o.service_name}</Text>
                        <Text style={[styles.recentSub, { color: colors.textSecondary }]}>{o.user_name}</Text>
                      </View>
                      <Text style={[styles.recentPrice, { color: "#0D9488" }]}>{"\u20B9"}{o.price}</Text>
                    </View>
                  );
                })
              )}
            </View>
          </>
        )}

        {viewTab === "orders" && (
          <>
            <View style={[styles.searchWrap, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}>
              <Ionicons name="search-outline" size={16} color={colors.textSecondary} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search orders..."
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>

            <Pressable
              style={[styles.dropdownBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              onPress={() => setFilterDropdown(true)}
            >
              <Ionicons name="calendar-outline" size={15} color="#0D9488" />
              <Text style={[styles.dropdownBtnText, { color: colors.text }]}>{DATE_FILTERS.find((f) => f.key === dateFilter)?.label}</Text>
              <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
            </Pressable>

            <Text style={[styles.resultCount, { color: colors.textSecondary }]}>{filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""}</Text>

            {filteredOrders.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="receipt-outline" size={36} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No orders found</Text>
              </View>
            ) : (
              filteredOrders.map((o) => {
                const statusColor = o.status === "completed" ? "#10B981" : o.status === "pending" ? "#F59E0B" : o.status === "cancelled" ? "#EF4444" : "#3B82F6";
                const date = new Date(o.created_at);
                const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
                return (
                  <Pressable key={o.id} onLongPress={() => copyOrderId(o.id)} style={[styles.orderCard, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
                    <View style={styles.orderTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.orderService, { color: colors.text }]} numberOfLines={1}>{o.service_name}</Text>
                        <Text style={[styles.orderMeta, { color: colors.textSecondary }]}>{o.user_name} · {o.plan}</Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={styles.orderPrice}>{"\u20B9"}{o.price}</Text>
                        <Text style={[styles.orderDate, { color: colors.textSecondary }]}>{dateStr}</Text>
                      </View>
                    </View>
                    <View style={styles.orderBottom}>
                      <View style={[styles.statusPill, { backgroundColor: statusColor + "15" }]}>
                        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                        <Text style={[styles.statusText, { color: statusColor }]}>{o.status}</Text>
                      </View>
                      <Text style={[styles.orderId, { color: colors.textSecondary }]}>#{o.id?.slice(-6)}</Text>
                    </View>
                  </Pressable>
                );
              })
            )}
          </>
        )}

        {viewTab === "expenses" && (
          <>
            <Pressable
              style={{ borderRadius: 16, overflow: "hidden", marginBottom: 14 }}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setExpenseModal(true); }}
            >
              <LinearGradient colors={["#0D9488", "#065F46"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addBtn}>
                <Ionicons name="add-circle-outline" size={16} color="#FFF" />
                <Text style={styles.addBtnText}>Add Expense</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              style={[styles.dropdownBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              onPress={() => setFilterDropdown(true)}
            >
              <Ionicons name="calendar-outline" size={15} color="#0D9488" />
              <Text style={[styles.dropdownBtnText, { color: colors.text }]}>{DATE_FILTERS.find((f) => f.key === dateFilter)?.label}</Text>
              <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
            </Pressable>

            <Text style={[styles.resultCount, { color: colors.textSecondary }]}>
              {filteredExpenses.length} expense{filteredExpenses.length !== 1 ? "s" : ""} · Total: {fmtFull(stats.totalExpenses)}
            </Text>

            {filteredExpenses.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="wallet-outline" size={36} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No expenses recorded</Text>
              </View>
            ) : (
              filteredExpenses.map((e) => {
                const date = new Date(e.createdAt);
                const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
                const catColor = e.category === "Marketing" ? "#8B5CF6" : e.category === "Salaries" ? "#3B82F6" : e.category === "Software" ? "#F59E0B" : e.category === "Infrastructure" ? "#EC4899" : "#0D9488";
                return (
                  <View key={e.id} style={[styles.expenseCard, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
                    <View style={[styles.expenseDot, { backgroundColor: catColor }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.expenseTitle, { color: colors.text }]}>{e.title}</Text>
                      <Text style={[styles.expenseMeta, { color: colors.textSecondary }]}>{e.category} · {dateStr}</Text>
                    </View>
                    <Text style={styles.expenseAmt}>- {"\u20B9"}{e.amount.toLocaleString("en-IN")}</Text>
                    <Pressable onPress={() => handleDeleteExpense(e.id)} hitSlop={8} style={{ padding: 6 }}>
                      <Ionicons name="trash-outline" size={14} color="#EF4444" />
                    </Pressable>
                  </View>
                );
              })
            )}
          </>
        )}

        {viewTab === "earnings" && (
          <>
            <Pressable
              style={{ borderRadius: 16, overflow: "hidden", marginBottom: 14 }}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setEarningModal(true); }}
            >
              <LinearGradient colors={["#0D9488", "#065F46"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addBtn}>
                <Ionicons name="add-circle-outline" size={16} color="#FFF" />
                <Text style={styles.addBtnText}>Add Extra Earning</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              style={[styles.dropdownBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              onPress={() => setFilterDropdown(true)}
            >
              <Ionicons name="calendar-outline" size={15} color="#0D9488" />
              <Text style={[styles.dropdownBtnText, { color: colors.text }]}>{DATE_FILTERS.find((f) => f.key === dateFilter)?.label}</Text>
              <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
            </Pressable>

            <Text style={[styles.resultCount, { color: colors.textSecondary }]}>
              {filteredExtraEarnings.length} earning{filteredExtraEarnings.length !== 1 ? "s" : ""} · Total: {fmtFull(stats.extraEarningsTotal)}
            </Text>

            {filteredExtraEarnings.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="cash-outline" size={36} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No extra earnings recorded</Text>
                <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>Track income from freelance, consulting, offline sales, etc.</Text>
              </View>
            ) : (
              filteredExtraEarnings.map((e) => {
                const date = new Date(e.createdAt);
                const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
                const catColor = e.category === "Consulting" ? "#8B5CF6" : e.category === "Offline Sales" ? "#3B82F6" : e.category === "Partnership" ? "#F59E0B" : e.category === "Investment" ? "#EC4899" : e.category === "Freelance" ? "#10B981" : "#0D9488";
                return (
                  <View key={e.id} style={[styles.expenseCard, { backgroundColor: cardBg, borderColor }, cardShadow(colors.cardShadow)]}>
                    <View style={[styles.expenseDot, { backgroundColor: catColor }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.expenseTitle, { color: colors.text }]}>{e.title}</Text>
                      <Text style={[styles.expenseMeta, { color: colors.textSecondary }]}>{e.category} · {dateStr}</Text>
                    </View>
                    <Text style={[styles.earningAmt]}>+ {"\u20B9"}{e.amount.toLocaleString("en-IN")}</Text>
                    <Pressable onPress={() => handleDeleteEarning(e.id)} hitSlop={8} style={{ padding: 6 }}>
                      <Ionicons name="trash-outline" size={14} color="#EF4444" />
                    </Pressable>
                  </View>
                );
              })
            )}
          </>
        )}

        {viewTab === "payouts" && (
          <>
            <LinearGradient colors={["#0D9488", "#065F46"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 20, marginBottom: 14 }}>
              <Text style={{ fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.7)" }}>Total Paid Out</Text>
              <Text style={{ fontSize: 28, fontFamily: "Inter_700Bold", color: "#FFF", marginTop: 4 }}>{fmt(payoutStats.totalPaidOut)}</Text>
              <View style={{ flexDirection: "row", marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.15)" }}>
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ fontSize: 14, fontFamily: "Inter_700Bold", color: "#FFF" }}>{payoutStats.payoutCount}</Text>
                  <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginTop: 2 }}>Payouts Sent</Text>
                </View>
                <View style={{ width: 1, backgroundColor: "rgba(255,255,255,0.15)" }} />
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ fontSize: 14, fontFamily: "Inter_700Bold", color: "#FFF" }}>{fmt(payoutStats.totalEarningBalance)}</Text>
                  <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginTop: 2 }}>Pending Balance</Text>
                </View>
              </View>
            </LinearGradient>

            <View style={[styles.searchWrap, { borderColor, backgroundColor: cardBg }]}>
              <Ionicons name="search" size={16} color={colors.textSecondary} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search user by name, ID, email..."
                placeholderTextColor={colors.textSecondary}
                value={payoutSearch}
                onChangeText={setPayoutSearch}
              />
              {payoutSearch.length > 0 && (
                <Pressable onPress={() => setPayoutSearch("")} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>

            <Text style={[styles.resultCount, { color: colors.textSecondary }]}>
              {filteredPayoutUsers.length} user{filteredPayoutUsers.length !== 1 ? "s" : ""} with earnings
            </Text>

            {filteredPayoutUsers.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="wallet-outline" size={36} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No users with earnings found</Text>
              </View>
            ) : (
              filteredPayoutUsers.map((u: any) => {
                const canPayout = u.bankVerified && u.panVerified && u.bankAccountName && u.earningBalance > 0;
                return (
                  <View key={u.id} style={[styles.expenseCard, { backgroundColor: cardBg, borderColor, flexDirection: "column", alignItems: "stretch", gap: 8 }, cardShadow(colors.cardShadow)]}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: isDark ? "rgba(13,148,136,0.2)" : "rgba(13,148,136,0.1)", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name="person" size={18} color="#0D9488" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.text }}>{u.name}</Text>
                        <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>{u.uniqueId || "—"} · {u.phone || u.email}</Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={{ fontSize: 14, fontFamily: "Inter_700Bold", color: "#0D9488" }}>{"\u20B9"}{u.earningBalance.toLocaleString("en-IN")}</Text>
                        <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>Available</Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: "row", gap: 12 }}>
                      <View style={{ flex: 1, backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)", borderRadius: 8, padding: 8 }}>
                        <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>Total Earned</Text>
                        <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#10B981" }}>{"\u20B9"}{u.totalEarned.toLocaleString("en-IN")}</Text>
                      </View>
                      <View style={{ flex: 1, backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)", borderRadius: 8, padding: 8 }}>
                        <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>Paid Out</Text>
                        <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: u.totalPaidOut > 0 ? "#EF4444" : colors.textSecondary }}>{u.totalPaidOut > 0 ? "-" : ""}{"\u20B9"}{u.totalPaidOut.toLocaleString("en-IN")}</Text>
                      </View>
                      <View style={{ flex: 1, backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)", borderRadius: 8, padding: 8 }}>
                        <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>Wallet</Text>
                        <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.text }}>{"\u20B9"}{u.walletBalance.toLocaleString("en-IN")}</Text>
                      </View>
                    </View>

                    <View style={{ gap: 4 }}>
                      {u.bankVerified && u.bankAccountName ? (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                          <Text numberOfLines={1} style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textSecondary, flex: 1 }}>{u.bankAccountName} · {u.bankName} ****{(u.bankAccountNumber || "").slice(-4)}</Text>
                        </View>
                      ) : u.bankAccountName ? (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Ionicons name="time-outline" size={14} color="#F59E0B" />
                          <Text numberOfLines={1} style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: "#F59E0B", flex: 1 }}>Bank pending · {u.bankAccountName}</Text>
                        </View>
                      ) : (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Ionicons name="alert-circle-outline" size={14} color="#F59E0B" />
                          <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: "#F59E0B" }}>Bank not added</Text>
                        </View>
                      )}
                      {u.bankAccountName && !u.panVerified && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Ionicons name="card-outline" size={14} color="#F59E0B" />
                          <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: "#F59E0B" }}>PAN {u.panNumber ? "pending verification" : "not added"}</Text>
                        </View>
                      )}
                      {u.panVerified && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                          <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>PAN verified</Text>
                        </View>
                      )}
                    </View>

                    {canPayout && (
                      <Pressable
                        onPress={() => {
                          setPayoutModal({
                            visible: true,
                            userId: u.id,
                            userName: u.name,
                            bankAccountName: u.bankAccountName || "",
                            bankAccountNumber: u.bankAccountNumber || "",
                            bankIfsc: u.bankIfsc || "",
                            bankName: u.bankName || "",
                            balance: u.walletBalance,
                            earningBalance: u.earningBalance,
                          });
                          setPayoutAmountInput("");
                          setPayoutNoteInput("");
                        }}
                        style={({ pressed }) => ({
                          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
                          paddingVertical: 10, borderRadius: 10,
                          backgroundColor: pressed ? "#0D9488" : isDark ? "rgba(13,148,136,0.15)" : "rgba(13,148,136,0.08)",
                        })}
                      >
                        <Ionicons name="send-outline" size={14} color="#0D9488" />
                        <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#0D9488" }}>Send Payout</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })
            )}

            {recentPayouts.length > 0 && (
              <View style={[styles.card, { backgroundColor: cardBg, borderColor, marginTop: 10 }]}>
                <View style={styles.cardHeader}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Recent Payouts</Text>
                  <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                </View>
                <View style={[styles.divider, { backgroundColor: borderColor }]} />
                {recentPayouts.map((p, i) => {
                  const user = allUsers.find((u: any) => u.id === p.userId);
                  const date = new Date(p.createdAt);
                  const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
                  return (
                    <View key={p.id || i} style={[styles.recentRow, i < recentPayouts.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: borderColor }]}>
                      <View style={[styles.recentDot, { backgroundColor: "#0D9488" }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.recentName, { color: colors.text }]}>{user?.name || "Unknown"}</Text>
                        <Text style={[styles.recentSub, { color: colors.textSecondary }]}>{dateStr} · {p.description?.replace("Admin payout - ", "") || ""}</Text>
                      </View>
                      <Text style={{ fontSize: 14, fontFamily: "Inter_700Bold", color: "#EF4444" }}>-{"\u20B9"}{Math.abs(p.amountRupees).toLocaleString("en-IN")}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={filterDropdown} transparent animationType="fade" onRequestClose={() => setFilterDropdown(false)}>
        <Pressable style={[styles.modalOverlay, { justifyContent: "center", alignItems: "center" }]} onPress={() => setFilterDropdown(false)}>
          <View style={[styles.dropdownModal, { backgroundColor: isDark ? "#111111" : "#FFFFFF" }]}>
            <Text style={[styles.dropdownModalTitle, { color: colors.text }]}>Select Period</Text>
            {DATE_FILTERS.map((f) => (
              <Pressable
                key={f.key}
                style={[styles.dropdownOption, dateFilter === f.key && { backgroundColor: "#0D948815" }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setDateFilter(f.key);
                  setFilterDropdown(false);
                }}
              >
                <Ionicons
                  name={dateFilter === f.key ? "checkmark-circle" : "ellipse-outline"}
                  size={20}
                  color={dateFilter === f.key ? "#0D9488" : colors.textSecondary}
                />
                <Text style={[styles.dropdownOptionText, { color: dateFilter === f.key ? "#0D9488" : colors.text }]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      <Modal visible={expenseModal} transparent animationType="slide" onRequestClose={() => setExpenseModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? "#111111" : "#FFFFFF" }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Expense</Text>
              <Pressable onPress={() => setExpenseModal(false)} hitSlop={12}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Title</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              value={expenseTitle}
              onChangeText={setExpenseTitle}
              placeholder="e.g. Facebook Ads"
              placeholderTextColor={colors.textSecondary}
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Amount</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              value={expenseAmount}
              onChangeText={setExpenseAmount}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Category</Text>
            <View style={styles.catGrid}>
              {EXPENSE_CATEGORIES.map((c) => (
                <Pressable
                  key={c}
                  style={[styles.catChip, { backgroundColor: expenseCategory === c ? "#0D9488" : isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
                  onPress={() => setExpenseCategory(c)}
                >
                  <Text style={[styles.catChipText, { color: expenseCategory === c ? "#FFF" : colors.textSecondary }]}>{c}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={handleAddExpense} disabled={savingExpense} style={{ borderRadius: 16, overflow: "hidden", marginTop: 16 }}>
              <LinearGradient colors={["#0D9488", "#065F46"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveBtn}>
                {savingExpense ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.saveBtnText}>Save Expense</Text>}
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={earningModal} transparent animationType="slide" onRequestClose={() => setEarningModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? "#111111" : "#FFFFFF" }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Extra Earning</Text>
              <Pressable onPress={() => setEarningModal(false)} hitSlop={12}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Title</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              value={earningTitle}
              onChangeText={setEarningTitle}
              placeholder="e.g. Logo Design for Client"
              placeholderTextColor={colors.textSecondary}
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Amount</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              value={earningAmount}
              onChangeText={setEarningAmount}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Category</Text>
            <View style={styles.catGrid}>
              {EARNING_CATEGORIES.map((c) => (
                <Pressable
                  key={c}
                  style={[styles.catChip, { backgroundColor: earningCategory === c ? "#0D9488" : isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
                  onPress={() => setEarningCategory(c)}
                >
                  <Text style={[styles.catChipText, { color: earningCategory === c ? "#FFF" : colors.textSecondary }]}>{c}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={handleAddEarning} disabled={savingEarning} style={{ borderRadius: 16, overflow: "hidden", marginTop: 16 }}>
              <LinearGradient colors={["#0D9488", "#065F46"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveBtn}>
                {savingEarning ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.saveBtnText}>Save Earning</Text>}
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={payoutModal.visible} transparent animationType="fade" onRequestClose={() => { Keyboard.dismiss(); setPayoutModal(p => ({ ...p, visible: false })); }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={[styles.modalOverlay, { justifyContent: "center", alignItems: "center" }]} onPress={() => { Keyboard.dismiss(); setPayoutModal(p => ({ ...p, visible: false })); }}>
          <Pressable style={[styles.modalContent, { backgroundColor: isDark ? "#111111" : "#FFFFFF", borderRadius: 24, marginHorizontal: 24, paddingBottom: 24 }]} onPress={() => Keyboard.dismiss()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Send Payout</Text>
              <Pressable onPress={() => { Keyboard.dismiss(); setPayoutModal(p => ({ ...p, visible: false })); }} hitSlop={12}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 8 }}>
              {payoutModal.userName}
            </Text>
            <View style={{ backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)", borderRadius: 10, padding: 10, gap: 5, marginBottom: 12 }}>
              <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.text }}>Bank Details</Text>
              <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>{payoutModal.bankAccountName} · {payoutModal.bankName}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textSecondary, flex: 1 }}>A/C: {payoutModal.bankAccountNumber}</Text>
                <Pressable
                  onPress={() => { Clipboard.setStringAsync(payoutModal.bankAccountNumber); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); Alert.alert("Copied", "Account number copied."); }}
                  hitSlop={8}
                  style={{ padding: 4 }}
                >
                  <Ionicons name="copy-outline" size={14} color="#0D9488" />
                </Pressable>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textSecondary, flex: 1 }}>IFSC: {payoutModal.bankIfsc}</Text>
                <Pressable
                  onPress={() => { Clipboard.setStringAsync(payoutModal.bankIfsc); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); Alert.alert("Copied", "IFSC code copied."); }}
                  hitSlop={8}
                  style={{ padding: 4 }}
                >
                  <Ionicons name="copy-outline" size={14} color="#0D9488" />
                </Pressable>
              </View>
              <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: "#0D9488", marginTop: 2 }}>
                Earning Balance: {"\u20B9"}{payoutModal.earningBalance.toLocaleString("en-IN")}
              </Text>
              <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: colors.textSecondary }}>
                Wallet: {"\u20B9"}{payoutModal.balance.toLocaleString("en-IN")}
              </Text>
            </View>

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Amount ({"\u20B9"}) *</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              placeholder="e.g. 500"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              value={payoutAmountInput}
              onChangeText={(t) => setPayoutAmountInput(t.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1"))}
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Note (optional)</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderColor }]}
              placeholder="e.g. Monthly payout"
              placeholderTextColor={colors.textSecondary}
              value={payoutNoteInput}
              onChangeText={setPayoutNoteInput}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
            />

            <Pressable
              onPress={async () => {
                const payoutAmount = parseFloat(payoutAmountInput) || 0;
                if (payoutAmount <= 0) { Alert.alert("Invalid", "Please enter a valid amount."); return; }
                if (payoutAmount > payoutModal.earningBalance) { Alert.alert("Insufficient Earning Balance", `${payoutModal.userName}'s available earning balance is \u20B9${payoutModal.earningBalance.toLocaleString("en-IN")}.`); return; }
                if (payoutAmount > payoutModal.balance) { Alert.alert("Insufficient Wallet Balance", `${payoutModal.userName}'s wallet balance is \u20B9${payoutModal.balance.toLocaleString("en-IN")}.`); return; }
                Alert.alert("Confirm Payout", `Send \u20B9${payoutAmount.toLocaleString("en-IN")} payout to ${payoutModal.userName}?\n\nThis will deduct from their wallet. Transfer the amount to their bank account manually.`, [
                  { text: "Cancel", style: "cancel" },
                  { text: "Confirm", onPress: async () => {
                    setPayoutProcessing(true);
                    try {
                      const [freshProfile, freshTxns] = await Promise.all([
                        Users.getById(payoutModal.userId),
                        Wallet.getTransactions(payoutModal.userId),
                      ]);
                      const currentBalance = freshProfile?.walletBalance ?? 0;
                      if (!freshProfile?.bankVerified || !freshProfile?.panVerified || !freshProfile?.bankAccountName) {
                        Alert.alert("Verification Lost", "This user's bank or PAN verification is no longer valid. Payout cannot proceed.");
                        setPayoutProcessing(false);
                        return;
                      }
                      const freshTotalEarned = freshTxns.filter((tx: any) => earningTypes.includes(tx.type) && (tx.amountRupees || 0) > 0).reduce((s: number, tx: any) => s + (tx.amountRupees || 0), 0);
                      const freshTotalPaid = freshTxns.filter((tx: any) => payoutTypes.includes(tx.type)).reduce((s: number, tx: any) => s + Math.abs(tx.amountRupees || 0), 0);
                      const freshEarningBal = Math.max(0, freshTotalEarned - freshTotalPaid);
                      if (payoutAmount > freshEarningBal) {
                        Alert.alert("Insufficient Earning Balance", `Current earning balance is \u20B9${freshEarningBal.toLocaleString("en-IN")}.`);
                        setPayoutProcessing(false);
                        return;
                      }
                      if (payoutAmount > currentBalance) {
                        Alert.alert("Insufficient Wallet Balance", `Current wallet balance is \u20B9${currentBalance.toLocaleString("en-IN")}.`);
                        setPayoutProcessing(false);
                        return;
                      }
                      await Wallet.addRupees(payoutModal.userId, -payoutAmount);
                      await Wallet.addTransaction({
                        userId: payoutModal.userId,
                        type: "admin_payout",
                        coins: 0,
                        amountRupees: -payoutAmount,
                        description: `Admin payout - \u20B9${payoutAmount}${payoutNoteInput ? ` (${payoutNoteInput})` : ""} to ${freshProfile.bankName || payoutModal.bankName} ****${(freshProfile.bankAccountNumber || payoutModal.bankAccountNumber).slice(-4)}`,
                        createdAt: new Date().toISOString(),
                      });
                      await NotificationsService.create({ user_id: payoutModal.userId, title: "Payout Sent", message: `A payout of \u20B9${payoutAmount.toLocaleString("en-IN")} has been sent to your bank account.`, type: "wallet", order_id: "" });
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      Alert.alert("Payout Sent", `\u20B9${payoutAmount.toLocaleString("en-IN")} deducted from ${payoutModal.userName}'s wallet.`);
                      setPayoutModal(p => ({ ...p, visible: false }));
                      fetchData();
                    } catch {
                      Alert.alert("Error", "Failed to process payout.");
                    }
                    setPayoutProcessing(false);
                  }},
                ]);
              }}
              disabled={payoutProcessing}
              style={{ borderRadius: 16, overflow: "hidden", marginTop: 16 }}
            >
              <LinearGradient colors={["#0D9488", "#065F46"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.saveBtn, { opacity: payoutProcessing ? 0.6 : 1 }]}>
                {payoutProcessing ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.saveBtnText}>Send Payout</Text>}
              </LinearGradient>
            </Pressable>
          </Pressable>
        </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  centerWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  tabRow: { flexDirection: "row", paddingHorizontal: 12, gap: 6, marginBottom: 12 },
  tabBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 14 },
  tabBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 20 },
  dropdownBtn: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginBottom: 14 },
  dropdownBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  dropdownModal: { borderRadius: 20, padding: 20, marginHorizontal: 32, width: 260, alignSelf: "center" },
  dropdownModalTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 12 },
  dropdownOption: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 12 },
  dropdownOptionText: { fontSize: 14, fontFamily: "Inter_500Medium" },

  heroCard: { borderRadius: 20, padding: 20, marginBottom: 14 },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  heroLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.7)" },
  heroAmount: { fontSize: 28, fontFamily: "Inter_700Bold", marginTop: 4 },
  marginBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  marginText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#FFF" },
  heroStatsRow: { flexDirection: "row", marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.15)" },
  heroStat: { flex: 1, alignItems: "center" },
  heroStatValue: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#FFF" },
  heroStatLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginTop: 2 },
  heroStatSep: { width: 1, marginHorizontal: 4 },

  card: { borderRadius: 18, padding: 18, borderWidth: 1, marginBottom: 14 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  chartToggle: { flexDirection: "row", gap: 4 },
  chartToggleBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  chartToggleText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  divider: { height: 1, marginVertical: 12 },

  quickStatsRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  quickCard: { flex: 1, borderRadius: 16, padding: 14, borderWidth: 1, alignItems: "center", gap: 6 },
  quickIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  quickValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
  quickLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },

  breakdownRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  breakdownIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  breakdownLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  breakdownValue: { fontSize: 14, fontFamily: "Inter_700Bold" },

  distRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  distLabel: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium" },
  distValue: { fontSize: 13, fontFamily: "Inter_700Bold" },
  distTotalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 12, marginTop: 4, borderTopWidth: 1 },
  distTotalLabel: { fontSize: 13, fontFamily: "Inter_700Bold" },
  distTotalValue: { fontSize: 14, fontFamily: "Inter_700Bold" },

  recentRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 10 },
  recentDot: { width: 8, height: 8, borderRadius: 4 },
  recentName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  recentSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  recentPrice: { fontSize: 14, fontFamily: "Inter_700Bold" },

  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10 },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", padding: 0 },
  resultCount: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 10 },

  orderCard: { borderRadius: 16, padding: 14, borderWidth: 1, marginBottom: 10 },
  orderTop: { flexDirection: "row", alignItems: "flex-start" },
  orderService: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  orderMeta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 3 },
  orderPrice: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#0D9488" },
  orderDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 3 },
  orderBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" as const },
  orderId: { fontSize: 11, fontFamily: "Inter_500Medium" },

  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14 },
  addBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#FFF" },

  expenseCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, padding: 14, borderWidth: 1, marginBottom: 10, gap: 12 },
  expenseDot: { width: 8, height: 8, borderRadius: 4 },
  expenseTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  expenseMeta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 3 },
  expenseAmt: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#EF4444" },
  earningAmt: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#10B981" },
  emptySubtext: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" as const, marginTop: 4, paddingHorizontal: 32 },

  emptyWrap: { alignItems: "center", paddingVertical: 40, gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium", textAlign: "center" },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  inputLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 6, marginTop: 12 },
  modalInput: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_500Medium" },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  catChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  saveBtn: { paddingVertical: 14, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#FFF" },
});
