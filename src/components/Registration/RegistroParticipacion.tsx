import React, { useState, useEffect } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { ArrowLeft, PawPrint, MessageSquare, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTallyModal } from '../../context/TallyModalContext';

export function RegistroParticipacion({ onClose, onBack }: { onClose?: () => void; onBack?: () => void }) {
  const { t, language } = useI18n();
  const { isRegistered, profile } = useSupabaseAuth();
  const navigate = useNavigate();
  const { participation: tallyParticipation } = useTallyModal();

  const handleBack = () => {
    if (onBack) onBack();
    if (onClose) onClose();
    // Set flag to reopen drawer when returning to home
    try {
      sessionStorage.setItem('ecouncp_reopen_drawer', 'true');
    } catch {}
    navigate('/');
  };

  const handleOpenTally = () => {
    tallyParticipation.open();
  };

  return (
    <div className="flex flex-col h-full max-w-md mx-auto py-6 px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={handleBack}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
          aria-label={t('back') || 'Volver'}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-bold text-gray-900 flex-1 text-center">
          {t('registration_title') || 'Registro de Participación'}
        </h2>
        <div className="w-10" />
      </div>

      {/* Intro */}
      <div className="mb-6 p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-uncp-verde/10 flex items-center justify-center flex-shrink-0">
            <PawPrint className="w-5 h-5 text-uncp-verde" />
          </div>
          <div className="text-sm text-gray-600">
            <p className="font-medium text-uncp-verdeOscuro mb-1">
              {t('registration_intro_title') || 'Ayudanos a mejorar EcoUNCP'}
            </p>
            <p>
              {t('registration_intro_text') || 'Tu participación es voluntaria y anónima. Los datos nos ayudan a entender quién usa la app y cómo mejorarla para la comunidad universitaria.'}
            </p>
          </div>
        </div>
      </div>

      {/* Info card for registered users */}
      {isRegistered && profile && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">{t('prefill_info_title') || 'Datos prellenados desde tu perfil'}</p>
              <p>{t('prefill_info_desc') || 'Tus datos personales se completarán automáticamente en el formulario.'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Open Tally button - Visual only */}
                  <div
                    className="w-full py-4 font-semibold rounded-xl text-base flex items-center justify-center gap-3"
                    aria-hidden="true"
                    style={{ backgroundColor: '#084C2E' }}
                  >
                    <span className="text-white text-base font-semibold" style={{ color: '#FFFFFF' }}>
                      {t('registration_join_change') || '¡Súmate al cambio!'}
                    </span>
                  </div>

            {/* Fallback link - Functional */}
            <div className="mt-4 text-center">
              <button
                onClick={() => window.open('https://tally.so/r/yXYAXB', '_blank', 'noopener,noreferrer')}
                className="inline-flex items-center justify-center gap-1 px-6 py-3 text-sm font-semibold text-black border-2 border-black rounded-xl hover:bg-neutral-100 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                {t('registration_open_tally') || 'Registrarme en EcoUNCP'}
              </button>
            </div>

      {/* Privacy note */}
      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-xs text-yellow-800">
        <p className="font-medium mb-2 flex items-center justify-center gap-2">
          <MessageSquare className="w-4 h-4" />
          {t('privacy_note_title') || 'Protección de datos:'}
        </p>
        <ul className="space-y-1 list-disc list-inside text-center">
          <li>{t('privacy_note_1') || 'Datos voluntarios y anónimos (no se comparte tu identidad)'}</li>
          <li>{t('privacy_note_2') || 'Solo usados para mejorar EcoUNCP con fines académicos'}</li>
          <li>{t('privacy_note_3') || 'Puedes solicitar eliminación en cualquier momento'}</li>
        </ul>
      </div>

      {/* Footer */}
      <p className="mt-6 text-center text-xs text-gray-500">
        {t('registration_footer') || 'Gracias por ayudarnos a construir un campus más sostenible 🌿'}
      </p>
    </div>
  );
}

export default RegistroParticipacion;
