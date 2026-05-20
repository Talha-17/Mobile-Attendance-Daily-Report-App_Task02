// src/services/attendanceService.js
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db, auth } from './firebase';
import * as Location from 'expo-location';

const OFFLINE_QUEUE_KEY = 'TEYZIX_OFFLINE_QUEUE';
const TODAY_CHECKIN_KEY = 'TEYZIX_TODAY_CHECKIN';

// ─── Location ────────────────────────────────────────────────

export const getCurrentLocation = async () => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission denied. Please enable location access in settings.');
  }
  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
  const [address] = await Location.reverseGeocodeAsync({
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  });
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracy: location.coords.accuracy,
    address: address
      ? `${address.street || ''}, ${address.city || ''}, ${address.region || ''}`.replace(/^,\s*/, '')
      : 'Unknown location',
    timestamp: new Date().toISOString(),
  };
};

// ─── Check-in ─────────────────────────────────────────────────

export const checkIn = async (location, isOnline = true) => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not authenticated');

  const today = getTodayString();
  const record = {
    uid,
    date: today,
    checkIn: {
      time: new Date().toISOString(),
      latitude: location.latitude,
      longitude: location.longitude,
      address: location.address,
      accuracy: location.accuracy,
    },
    checkOut: null,
    status: 'checked_in',
    createdAt: new Date().toISOString(),
    synced: isOnline,
  };

  if (isOnline) {
    try {
      const docRef = await addDoc(collection(db, 'attendance'), {
        ...record,
        createdAt: serverTimestamp(),
        checkIn: {
          ...record.checkIn,
          time: Timestamp.fromDate(new Date()),
        },
      });
      record.id = docRef.id;
      await AsyncStorage.setItem(TODAY_CHECKIN_KEY, JSON.stringify(record));
      return { success: true, data: record };
    } catch (error) {
      // Fall through to offline queue
    }
  }

  // Offline: queue it
  record.id = `offline_${Date.now()}`;
  await saveToOfflineQueue({ type: 'CHECK_IN', data: record });
  await AsyncStorage.setItem(TODAY_CHECKIN_KEY, JSON.stringify(record));
  return { success: true, data: record, offline: true };
};

// ─── Check-out ────────────────────────────────────────────────

export const checkOut = async (location, isOnline = true) => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not authenticated');

  const storedCheckin = await AsyncStorage.getItem(TODAY_CHECKIN_KEY);
  if (!storedCheckin) throw new Error('No active check-in found for today.');

  const checkin = JSON.parse(storedCheckin);
  const checkOutData = {
    time: new Date().toISOString(),
    latitude: location.latitude,
    longitude: location.longitude,
    address: location.address,
    accuracy: location.accuracy,
  };

  const duration = calculateDuration(checkin.checkIn.time, checkOutData.time);
  const updated = { ...checkin, checkOut: checkOutData, status: 'checked_out', duration };

  if (isOnline && !checkin.id?.startsWith('offline_')) {
    try {
      await updateDoc(doc(db, 'attendance', checkin.id), {
        checkOut: {
          ...checkOutData,
          time: Timestamp.fromDate(new Date()),
        },
        status: 'checked_out',
        duration,
        synced: true,
      });
      updated.synced = true;
      await AsyncStorage.setItem(TODAY_CHECKIN_KEY, JSON.stringify(updated));
      return { success: true, data: updated };
    } catch (error) {
      // Fall through to offline
    }
  }

  await saveToOfflineQueue({ type: 'CHECK_OUT', data: updated });
  await AsyncStorage.setItem(TODAY_CHECKIN_KEY, JSON.stringify(updated));
  return { success: true, data: updated, offline: true };
};

// ─── Today's Status ───────────────────────────────────────────

export const getTodayAttendance = async () => {
  const stored = await AsyncStorage.getItem(TODAY_CHECKIN_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    if (parsed.date === getTodayString()) return parsed;
  }

  const uid = auth.currentUser?.uid;
  if (!uid) return null;

  try {
    const today = getTodayString();
    const q = query(
      collection(db, 'attendance'),
      where('uid', '==', uid),
      where('date', '==', today)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const data = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
      await AsyncStorage.setItem(TODAY_CHECKIN_KEY, JSON.stringify(data));
      return data;
    }
  } catch (e) {}
  return null;
};

// ─── History ──────────────────────────────────────────────────

export const getAttendanceHistory = async (limitDays = 30) => {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];

  try {
    const q = query(
      collection(db, 'attendance'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    // Return from offline queue as fallback
    return await getLocalHistory();
  }
};

// ─── Offline Queue ─────────────────────────────────────────────

export const saveToOfflineQueue = async (item) => {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  const queue = raw ? JSON.parse(raw) : [];
  queue.push({ ...item, queuedAt: new Date().toISOString() });
  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
};

export const syncOfflineQueue = async () => {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  if (!raw) return { synced: 0 };

  const queue = JSON.parse(raw);
  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      if (item.type === 'CHECK_IN') {
        const docRef = await addDoc(collection(db, 'attendance'), {
          ...item.data,
          synced: true,
          createdAt: serverTimestamp(),
        });
        synced++;
      } else if (item.type === 'CHECK_OUT' && !item.data.id?.startsWith('offline_')) {
        await updateDoc(doc(db, 'attendance', item.data.id), {
          checkOut: item.data.checkOut,
          status: 'checked_out',
          duration: item.data.duration,
          synced: true,
        });
        synced++;
      } else if (item.type === 'REPORT') {
        await addDoc(collection(db, 'reports'), {
          ...item.data,
          synced: true,
          createdAt: serverTimestamp(),
        });
        synced++;
      }
    } catch (e) {
      remaining.push(item);
    }
  }

  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
};

export const getOfflineQueueCount = async () => {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  if (!raw) return 0;
  return JSON.parse(raw).length;
};

// ─── Helpers ──────────────────────────────────────────────────

const getTodayString = () => new Date().toISOString().split('T')[0];

const calculateDuration = (startISO, endISO) => {
  const diffMs = new Date(endISO) - new Date(startISO);
  const hours = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${hours}h ${mins}m`;
};

const getLocalHistory = async () => {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  if (!raw) return [];
  return JSON.parse(raw).filter((i) => i.type === 'CHECK_IN').map((i) => i.data);
};
