// src/screens/HistoryScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, RefreshControl, StatusBar, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, shadows } from '../utils/theme';
import { getAttendanceHistory } from '../services/attendanceService';
import { getReports } from '../services/reportService';

export default function HistoryScreen({ navigation }) {
  const [tab, setTab] = useState('attendance'); // 'attendance' | 'reports'
  const [attendance, setAttendance] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setLoading(true);
    const [att, rep] = await Promise.all([getAttendanceHistory(), getReports()]);
    setAttendance(att);
    setReports(rep);
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const fmtTime = (iso) => iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
  const fmtDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const AttendanceCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={[styles.statusDot, { backgroundColor: item.status === 'checked_out' ? colors.success : colors.warning }]} />
        <View>
          <Text style={styles.cardDate}>{fmtDate(item.checkIn?.time || item.createdAt)}</Text>
          <Text style={styles.cardSub}>
            {fmtTime(item.checkIn?.time)} → {fmtTime(item.checkOut?.time)}
          </Text>
          {item.checkIn?.address ? (
            <Text style={styles.cardAddress} numberOfLines={1}>{item.checkIn.address}</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.cardRight}>
        {item.duration ? (
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>{item.duration}</Text>
          </View>
        ) : null}
        {!item.synced && (
          <Ionicons name="cloud-offline-outline" size={14} color={colors.warning} style={{ marginTop: 4 }} />
        )}
      </View>
    </View>
  );

  const ReportCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={[styles.statusDot, { backgroundColor: colors.primary }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.cardDate}>{fmtDate(item.submittedAt || item.date)}</Text>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.cardSub} numberOfLines={2}>{item.description}</Text>
          {item.photoUrls?.length > 0 && (
            <View style={styles.photoBadge}>
              <Ionicons name="image-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.photoCount}>{item.photoUrls.length} photo{item.photoUrls.length > 1 ? 's' : ''}</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.cardRight}>
        {!item.synced && (
          <Ionicons name="cloud-offline-outline" size={14} color={colors.warning} />
        )}
      </View>
    </View>
  );

  const data = tab === 'attendance' ? attendance : reports;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bgDark} />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>History</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'attendance' && styles.tabActive]}
          onPress={() => setTab('attendance')}
        >
          <Ionicons name="calendar-outline" size={16} color={tab === 'attendance' ? colors.primary : colors.textSecondary} />
          <Text style={[styles.tabText, tab === 'attendance' && styles.tabTextActive]}>Attendance</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'reports' && styles.tabActive]}
          onPress={() => setTab('reports')}
        >
          <Ionicons name="document-text-outline" size={16} color={tab === 'reports' ? colors.primary : colors.textSecondary} />
          <Text style={[styles.tabText, tab === 'reports' && styles.tabTextActive]}>Reports</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : data.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="file-tray-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No {tab} records yet</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id || Math.random().toString()}
          renderItem={({ item }) => tab === 'attendance' ? <AttendanceCard item={item} /> : <ReportCard item={item} />}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  tabs: { flexDirection: 'row', marginHorizontal: spacing.lg, backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 4, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.sm },
  tabActive: { backgroundColor: colors.bgCardLight },
  tabText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { fontSize: 15, color: colors.textMuted },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border, ...shadows.sm },
  cardLeft: { flexDirection: 'row', gap: spacing.sm, flex: 1 },
  cardRight: { alignItems: 'flex-end', justifyContent: 'center' },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  cardDate: { fontSize: 12, color: colors.textSecondary, marginBottom: 2 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  cardSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  cardAddress: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  durationBadge: { backgroundColor: colors.successBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  durationText: { fontSize: 12, fontWeight: '600', color: colors.success },
  photoBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  photoCount: { fontSize: 11, color: colors.textSecondary },
});
