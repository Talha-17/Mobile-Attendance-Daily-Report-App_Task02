// src/screens/ProfileScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, ScrollView, StatusBar, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, shadows } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/authService';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { syncOfflineQueue, getOfflineQueueCount } from '../services/attendanceService';

export default function ProfileScreen({ navigation }) {
  const { user, profile } = useAuth();
  const { isOnline, pendingSync } = useNetworkStatus();
  const [syncing, setSyncing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          await logoutUser();
          setLoggingOut(false);
        },
      },
    ]);
  };

  const handleSync = async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'Please connect to the internet to sync your data.');
      return;
    }
    setSyncing(true);
    const result = await syncOfflineQueue();
    setSyncing(false);
    Alert.alert('Sync Complete', `${result.synced} item(s) synced.\n${result.remaining} item(s) remaining.`);
  };

  const InfoRow = ({ icon, label, value }) => (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || '—'}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bgDark} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile?.displayName || user?.email || 'U')[0].toUpperCase()}
            </Text>
          </View>
          <Text style={styles.displayName}>{profile?.displayName || 'Staff Member'}</Text>
          <View style={[styles.roleBadge]}>
            <Text style={styles.roleText}>{profile?.role?.replace('_', ' ').toUpperCase() || 'FIELD STAFF'}</Text>
          </View>
        </View>

        {/* Info */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Account Details</Text>
          <InfoRow icon="mail-outline" label="Email" value={user?.email} />
          <InfoRow icon="id-card-outline" label="User ID" value={user?.uid?.substring(0, 12) + '...'} />
          <InfoRow icon="business-outline" label="Company" value="TEYZIX CORE" />
          <InfoRow icon="calendar-outline" label="Member Since" value={
            profile?.createdAt?.toDate
              ? profile.createdAt.toDate().toLocaleDateString()
              : new Date().toLocaleDateString()
          } />
        </View>

        {/* Network Status */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Network & Sync</Text>
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: isOnline ? colors.successBg : colors.warningBg }]}>
              <Ionicons name={isOnline ? 'wifi-outline' : 'wifi-outline'} size={18} color={isOnline ? colors.success : colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Connection Status</Text>
              <Text style={[styles.infoValue, { color: isOnline ? colors.success : colors.warning }]}>
                {isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Ionicons name="cloud-upload-outline" size={18} color={colors.info} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Pending Sync</Text>
              <Text style={styles.infoValue}>{pendingSync} item(s)</Text>
            </View>
            <TouchableOpacity
              style={[styles.syncBtn, syncing && { opacity: 0.6 }]}
              onPress={handleSync}
              disabled={syncing}
            >
              {syncing
                ? <ActivityIndicator size="small" color={colors.white} />
                : <Text style={styles.syncBtnText}>Sync Now</Text>}
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={[styles.logoutBtn, loggingOut && { opacity: 0.6 }]}
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.85}
        >
          {loggingOut
            ? <ActivityIndicator color={colors.white} />
            : <>
                <Ionicons name="log-out-outline" size={20} color={colors.white} />
                <Text style={styles.logoutText}>Sign Out</Text>
              </>}
        </TouchableOpacity>

        <Text style={styles.version}>TEYZIX Attendance v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  content: { padding: spacing.lg, paddingBottom: 60 },
  avatarSection: { alignItems: 'center', marginBottom: spacing.lg },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, ...shadows.card },
  avatarText: { fontSize: 32, fontWeight: '800', color: colors.white },
  displayName: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  roleBadge: { backgroundColor: colors.infoBg, paddingHorizontal: 14, paddingVertical: 5, borderRadius: radius.full, borderWidth: 1, borderColor: colors.info + '40' },
  roleText: { fontSize: 11, fontWeight: '700', color: colors.info, letterSpacing: 1 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadows.sm },
  cardHeader: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: 'rgba(30,111,217,0.12)', alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: 11, color: colors.textMuted, marginBottom: 2 },
  infoValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '500' },
  syncBtn: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.sm },
  syncBtnText: { fontSize: 12, fontWeight: '700', color: colors.white },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.danger, borderRadius: radius.md, height: 52, marginTop: spacing.sm, ...shadows.card },
  logoutText: { fontSize: 16, fontWeight: '700', color: colors.white },
  version: { textAlign: 'center', color: colors.textMuted, fontSize: 11, marginTop: spacing.lg },
});
