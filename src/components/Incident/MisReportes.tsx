import React, { useState, useEffect, useMemo } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { useSupabaseData } from '../../hooks/useSupabaseData';
import { Eye, AlertCircle, Clock, CheckCircle, XCircle, Loader2, Download, Filter, ChevronDown, ChevronUp, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { useAuthModal } from '../../context/AuthModalContext';

const STATUS_COLORS: Record<string, string> = {
  received: 'bg-blue-50 text-blue-700',
  review: 'bg-yellow-50 text-yellow-700',
  validated: 'bg-purple-50 text-purple-700',
  in_progress: 'bg-orange-50 text-orange-700',
  resolved: 'bg-green-50 text-green-700',
  rejected: 'bg-red-50 text-red-700',
  pending: 'bg-blue-50 text-blue-700',
};

const STATUS_LABELS: Record<string, string> = {
  received: 'incident_status_received',
  review: 'incident_status_review',
  validated: 'incident_status_validated',
  in_progress: 'incident_status_in_progress',
  resolved: 'incident_status_resolved',
  rejected: 'incident_status_rejected',
  pending: 'incident_status_pending',
};

const TYPE_LABELS: Record<string, string> = {
  damaged_bin: 'incident_type_damaged_bin',
  missing_point: 'incident_type_missing_point',
  wrong_location: 'incident_type_wrong_location',
  overflowing: 'incident_type_overflowing',
  wrong_signage: 'incident_type_wrong_signage',
  mixed_waste: 'incident_type_mixed_waste',
  missing_bins: 'incident_type_missing_bins',
  other: 'incident_type_other',
};

interface MisReportesProps {
  onClose?: () => void;
}

export function MisReportes({ onClose }: MisReportesProps) {
  const { t, language } = useI18n();
  const { profile, isRegistered, isLoading: authLoading } = useSupabaseAuth();
  const { incidents, getIncidentsByUser, isLoading: dataLoading } = useSupabaseData();
  const { openAuthModal } = useAuthModal();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());

  const isLoading = authLoading || dataLoading;

  // Filter incidents for current user
  const userIncidents = useMemo(() => {
    const userId = isRegistered && profile ? profile.id : localStorage.getItem('ecouncp_anon_id');
    if (!userId) return [];
    return getIncidentsByUser(userId)
      .filter(inc => filterStatus === 'all' || inc.status === filterStatus)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [getIncidentsByUser, filterStatus, isRegistered, profile]);

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImageError = (incidentId: string) => {
    setImageErrors(prev => new Set(prev).add(incidentId));
  };

  const getStatusLabel = (status: string) => t(STATUS_LABELS[status] || status);
  const getTypeLabel = (type: string) => t(TYPE_LABELS[type] || type);

  const exportCSV = () => {
    const headers = ['Fecha', 'Punto', 'Tipo', 'Estado', 'Descripcion'];
    const rows = userIncidents.map(i => [
      new Date(i.createdAt).toLocaleDateString(language),
      i.pointName,
      getTypeLabel(i.type),
      getStatusLabel(i.status),
      i.description,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(c => '"' + c + '"').join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ecouncp-mis-reportes-' + new Date().toISOString().split('T')[0] + '.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="w-12 h-12 mx-auto mb-6 border-4 border-uncp-verde border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-600">{t('loading') || 'Cargando reportes...'}</p>
        </div>
      </div>
    );
  }

  if (!isRegistered || !profile) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-10 h-10 text-gray-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">{t('incident_my_reports') || 'Mis Reportes'}</h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            {t('incident_login_required') || 'Inicia sesion para ver y gestionar tus reportes de incidencias.'}
          </p>
          <button
                                onClick={() => openAuthModal('login', '/mis-reportes')}
                                className="inline-flex items-center gap-2 px-6 py-3 bg-uncp-verde text-white font-semibold rounded-lg hover:bg-uncp-verdeOscuro transition-colors"
                              >
                      <Eye className="w-5 h-5" />
                      {t('auth_login_button') || 'Iniciar sesion'}
                    </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('incident_my_reports') || 'Mis Reportes'}</h1>
            <p className="text-gray-600 mt-1">
              {t('incident_my_reports_desc') || 'Historial de tus reportes de incidencias en puntos de acopio'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportCSV}
              disabled={userIncidents.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{t('export_csv') || 'Exportar CSV'}</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/50 p-4">
          <div className="flex flex-wrap gap-3">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent bg-white"
            >
              <option value="all">{t('incident_admin_all_status') || 'Todos los estados'}</option>
              <option value="received">{t('incident_status_received') || 'Recibido'}</option>
              <option value="review">{t('incident_status_review') || 'En revision'}</option>
              <option value="validated">{t('incident_status_validated') || 'Validado'}</option>
              <option value="in_progress">{t('incident_status_in_progress') || 'En proceso'}</option>
              <option value="resolved">{t('incident_status_resolved') || 'Resuelto'}</option>
              <option value="rejected">{t('incident_status_rejected') || 'Rechazado'}</option>
              <option value="pending">{t('incident_status_pending') || 'Pendiente'}</option>
            </select>
          </div>
        </div>

        {/* Incidents List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/50">
          {userIncidents.length === 0 ? (
            <div className="p-12 text-center">
              <AlertCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t('incident_no_reports') || 'No has enviado reportes aun'}
              </h3>
              <p className="text-gray-500">
                {t('incident_no_reports_desc') || 'Cuando reportes una incidencia, aparecera aqui con su estado actual.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200/50">
              {userIncidents.map((incident) => (
                <div
                  key={incident.id}
                  className="p-4 hover:bg-gray-50/50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
                      <AlertCircle className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-medium text-gray-900">{incident.pointName}</h4>
                        <span className={'px-2 py-1 text-xs font-medium rounded-full ' + (STATUS_COLORS[incident.status] || STATUS_COLORS.pending)}>
                          {getStatusLabel(incident.status)}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(incident.createdAt).toLocaleDateString(language, {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{getTypeLabel(incident.type)}</p>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">{incident.description}</p>

                      <button
                        onClick={() => toggleExpand(incident.id)}
                        className="mt-2 flex items-center gap-1 text-xs text-uncp-verde hover:text-uncp-verdeOscuro font-medium"
                      >
                        {expandedIds.has(incident.id) ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            {t('show_less') || 'Ver menos'}
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            {t('show_more') || 'Ver mas'}
                          </>
                        )}
                      </button>

                      {expandedIds.has(incident.id) && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg text-xs text-gray-600 space-y-1">
                          <div><strong>{t('incident_id') || 'ID'}:</strong> {incident.id}</div>
                          <div><strong>{t('incident_point') || 'Punto'}:</strong> {incident.pointName} ({incident.pointId})</div>
                          <div><strong>{t('incident_type_label') || 'Tipo'}:</strong> {getTypeLabel(incident.type)}</div>
                          <div><strong>{t('incident_status') || 'Estado'}:</strong> {getStatusLabel(incident.status)}</div>
                          <div><strong>{t('incident_date') || 'Fecha'}:</strong> {new Date(incident.createdAt).toLocaleString(language)}</div>
                          {incident.resolvedAt && (
                            <div><strong>{t('incident_admin_resolved_date') || 'Fecha resolucion'}:</strong> {new Date(incident.resolvedAt).toLocaleString(language)}</div>
                          )}
                          {incident.photoUrl && !imageErrors.has(incident.id) && (
                            <div className="mt-2">
                              <div className="flex items-center gap-2 mb-1">
                                <strong>{t('incident_photo') || 'Foto'}:</strong>
                                <a
                                  href={incident.photoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-uncp-verde hover:text-uncp-verdeOscuro underline flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  {t('view_full_size') || 'Ver en tamanio completo'}
                                </a>
                              </div>
                              <img
                                src={incident.photoUrl}
                                alt={t('incident_photo_alt') || 'Foto de la incidencia'}
                                className="mt-1 max-w-xs rounded-lg border border-gray-200 shadow-sm"
                                onError={() => handleImageError(incident.id)}
                              />
                            </div>
                          )}
                          {incident.photoUrl && imageErrors.has(incident.id) && (
                            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-700">
                              <strong>{t('photo_load_error') || 'No se pudo cargar la imagen'}</strong>
                              <a
                                href={incident.photoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ml-2 text-uncp-verde hover:text-uncp-verdeOscuro underline"
                              >
                                {t('try_open_directly') || 'Intentar abrir directamente'}
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="text-center text-sm text-gray-500">
          <p>{t('incident_footer') || 'Tus reportes son privados. Solo tu y los administradores pueden verlos.'}</p>
        </div>
      </div>
    </div>
  );
}
