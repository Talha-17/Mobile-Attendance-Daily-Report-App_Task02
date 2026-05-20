// src/hooks/useNetworkStatus.js
import { useState, useEffect } from 'react';
import * as Network from 'expo-network';
import { syncOfflineQueue, getOfflineQueueCount } from '../services/attendanceService';

export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState(0);

  useEffect(() => {
    let interval;

    const checkNetwork = async () => {
      const state = await Network.getNetworkStateAsync();
      const online = state.isConnected && state.isInternetReachable;
      setIsOnline(online);

      if (online) {
        // Try to sync pending items
        const count = await getOfflineQueueCount();
        if (count > 0) {
          const result = await syncOfflineQueue();
          const remaining = await getOfflineQueueCount();
          setPendingSync(remaining);
        } else {
          setPendingSync(0);
        }
      } else {
        const count = await getOfflineQueueCount();
        setPendingSync(count);
      }
    };

    checkNetwork();
    interval = setInterval(checkNetwork, 15000); // Check every 15s
    return () => clearInterval(interval);
  }, []);

  return { isOnline, pendingSync };
};
