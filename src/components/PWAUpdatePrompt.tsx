import React, { useEffect, useState } from 'react';
import { Download, X, RotateCcw } from 'lucide-react';
import { usePWA } from '../hooks/usePWA';
import { useI18n } from '../hooks/useI18n';

export const PWAUpdatePrompt: React.FC = () => {
  const { needRefresh, updateServiceWorker } = usePWA();
  const [show, setShow] = useState(false);
  const [updating, setUpdating] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    if (needRefresh) {
      setShow(true);
    }
  }, [needRefresh]);

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      await updateServiceWorker(true);
    } catch (error) {
      console.error('Failed to update service worker:', error);
      setUpdating(false);
    }
  };

  const handleDismiss = () => {
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 z-50 animate-in slide-up duration-300"
      role="alert"
      aria-live="polite"
    >
      <div className="w-full max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-4 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 flex-shrink-0">
          <RotateCcw className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {t('update_available_title') || 'Nueva versión disponible'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('update_available_message') || 'Se ha descargado una nueva versión de EcoUNCP. Actualiza para acceder a las mejoras.'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleDismiss}
            className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-sm font-medium transition-colors"
            aria-label={t('dismiss') || 'Cerrar'}
          >
            <X className="w-4 h-4" />
          </button>
          <button
            onClick={handleUpdate}
            disabled={updating}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{updating ? (t('updating') || 'Actualizando...') : (t('update_now') || 'Actualizar ahora')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};