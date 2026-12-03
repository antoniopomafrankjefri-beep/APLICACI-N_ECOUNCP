import { useState, useEffect, useCallback, useRef } from 'react';
import { UserCoords } from '../types';
import { CAMPUS_REFERENCE_SPOTS } from '../utils/campus';

interface GeolocationState {
  coords: UserCoords | null;
  gpsStatus: 'idle' | 'searching' | 'active' | 'denied' | 'error' | 'blocked';
  errorMessage: string | null;
  permissionState: PermissionState | 'prompt' | 'unsupported';
  requestGps: () => void;
  getCurrentPosition: () => void;
  setManualReference: (spotId: string) => void;
  referenceSpots: typeof CAMPUS_REFERENCE_SPOTS;
  clearError: () => void;
}

export function useGeolocation(): GeolocationState {
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'searching' | 'active' | 'denied' | 'error' | 'blocked'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<PermissionState | 'prompt' | 'unsupported'>('prompt');
  const watchIdRef = useRef<number | null>(null);
  const permissionCheckedRef = useRef(false);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Check permission state using Permissions API
  const checkPermissionState = useCallback(async () => {
    if (!('permissions' in navigator)) {
      setPermissionState('unsupported');
      return;
    }
    try {
      const permission = await navigator.permissions.query({ name: 'geolocation' });
      setPermissionState(permission.state);
      
      // Listen for permission changes
      permission.onchange = () => {
        setPermissionState(permission.state);
      };
    } catch (e) {
      setPermissionState('unsupported');
    }
  }, []);

  // Initialize permission state on mount
  useEffect(() => {
    checkPermissionState();
    permissionCheckedRef.current = true;
  }, [checkPermissionState]);

  // Clear error message
  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  // Stop watching position
  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Start watching position with watchPosition for continuous updates
    const startWatching = useCallback(() => {
      if (!navigator.geolocation) {
        setGpsStatus('error');
        setErrorMessage('Tu navegador no soporta geolocalización.');
        return;
      }

      // Check permission state first
      if (permissionState === 'denied') {
        setGpsStatus('blocked');
        setErrorMessage('El acceso a la ubicación está bloqueado. Habilítalo en la configuración del navegador.');
        return;
      }

      // Clear any existing watch
      stopWatching();

      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }

      setGpsStatus('searching');
      setErrorMessage(null);

      // Use watchPosition for continuous GPS updates
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = position.coords.accuracy;

          // Validate position (not 0,0, reasonable bounds, reasonable accuracy)
          const isValidPosition = 
            !(lat === 0 && lng === 0) &&
            lat >= -90 && lat <= 90 &&
            lng >= -180 && lng <= 180 &&
            accuracy <= 1000; // Accept up to 1km accuracy

          if (isValidPosition) {
            setCoords({
              lat,
              lng,
              accuracy,
              isCustomReference: false,
            });
            setGpsStatus('active');
            setErrorMessage(null);
          } else {
            setGpsStatus('error');
            setErrorMessage('Posición GPS no válida. Intenta de nuevo.');
          }
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            setGpsStatus('denied');
            setErrorMessage('Permiso de ubicación no concedido. Puedes usar los puntos de referencia del campus.');
          } else if (error.code === error.TIMEOUT) {
            setGpsStatus('error');
            setErrorMessage('Tiempo de espera agotado. Intenta de nuevo.');
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            setGpsStatus('error');
            setErrorMessage('Ubicación no disponible. Verifica la configuración de GPS.');
          } else {
            setGpsStatus('error');
            setErrorMessage('No se pudo obtener la ubicación.');
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0, // Force fresh GPS reading
        }
      );
    }, [permissionState, stopWatching]);

    // Fast one-time position fix for "show nearest point" - uses getCurrentPosition
    const getCurrentPosition = useCallback(() => {
      if (!navigator.geolocation) {
        setGpsStatus('error');
        setErrorMessage('Tu navegador no soporta geolocalización.');
        return;
      }

      if (permissionState === 'denied') {
        setGpsStatus('blocked');
        setErrorMessage('El acceso a la ubicación está bloqueado. Habilítalo en la configuración del navegador.');
        return;
      }

      setGpsStatus('searching');
      setErrorMessage(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = position.coords.accuracy;

          const isValidPosition = 
            !(lat === 0 && lng === 0) &&
            lat >= -90 && lat <= 90 &&
            lng >= -180 && lng <= 180 &&
            accuracy <= 1000;

          if (isValidPosition) {
            setCoords({
              lat,
              lng,
              accuracy,
              isCustomReference: false,
            });
            setGpsStatus('active');
            setErrorMessage(null);
          } else {
            setGpsStatus('error');
            setErrorMessage('Posición GPS no válida. Intenta de nuevo.');
          }
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            setGpsStatus('denied');
            setErrorMessage('Permiso de ubicación no concedido. Puedes usar los puntos de referencia del campus.');
          } else if (error.code === error.TIMEOUT) {
            setGpsStatus('error');
            setErrorMessage('Tiempo de espera agotado. Intenta de nuevo.');
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            setGpsStatus('error');
            setErrorMessage('Ubicación no disponible. Verifica la configuración de GPS.');
          } else {
            setGpsStatus('error');
            setErrorMessage('No se pudo obtener la ubicación.');
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000, // Faster timeout for one-time fix
          maximumAge: 30000, // Accept cached position up to 30s old for speed
        }
      );
    }, [permissionState]);

    // Request GPS - starts watching (for continuous tracking)
    const requestGps = useCallback(() => {
      startWatching();
    }, [startWatching]);

  // Manual reference selection - stops GPS watching
  const setManualReference = useCallback((spotId: string) => {
    stopWatching();
    const spot = CAMPUS_REFERENCE_SPOTS.find((s) => s.id === spotId) || CAMPUS_REFERENCE_SPOTS[0];
    setCoords({
      lat: spot.lat,
      lng: spot.lng,
      isCustomReference: true,
      referenceName: spot.name.es,
    });
    setGpsStatus('idle');
  }, [stopWatching]);

  // Cleanup watch on unmount
  useEffect(() => {
    return () => {
      stopWatching();
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [stopWatching]);

  return {
      coords,
      gpsStatus,
      errorMessage,
      permissionState,
      requestGps,
      getCurrentPosition,
      setManualReference,
      referenceSpots: CAMPUS_REFERENCE_SPOTS,
      clearError,
    };
}
