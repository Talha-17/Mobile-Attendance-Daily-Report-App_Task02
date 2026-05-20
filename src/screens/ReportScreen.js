// src/screens/ReportScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Image, Alert, ActivityIndicator, StatusBar, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors, spacing, radius, shadows } from '../utils/theme';
import { submitReport, hasSubmittedTodayReport } from '../services/reportService';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { getCurrentLocation } from '../services/attendanceService';

export default function ReportScreen({ navigation }) {
  const { isOnline } = useNetworkStatus();
  const [loading, setLoading] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    tasksCompleted: '',
    challenges: '',
    planForTomorrow: '',
  });

  useEffect(() => {
    hasSubmittedTodayReport().then(setAlreadySubmitted);
  }, []);

  const pickImage = async () => {
    if (photos.length >= 4) {
      Alert.alert('Limit Reached', 'You can attach up to 4 photos per report.');
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow photo library access in settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets.length > 0) {
      setPhotos([...photos, result.assets[0].uri]);
    }
  };

  const takePhoto = async () => {
    if (photos.length >= 4) {
      Alert.alert('Limit Reached', 'You can attach up to 4 photos per report.');
      return;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow camera access in settings.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled && result.assets.length > 0) {
      setPhotos([...photos, result.assets[0].uri]);
    }
  };

  const removePhoto = (idx) => setPhotos(photos.filter((_, i) => i !== idx));

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.description.trim() || !form.tasksCompleted.trim()) {
      Alert.alert('Missing Fields', 'Please fill in Title, Description, and Tasks Completed.');
      return;
    }
    setLoading(true);
    try {
      let location = null;
      try { location = await getCurrentLocation(); } catch (_) {}
      const result = await submitReport(form, photos, isOnline);
      if (result.success) {
        setAlreadySubmitted(true);
        Alert.alert(
          'Report Submitted ✓',
          result.offline
            ? 'Saved offline. Will sync when you are back online.'
            : 'Your daily report has been submitted successfully.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (e) {
      Alert.alert('Submission Failed', e.message);
    }
    setLoading(false);
  };

  if (alreadySubmitted) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={colors.bgDark} />
        <View style={styles.doneWrap}>
          <Ionicons name="checkmark-done-circle" size={80} color={colors.success} />
          <Text style={styles.doneTitle}>Report Submitted</Text>
          <Text style={styles.doneSub}>You have already submitted today's daily report.</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const Field = ({ label, field, multiline = false, placeholder = '', lines = 1 }) => (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, multiline && { height: lines * 22 + 24, textAlignVertical: 'top' }]}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        value={form[field]}
        onChangeText={(v) => setForm({ ...form, [field]: v })}
        multiline={multiline}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bgDark} />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backIcon}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Daily Report</Text>
        <View style={[styles.netBadge, { backgroundColor: isOnline ? colors.successBg : colors.warningBg }]}>
          <View style={[styles.netDot, { backgroundColor: isOnline ? colors.success : colors.warning }]} />
          <Text style={[styles.netText, { color: isOnline ? colors.success : colors.warning }]}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.dateText}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </Text>

        <Field label="Report Title *" field="title" placeholder="e.g. Field visit - Karachi South" />
        <Field label="Work Description *" field="description" placeholder="Describe what you worked on today..." multiline lines={4} />
        <Field label="Tasks Completed *" field="tasksCompleted" placeholder="List the tasks you completed..." multiline lines={3} />
        <Field label="Challenges Faced" field="challenges" placeholder="Any issues or blockers encountered..." multiline lines={2} />
        <Field label="Plan for Tomorrow" field="planForTomorrow" placeholder="What will you work on tomorrow..." multiline lines={2} />

        {/* Photos */}
        <Text style={styles.fieldLabel}>Attach Photos (max 4)</Text>
        <View style={styles.photoRow}>
          {photos.map((uri, idx) => (
            <View key={idx} style={styles.photoThumb}>
              <Image source={{ uri }} style={styles.photoImg} />
              <TouchableOpacity style={styles.photoRemove} onPress={() => removePhoto(idx)}>
                <Ionicons name="close-circle" size={20} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
          {photos.length < 4 && (
            <View style={styles.photoAddRow}>
              <TouchableOpacity style={styles.photoAddBtn} onPress={takePhoto}>
                <Ionicons name="camera-outline" size={22} color={colors.primary} />
                <Text style={styles.photoAddText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.photoAddBtn} onPress={pickImage}>
                <Ionicons name="image-outline" size={22} color={colors.info} />
                <Text style={styles.photoAddText}>Gallery</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.disabledBtn]}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name="send-outline" size={20} color={colors.white} />
              <Text style={styles.submitText}>Submit Report</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md, gap: spacing.sm },
  backIcon: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  netBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full },
  netDot: { width: 7, height: 7, borderRadius: 4 },
  netText: { fontSize: 11, fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 60 },
  dateText: { fontSize: 13, color: colors.textSecondary, marginBottom: spacing.lg },
  fieldGroup: { marginBottom: spacing.md },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 },
  fieldInput: { backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: 12, color: colors.textPrimary, fontSize: 15, height: 50 },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  photoThumb: { position: 'relative' },
  photoImg: { width: 80, height: 80, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  photoRemove: { position: 'absolute', top: -8, right: -8 },
  photoAddRow: { flexDirection: 'row', gap: spacing.sm },
  photoAddBtn: { width: 80, height: 80, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.bgCard },
  photoAddText: { fontSize: 11, color: colors.textSecondary },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.primary, borderRadius: radius.md, height: 52, marginTop: spacing.sm, ...shadows.card },
  disabledBtn: { opacity: 0.6 },
  submitText: { fontSize: 16, fontWeight: '700', color: colors.white },
  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  doneTitle: { fontSize: 24, fontWeight: '800', color: colors.success, marginTop: spacing.lg },
  doneSub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm, lineHeight: 22 },
  backBtn: { marginTop: spacing.xl, backgroundColor: colors.primary, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.md },
  backBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
