// src/services/reportService.js
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { db, storage, auth } from './firebase';
import { saveToOfflineQueue } from './attendanceService';

const LOCAL_REPORTS_KEY = 'TEYZIX_LOCAL_REPORTS';

// ─── Upload photo to Firebase Storage ────────────────────────

const uploadPhoto = async (localUri, uid) => {
  const fileName = `reports/${uid}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
  const storageRef = ref(storage, fileName);

  const response = await fetch(localUri);
  const blob = await response.blob();
  await uploadBytes(storageRef, blob);

  return await getDownloadURL(storageRef);
};

// ─── Save photos locally for offline ─────────────────────────

const savePhotoLocally = async (uri) => {
  const fileName = `${FileSystem.documentDirectory}report_${Date.now()}.jpg`;
  await FileSystem.copyAsync({ from: uri, to: fileName });
  return fileName;
};

// ─── Submit Report ────────────────────────────────────────────

export const submitReport = async (reportData, photoUris = [], isOnline = true) => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not authenticated');

  const today = new Date().toISOString().split('T')[0];

  let photoUrls = [];

  if (isOnline && photoUris.length > 0) {
    try {
      photoUrls = await Promise.all(photoUris.map((uri) => uploadPhoto(uri, uid)));
    } catch (e) {
      // Save locally if upload fails
      photoUrls = await Promise.all(photoUris.map(savePhotoLocally));
    }
  } else if (photoUris.length > 0) {
    photoUrls = await Promise.all(photoUris.map(savePhotoLocally));
  }

  const report = {
    uid,
    date: today,
    title: reportData.title,
    description: reportData.description,
    tasksCompleted: reportData.tasksCompleted,
    challenges: reportData.challenges || '',
    planForTomorrow: reportData.planForTomorrow || '',
    photoUrls,
    location: reportData.location || null,
    submittedAt: new Date().toISOString(),
    synced: isOnline,
  };

  if (isOnline) {
    try {
      const docRef = await addDoc(collection(db, 'reports'), {
        ...report,
        createdAt: serverTimestamp(),
      });
      report.id = docRef.id;
      await saveReportLocally(report);
      return { success: true, data: report };
    } catch (e) {
      // Fall through to offline
    }
  }

  report.id = `offline_${Date.now()}`;
  await saveToOfflineQueue({ type: 'REPORT', data: report });
  await saveReportLocally(report);
  return { success: true, data: report, offline: true };
};

// ─── Get Reports ──────────────────────────────────────────────

export const getReports = async () => {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];

  try {
    const q = query(
      collection(db, 'reports'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const reports = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    // Cache locally
    await AsyncStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(reports));
    return reports;
  } catch (e) {
    return getLocalReports();
  }
};

// ─── Local Storage Helpers ────────────────────────────────────

const saveReportLocally = async (report) => {
  const raw = await AsyncStorage.getItem(LOCAL_REPORTS_KEY);
  const reports = raw ? JSON.parse(raw) : [];
  const existing = reports.findIndex((r) => r.id === report.id);
  if (existing >= 0) {
    reports[existing] = report;
  } else {
    reports.unshift(report);
  }
  await AsyncStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(reports));
};

const getLocalReports = async () => {
  const raw = await AsyncStorage.getItem(LOCAL_REPORTS_KEY);
  return raw ? JSON.parse(raw) : [];
};

export const hasSubmittedTodayReport = async () => {
  const today = new Date().toISOString().split('T')[0];
  const reports = await getLocalReports();
  return reports.some((r) => r.date === today);
};
