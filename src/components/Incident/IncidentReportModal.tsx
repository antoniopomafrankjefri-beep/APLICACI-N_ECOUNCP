import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { useActivityTracker } from '../../hooks/useActivityTracker';
import { useSupabaseData } from '../../hooks/useSupabaseData';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { X, Camera, Image, MapPin, AlertCircle, CheckCircle, Clock, Loader2, Trash2, Eye, Plus } from 'lucide-react';

const INCIDENT_TYPES = [
  { value: 'damaged_bin', labelKey: 'incident_type_damaged_bin' },
  { value: 'missing_point', labelKey: 'incident_type_missing_point' },
  { value: 'wrong_location', labelKey: 'incident_type_wrong_location' },
  { value: 'overflowing', labelKey: 'incident_type_overflowing' },
  { value: 'wrong_signage', labelKey: 'incident_type_wrong_signage' },
  { value: 'mixed_waste', labelKey: 'incident_type_mixed_waste' },
  { value: 'missing_bins', labelKey: 'incident_type_missing_bins' },
  { value: 'other', labelKey: 'incident_type_other' },
];

interface IncidentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  points: Array<{ id: string; name: string; code: string }>;
  defaultPointId?: string;
}

export const IncidentReportModal: React.FC<IncidentReportModalProps> = ({ 
  isOpen, 
  onClose, 
  points,
  defaultPointId,
}) => {
  const { t, language } = useI18n();
  const { track } = useActivityTracker();
  const { getUserId, isRegistered, getAnonId } = useSupabaseAuth();
  const { addIncident } = useSupabaseData();
  const [pointId, setPointId] = useState(defaultPointId || '');
  const [type, setType] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && defaultPointId) {
      setPointId(defaultPointId);
    }
  }, [isOpen, defaultPointId]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    const validFiles: File[] = [];
    let hasError = false;
    
    files.forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        setError(t('incident_photo_size_error') || 'La foto no puede superar 5MB');
        hasError = true;
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError(t('incident_photo_type_error') || 'El archivo debe ser una imagen');
        hasError = true;
        return;
      }
      validFiles.push(file);
    });
    
    if (hasError) return;
    
    if (photos.length + validFiles.length > 5) {
      setError(t('incident_max_photos') || 'Máximo 5 fotos permitidas');
      return;
    }
    
    setPhotos(prev => [...prev, ...validFiles]);
    setError(null);
    
    // Create previews
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPhotoPreviews(prev => [...prev, event.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
    setPhotoPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!pointId) {
      setError(t('incident_error_point') || 'Selecciona un punto de acopio');
      return;
    }
    if (!type) {
      setError(t('incident_error_type') || 'Selecciona un tipo de incidencia');
      return;
    }
    if (!description.trim()) {
      setError(t('incident_error_description') || 'Escribe una descripción');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userId = isRegistered ? getUserId() : getAnonId();
      const now = new Date().toISOString();

      const incidentData = {
        userId,
        pointId,
        pointName: points.find(p => p.id === pointId)?.name || pointId,
        type,
        description: description.trim(),
        photoUrl: undefined, // Will be set after upload
        status: 'pending' as const,
        createdAt: now,
        isRegistered,
      };

      // Save using centralized data hook (handles Supabase upload)
      await addIncident({
        ...incidentData,
        photoFile: photos[0], // First photo as main, others could be handled in future
        photoFiles: photos, // Pass all photos for multiple upload
      });

      // Track activity
      track('incident_report', { 
        pointId, 
        type, 
        hasPhoto: photos.length > 0 
      });

      setSuccess(true);
      setTimeout(() => {
        setShow(false);
        onClose?.();
      }, 2000);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : (t('incident_error') || 'Error al enviar el reporte');
      console.error('Error submitting incident:', e);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setPointId('');
    setType('');
    setDescription('');
    setPhotos([]);
    setPhotoPreviews([]);
    setError(null);
    setSuccess(false);
    setLoading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const setShow = (value: boolean) => {
    if (!value) {
      resetForm();
      onClose?.();
    }
  };

  if (!isOpen) return null;

  const selectedPoint = points.find(p => p.id === pointId);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 animate-in fade-in duration-200"
      role="dialog"
      aria-label={t('incident_title') || 'Reportar incidencia'}
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-text-primary">{t('incident_title') || 'Reportar incidencia'}</h3>
            <p className="text-sm text-text-tertiary">{t('incident_subtitle') || 'Ayúdanos a mejorar los puntos de acopio'}</p>
          </div>
          <button
            onClick={() => setShow(false)}
            className="p-1 text-text-tertiary hover:text-text-primary rounded-lg hover:bg-neutral-100 transition"
            aria-label={t('close') || 'Cerrar'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="p-4 overflow-y-auto max-h-[60vh]">
          {success ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="w-16 h-16 rounded-full bg-uncp-verde/10 flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-uncp-verde" />
              </div>
              <h4 className="font-semibold text-text-primary mb-2">
                {t('incident_success') || 'Reporte enviado correctamente'}
              </h4>
              <p className="text-text-tertiary text-center">
                {t('incident_success_desc') || 'Gracias por ayudarnos a mejorar. Revisaremos tu reporte pronto.'}
              </p>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
              {/* Point Selector */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  {t('incident_select_point') || 'Punto de acopio'} <span className="text-red-500">*</span>
                </label>
                <select
                  value={pointId}
                  onChange={(e) => setPointId(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent bg-white"
                >
                  <option value="">{t('incident_select_point_placeholder') || 'Busca el punto donde ocurre el problema'}</option>
                  {points.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Type Selector */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  {t('incident_type') || 'Tipo de incidencia'} <span className="text-red-500">*</span>
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent bg-white"
                >
                  <option value="">{t('incident_type_placeholder') || 'Selecciona el tipo'}</option>
                  {INCIDENT_TYPES.map(incidentType => (
                    <option key={incidentType.value} value={incidentType.value}>
                      {t(incidentType.labelKey) || incidentType.value}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  {t('incident_description') || 'Descripción'} <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('incident_description_placeholder') || 'Describe el problema con detalle...'}
                  rows={4}
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent resize-none"
                />
              </div>

              {/* Photos */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  {t('incident_photos') || 'Fotos (opcional, máx. 5)'} 
                  {photos.length > 0 && <span className="text-sm text-gray-500 ml-2">({photos.length}/5)</span>}
                </label>
                <p className="text-xs text-text-tertiary mb-2">{t('incident_photo_help') || 'Máx. 5MB cada una. Se eliminarán metadatos EXIF.'}</p>
                
                {/* Photo previews */}
                {photoPreviews.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                    {photoPreviews.map((preview, index) => (
                      <div key={index} className="relative group aspect-video rounded-lg overflow-hidden bg-neutral-100">
                        <img 
                          src={preview} 
                          alt={"Vista previa " + (index + 1)} 
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(index)}
                          className="absolute top-2 right-2 p-1.5 bg-red-500/90 text-white rounded-full hover:bg-red-600 transition opacity-0 group-hover:opacity-100"
                          aria-label="Eliminar foto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload area */}
                {photos.length < 5 && (
                  <div 
                    className="border-2 border-dashed border-neutral-300 rounded-lg p-6 text-center hover:border-uncp-verde hover:bg-uncp-verde/5 transition cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <Plus className="w-10 h-10 mx-auto text-neutral-400 mb-2" />
                    <p className="text-sm text-text-secondary">
                      {t('incident_click_upload') || 'Haz clic para subir fotos'}
                    </p>
                    <p className="text-xs text-text-tertiary">
                      {t('incident_drag_drop') || 'O arrastra y suelta aquí'}
                    </p>
                  </div>
                )}
              </div>

              {/* Error */}
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm" role="alert">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-uncp-verdeOscuro text-white font-medium hover:bg-uncp-verdeOscuro/90 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {t('incident_submitting') || 'Enviando...'}
                  </>
                ) : (
                  t('incident_submit') || 'Enviar reporte'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default IncidentReportModal;