// src/screens/HomeScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, shadows } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import {
  getCurrentLocation,
  checkIn,
  checkOut,
  getTodayAttendance,
} from '../services/attendanceService';

export default function HomeScreen({ navigation }) {
  const { profile } = useAuth();
  const { isOnline, pendingSync } = useNetworkStatus();
  const [todayRecord, setTodayRecord] = useState(null);
  const [loadingAction, setLoadingAction] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadTodayRecord = async () => {
    const record = await getTodayAttendance();
    setTodayRecord(record);
  };

  useFocusEffect(
    useCallback(() => {
      loadTodayRecord();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTodayRecord();
    setRefreshing(false);
  };

  const handleCheckIn = async () => {
    setLoadingAction(true);
    try {
      const location = await getCurrentLocation();
      const result = await checkIn(location, isOnline);
      if (result.success) {
        setTodayRecord(result.data);
        Alert.alert(
          'Checked In ✓',
          `Location: ${location.address}\n${result.offline ? '(Saved offline, will sync when connected)' : ''}`,
          [{ text: 'OK' }]
        );
      }
    } catch (e) {
      Alert.alert('Check-in Failed', e.message);
    }
    setLoadingAction(false);
  };

  const handleCheckOut = async () => {
    Alert.alert('Check Out', 'Are you sure you want to check out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Check Out',
        style: 'destructive',
        onPress: async () => {
          setLoadingAction(true);
          try {
            const location = await getCurrentLocation();
            const result = await checkOut(location, isOnline);
            if (result.success) {
              setTodayRecord(result.data);
              Alert.alert(
                'Checked Out ✓',
                `Duration: ${result.data.duration}\n${result.offline ? '(Saved offline)' : ''}`,
                [{ text: 'OK' }]
              );
            }
          } catch (e) {
            Alert.alert('Check-out Failed', e.message);
          }
          setLoadingAction(false);
        },
      },
    ]);
  };

  const getStatus = () => {
    if (!todayRecord) return { label: 'Not Checked In', color: colors.textMuted, icon: 'radio-button-off' };
    if (todayRecord.status === 'checked_in') return { label: 'Checked In', color: colors.success, icon: 'checkmark-circle' };
    if (todayRecord.status === 'checked_out') return { label: 'Checked Out', color: colors.info, icon: 'time' };
    return { label: 'Unknown', color: colors.textMuted, icon: 'help-circle' };
  };

  const status = getStatus();
  const greeting = () => {
    const h = currentTime.getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const fmt = (isoStr) => {
    if (!isoStr) return '--:--';
    return new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bgDark} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting()},</Text>
          <Text style={styles.name}>{profile?.displayName || 'Staff Member'}</Text>
        </View>
        <View style={styles.netBadge}>
          <View style={[styles.netDot, { backgroundColor: isOnline ? colors.online : colors.offline }]} />
          <Text style={styles.netText}>{isOnline ? 'Online' : 'Offline'}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Clock Card */}
        <View style={styles.clockCard}>
          <Text style={styles.clockTime}>
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </Text>
          <Text style={styles.clockDate}>
            {currentTime.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          <View style={[styles.statusChip, { backgroundColor: `${status.color}20` }]}>
            <Ionicons name={status.icon} size={14} color={status.color} />
            <Text style={[styles.statusChipText, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        {/* Today Summary */}
        {todayRecord && (
          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <Ionicons name="enter-outline" size={20} color={colors.success} />
              <Text style={styles.summaryLabel}>Check In</Text>
              <Text style={styles.summaryValue}>{fmt(todayRecord.checkIn?.time)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Ionicons name="exit-outline" size={20} color={colors.info} />
              <Text style={styles.summaryLabel}>Check Out</Text>
              <Text style={styles.summaryValue}>{fmt(todayRecord.checkOut?.time)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Ionicons name="time-outline" size={20} color={colors.warning} />
              <Text style={styles.summaryLabel}>Duration</Text>
              <Text style={styles.summaryValue}>{todayRecord.duration || '--'}</Text>
            </View>
          </View>
        )}

        {/* Check In / Check Out Button */}
        {!todayRecord || todayRecord.status === 'checked_in' ? (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              todayRecord?.status === 'checked_in' ? styles.checkOutBtn : styles.checkInBtn,
              loadingAction && styles.disabledBtn,
            ]}
            onPress={todayRecord?.status === 'checked_in' ? handleCheckOut : handleCheckIn}
            disabled={loadingAction}
            activeOpacity={0.85}
          >
            {loadingAction ? (
              <ActivityIndicator color={colors.white} size="large" />
            ) : (
              <>
                <Ionicons
                  name={todayRecord?.status === 'checked_in' ? 'exit-outline' : 'location-outline'}
                  size={32}
                  color={colors.white}
                />
                <Text style={styles.actionBtnText}>
                  {todayRecord?.status === 'checked_in' ? 'Check Out' : 'Check In'}
                </Text>
                <Text style={styles.actionBtnSub}>
                  {loadingAction ? 'Getting location...' : 'Tap to record location'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.doneCard}>
            <Ionicons name="checkmark-done-circle" size={40} color={colors.success} />
            <Text style={styles.doneTitle}>Day Complete</Text>
            <Text style={styles.doneSub}>You've checked in and out for today.</Text>
          </View>
        )}

        {/* Location Detail */}
        {todayRecord?.checkIn?.address && (
          <View style={styles.locCard}>
            <Ionicons name="location" size={16} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.locLabel}>Check-in Location</Text>
              <Text style={styles.locText}>{todayRecord.checkIn.address}</Text>
            </View>
          </View>
        )}

        {/* Offline pending */}
        {pendingSync > 0 && (
          <View style={styles.syncBanner}>
            <Ionicons name="cloud-upload-outline" size={16} color={colors.warning} />
            <Text style={styles.syncText}>{pendingSync} item(s) pending sync</Text>
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('Report')}>
            <Ionicons name="document-text-outline" size={24} color={colors.primary} />
            <Text style={styles.quickLabel}>Daily Report</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('History')}>
            <Ionicons name="calendar-outline" size={24} color={colors.info} />
            <Text style={styles.quickLabel}>History</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('Profile')}>
            <Ionicons name="person-outline" size={24} color={colors.warning} />
            <Text style={styles.quickLabel}>Profile</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl + 8,
    paddingBottom: spacing.md,
  },
  greeting: { fontSize: 13, color: colors.textSecondary },
  name: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  netBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bgCard, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  netDot: { width: 8, height: 8, borderRadius: 4 },
  netText: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  clockCard: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  clockTime: { fontSize: 42, fontWeight: '800', color: colors.textPrimary, letterSpacing: 2 },
  clockDate: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.md },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.full },
  statusChipText: { fontSize: 13, fontWeight: '600' },
  summaryRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  summaryCard: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.border },
  summaryLabel: { fontSize: 11, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryValue: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  actionBtn: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  checkInBtn: { backgroundColor: colors.primary },
  checkOutBtn: { backgroundColor: colors.danger },
  disabledBtn: { opacity: 0.6 },
  actionBtnText: { fontSize: 24, fontWeight: '800', color: colors.white },
  actionBtnSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  doneCard: { backgroundColor: colors.successBg, borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', gap: 8, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.success + '40' },
  doneTitle: { fontSize: 20, fontWeight: '700', color: colors.success },
  doneSub: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  locCard: { flexDirection: 'row', backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  locLabel: { fontSize: 11, color: colors.textSecondary, marginBottom: 2 },
  locText: { fontSize: 13, color: colors.textPrimary },
  syncBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.warningBg, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.warning + '40' },
  syncText: { fontSize: 13, color: colors.warning, fontWeight: '500' },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quickCard: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border },
  quickLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
});
