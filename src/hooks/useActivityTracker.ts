import { useCallback, useEffect, useRef } from 'react';
import { useUserRegistry } from './useUserRegistry';

export type ActivityType = 
  | 'screen_view'
  | 'search'
  | 'classify'
  | 'map_open'
  | 'map_filter'
  | 'navigate_start'
  | 'point_detail_view'
  | 'quiz_start'
  | 'quiz_complete'
  | 'useful_feedback'
  | 'pwa_install'
  | 'session_start';

export interface ActivityEvent {
  id: string;
  userId: string;
  type: ActivityType;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

const ACTIVITY_STORAGE_KEY = 'ecouncp_activities';
const FLUSH_INTERVAL = 30000; // 30 seconds
const MAX_BATCH_SIZE = 50;

export function useActivityTracker() {
  const { getUserId: getUserIdFromRegistry, isRegistered } = useUserRegistry();
  const queueRef = useRef<ActivityEvent[]>([]);
  const flushTimeoutRef = useRef<number | null>(null);

  // Load pending queue from storage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('ecouncp_activity_queue');
      if (stored) {
        queueRef.current = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Error loading activity queue:', e);
    }
  }, []);

  // Persist queue to localStorage
  const persistQueue = useCallback(() => {
    try {
      localStorage.setItem('ecouncp_activity_queue', JSON.stringify(queueRef.current));
    } catch (e) {
      console.warn('Error persisting activity queue:', e);
    }
  }, []);

  // Flush queue to main storage
  const flushQueue = useCallback(() => {
    if (queueRef.current.length === 0) return;

    try {
      const stored = localStorage.getItem('ecouncp_activities');
      const existing: ActivityEvent[] = stored ? JSON.parse(stored) : [];
      const combined = [...existing, ...queueRef.current].slice(-10000); // Keep last 10k events
      localStorage.setItem('ecouncp_activities', JSON.stringify(combined));
      queueRef.current = [];
      persistQueue();
    } catch (e) {
      console.warn('Error flushing activity queue:', e);
    }
  }, [persistQueue]);

  // Schedule periodic flush
  useEffect(() => {
    flushTimeoutRef.current = window.setInterval(flushQueue, FLUSH_INTERVAL);
    return () => {
      if (flushTimeoutRef.current) clearInterval(flushTimeoutRef.current);
      flushQueue(); // Final flush on unmount
    };
  }, [flushQueue]);

  // Track an activity
  const track = useCallback((
    type: ActivityType,
    metadata?: Record<string, unknown>
  ) => {
    const userId = isRegistered
          ? localStorage.getItem('ecouncp_user_profile')
            ? JSON.parse(localStorage.getItem('ecouncp_user_profile')!).id
            : getUserIdFromRegistry()
          : getUserIdFromRegistry();

    const event: ActivityEvent = {
      id: crypto.randomUUID(),
      userId,
      type,
      timestamp: new Date().toISOString(),
      metadata: {
        ...metadata,
        isRegistered,
        userAgent: navigator.userAgent,
        screenSize: `${window.screen.width}x${window.screen.height}`,
      },
    };

    queueRef.current.push(event);
    
    // Immediate flush if batch is large
    if (queueRef.current.length >= MAX_BATCH_SIZE) {
      flushQueue();
    } else {
      persistQueue();
    }
  }, [flushQueue, isRegistered]);

  // Helper to get anonymous ID (for backward compatibility)
  const getUserId = useCallback((): string => {
    let anonId = localStorage.getItem('ecouncp_anon_id');
    if (!anonId) {
      anonId = crypto.randomUUID();
      localStorage.setItem('ecouncp_anon_id', anonId);
    }
    return anonId;
  }, []);

  return { track, flushQueue, getUserId };
}

// Convenience hooks for specific activities
export function useScreenTracker() {
  const { track } = useActivityTracker();
  
  const trackScreen = useCallback((screenName: string) => {
    track('screen_view', { screen: screenName });
  }, [track]);

  return { trackScreen };
}

export function useSearchTracker() {
  const { track } = useActivityTracker();
  
  const trackSearch = useCallback((query: string, resultsCount: number) => {
    track('search', { query, resultsCount });
  }, [track]);

  return { trackSearch };
}

export function useClassifyTracker() {
  const { track } = useActivityTracker();
  
  const trackClassify = useCallback((categoryId: string, itemId: string) => {
    track('classify', { categoryId, itemId });
  }, [track]);

  return { trackClassify };
}

export function useMapTracker() {
  const { track } = useActivityTracker();
  
  const trackMapOpen = useCallback(() => track('map_open'), [track]);
  const trackMapFilter = useCallback((categoryId: string | null) => 
    track('map_filter', { categoryId }), [track]);
  const trackNavigate = useCallback((pointId: string, distanceMeters: number) => 
    track('navigate_start', { pointId, distanceMeters }), [track]);
  const trackPointDetail = useCallback((pointId: string) => 
    track('point_detail_view', { pointId }), [track]);

  return { trackMapOpen, trackMapFilter, trackNavigate, trackPointDetail };
}

export function useQuizTracker() {
  const { track } = useActivityTracker();
  
  const trackQuizStart = useCallback(() => track('quiz_start'), [track]);
  const trackQuizComplete = useCallback((score: number, total: number, category?: string) => 
    track('quiz_complete', { score, total, category }), [track]);

  return { trackQuizStart, trackQuizComplete };
}

export function useFeedbackTracker() {
  const { track } = useActivityTracker();
  
  const trackFeedback = useCallback((useful: boolean, context: string) => 
    track('useful_feedback', { useful, context }), [track]);

  return { trackFeedback };
}

export function usePWATracker() {
  const { track } = useActivityTracker();
  
  const trackInstall = useCallback(() => track('pwa_install'), [track]);

  return { trackInstall };
}

export function useSessionTracker() {
  const { track } = useActivityTracker();
  
  const trackSessionStart = useCallback(() => track('session_start'), [track]);

  return { trackSessionStart };
}

// Get all stored activities for dashboard
export function getStoredActivities(): ActivityEvent[] {
  try {
    const stored = localStorage.getItem('ecouncp_activities');
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.warn('Error loading activities:', e);
    return [];
  }
}

// Clear all activities (admin only)
export function clearActivities(): void {
  localStorage.removeItem('ecouncp_activities');
  localStorage.removeItem('ecouncp_activity_queue');
}