import React, { useState } from 'react';
import { MapPin, Database, AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export const SurveyExportModal: React.FC = () => {
  const { t, language } = useI18n();

  const TALLY_FIELD_SURVEY_URL = 'https://tally.so/r/NqojoW';

  const handleOpenTally = () => {
    // Open directly in new tab - one click, direct access
    window.open(TALLY_FIELD_SURVEY_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <div className="bg-gradient-to-r from-[#084C2E] via-[#0B5D3B] to-[#084C2E] rounded-2xl p-4 sm:p-5 space-y-2 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-uncp-dorado/10 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full bg-uncp-verde/10 blur-3xl" />
        </div>

        <div className="relative flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
            <Database className="w-5 h-5 text-uncp-dorado" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">
              {t('field_survey_title') || 'Levantamiento de Campo UNCP'}
            </h2>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {t('field_survey_desc') || 'Guía técnica para registrar nuevos puntos de acopio en el campus.'}
        </p>
      </div>

      {/* Field Protocol Guidelines */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-uncp-verde" />
          {t('field_protocol_title') || 'Protocolo de Mapeo en Campus'}
        </h3>

        <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
          <div className="p-3 bg-uncp-verde-pale rounded-xl border border-uncp-verde/20 text-uncp-verde-dark font-medium">
            <strong>{t('field_protocol_rule') || 'Regla central: 1 marcador = 1 estación física completa.'}</strong>
            <p className="mt-1 text-slate-700">
              {t('field_protocol_rule_desc') || 'Una estación puede contener varios recipientes juntos. Nunca se deben registrar recipientes contiguos como puntos separados.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">1. {t('field_protocol_gps') || 'Georreferenciación GPS:'}</span>
              <p className="mt-0.5 text-slate-600">
                {t('field_protocol_gps_desc') || 'Registrar latitud y longitud con 5 decimales usando GPS del celular o Google Maps.'}
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">2. {t('field_protocol_bins') || 'Conteo de recipientes:'}</span>
              <p className="mt-0.5 text-slate-600">
                {t('field_protocol_bins_desc') || 'Identificar cantidad, color y categoría de cada recipiente (blanco, azul, negro, verde, amarillo, marrón, rojo).'}
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">3. {t('field_protocol_state') || 'Estado de conservación:'}</span>
              <p className="mt-0.5 text-slate-600">
                {t('field_protocol_state_desc') || 'Clasificar como bueno, regular o malo.'}
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">4. {t('field_protocol_access') || 'Accesibilidad física:'}</span>
              <p className="mt-0.5 text-slate-600">
                {t('field_protocol_access_desc') || 'Registrar si tiene rampa, acceso a nivel o escalones.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tally Form Registration Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-uncp-verde/10 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-uncp-verde" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {t('field_register_title') || '¿Encontraste un nuevo punto de acopio?'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                {t('field_register_desc') || 'Ayúdanos a mantener actualizado el mapa de EcoUNCP. Registra las estaciones de acopio que encuentres en el campus y contribuye a construir una universidad más sostenible.'}
              </p>
            </div>
          </div>
        </div>

        {/* Main CTA Button - Direct Tally Access */}
                <button
                  onClick={() => window.open('https://tally.so/r/NqojoW', '_blank', 'noopener,noreferrer')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-white text-sm sm:text-base font-semibold shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-uncp-verde/50 focus:ring-offset-2"
                  style={{
                    backgroundColor: '#084C2E',
                    borderRadius: '12px',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#0B5D3B';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#084C2E';
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.style.backgroundColor = '#064026';
                    e.currentTarget.style.transform = 'scale(0.98)';
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.backgroundColor = '#0B5D3B';
                  }}
                >
                  <MapPin className="w-5 h-5" />
                  <span>{t('field_register_button') || 'Registrar punto de acopio'}</span>
                </button>

        {/* Validation Message */}
        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-800 leading-relaxed">
              <p className="font-medium">{t('field_validation_title') || 'Validación:'}</p>
              <p>{t('field_validation_desc') || 'Todos los registros serán revisados y validados antes de incorporarse al mapa oficial de EcoUNCP.'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SurveyExportModal;
