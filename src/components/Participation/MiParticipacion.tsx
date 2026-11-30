import React, { useState, useEffect, useMemo } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { useSupabaseData } from '../../hooks/useSupabaseData';
import { ChevronDown, ChevronUp, Search, Filter, Download, Calendar, Clock, User, Activity as ActivityIcon, ArrowLeft, Award, AlertCircle, Star, MessageSquare, FileText } from 'lucide-react';
import { useAuthModal } from '../../context/AuthModalContext';

interface MiParticipacionProps {
  onClose?: () => void;
}

export function MiParticipacion({ onClose }: MiParticipacionProps) {
  const { t, language } = useI18n();
  const { profile, isRegistered, isLoading } = useSupabaseAuth();
  const { activities, participations, incidents, feedback, getParticipationsByUser, getIncidentsByUser, getFeedbackByUser } = useSupabaseData();
  const { openAuthModal } = useAuthModal();
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<{ from: string; to: string }>({ from: '', to: '' });
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'activities' | 'participations' | 'incidents' | 'feedback'>('activities');

  const handleBack = () => {
    onClose?.();
  };

  const userId = isRegistered && profile ? profile.id : localStorage.getItem('ecouncp_anon_id');

  // Get user-specific data
  const userParticipations = useMemo(() => getParticipationsByUser(userId || ''), [getParticipationsByUser, userId]);
  const userIncidents = useMemo(() => getIncidentsByUser(userId || ''), [getIncidentsByUser, userId]);
  const userFeedback = useMemo(() => getFeedbackByUser(userId || ''), [getFeedbackByUser, userId]);

  const filteredActivities = useMemo(() => {
    return activities
      .filter(activity => {
        if (activity.userId !== userId) {
          return false;
        }

        if (filterType !== 'all' && activity.type !== filterType) {
          return false;
        }

        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          const metadataStr = JSON.stringify(activity.metadata || {}).toLowerCase();
          if (!activity.type.toLowerCase().includes(query) && !metadataStr.includes(query)) {
            return false;
          }
        }

        if (dateRange.from) {
          const activityDate = new Date(activity.timestamp);
          const fromDate = new Date(dateRange.from);
          if (activityDate < fromDate) return false;
        }
        if (dateRange.to) {
          const activityDate = new Date(activity.timestamp);
          const toDate = new Date(dateRange.to);
          toDate.setHours(23, 59, 59, 999);
          if (activityDate > toDate) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activities, filterType, searchQuery, dateRange, userId]);

  const groupedActivities = useMemo(() => {
      const groups: Record<string, any[]> = {};
      filteredActivities.forEach(activity => {
        const date = new Date(activity.timestamp).toLocaleDateString(language, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
        if (!groups[date]) {
          groups[date] = [];
        }
        groups[date].push(activity);
      });
      return groups;
    }, [filteredActivities, language]);

  const stats = useMemo(() => {
    const userActivities = activities.filter(a => a.userId === userId);
    const uniqueDays = new Set(userActivities.map(a => a.timestamp.split('T')[0])).size;
    const modules = new Set(userActivities.map(a => a.metadata?.screen || a.type)).size;

    return {
      totalActivities: userActivities.length,
      uniqueDays,
      modules,
      lastActivity: userActivities.length > 0 ? userActivities[0].timestamp : null,
      totalParticipations: userParticipations.length,
      totalIncidents: userIncidents.length,
      totalFeedback: userFeedback.length,
      avgRating: userParticipations.length > 0
        ? (userParticipations.reduce((sum, p) => sum + p.rating, 0) / userParticipations.length).toFixed(1)
        : '0',
    };
  }, [activities, userId, userParticipations, userIncidents, userFeedback]);

  const getActivityLabel = (type: string): string => {
  const labels: Record<string, string> = {
    screen_view: t('activity_screen_view') || 'Vista de pantalla',
    search: t('activity_search') || 'Búsqueda',
    classify: t('activity_classify') || 'Clasificación',
    map_open: t('activity_map_open') || 'Mapa abierto',
    map_filter: t('activity_map_filter') || 'Filtro de mapa',
    navigate_start: t('activity_navigate') || 'Navegación iniciada',
    point_detail_view: t('activity_point_detail') || 'Detalle de punto',
    quiz_start: t('activity_quiz_start') || 'Quiz iniciado',
    quiz_complete: t('activity_quiz_complete') || 'Quiz completado',
    useful_feedback: t('activity_feedback') || 'Encuesta de utilidad',
    pwa_install: t('activity_pwa_install') || 'App instalada',
    session_start: t('activity_session') || 'Sesión iniciada',
  };
  return labels[type] || type;
};

  const formatMetadata = (metadata?: Record<string, unknown>): string => {
    if (!metadata) return '';
    const entries = Object.entries(metadata)
      .filter(([key]) => !['isRegistered', 'userAgent', 'screenSize'].includes(key))
      .map(([key, value]) => `${key}: ${String(value)}`)
      .join(', ');
    return entries;
  };

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const exportCSV = () => {
    // Export all user data
    const userActivities = activities.filter(a => a.userId === userId);
    const headers = ['Tipo', 'Fecha', 'Hora', 'Detalle', 'Calificación', 'Comentario', 'Punto', 'Estado'];
    const rows: string[][] = [];

    // Activities
    userActivities.forEach(a => {
      rows.push([
        'Actividad',
        new Date(a.timestamp).toLocaleDateString(language),
        new Date(a.timestamp).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }),
        getActivityLabel(a.type),
        '',
        '',
        a.metadata?.screen || '',
        '',
      ]);
    });

    // Participations
    userParticipations.forEach(p => {
      rows.push([
        'Participación',
        new Date(p.createdAt).toLocaleDateString(language),
        new Date(p.createdAt).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }),
        '',
        p.rating.toString(),
        p.comment || '',
        '',
        '',
      ]);
    });

    // Incidents
    userIncidents.forEach(i => {
      rows.push([
        'Incidencia',
        new Date(i.createdAt).toLocaleDateString(language),
        new Date(i.createdAt).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }),
        i.type,
        '',
        i.description,
        i.pointName,
        i.status,
      ]);
    });

    // Feedback
    userFeedback.forEach(f => {
      rows.push([
        'Calificación',
        new Date(f.createdAt).toLocaleDateString(language),
        new Date(f.createdAt).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }),
        f.context,
        f.rating.toString(),
        f.comment || '',
        '',
        '',
      ]);
    });

    const csv = [headers, ...rows].map(r => r.map(v => '"' + v + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'ecouncp-mi-participacion-' + new Date().toISOString().split('T')[0] + '.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (isLoading) {
      return (
        <div className="min-h-screen bg-gray-50 py-12 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-12 h-12 mx-auto mb-4 border-4 border-uncp-verde border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-600">{t('loading') || 'Cargando tu participación...'}</p>
          </div>
        </div>
      );
    }

  if (!isRegistered || !profile) {
    return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto text-center">
        <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
          <User className="w-10 h-10 text-gray-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">{t('participation_title') || 'Mi Participación'}</h2>
        <p className="text-gray-600 mb-6 max-w-md mx-auto">
          {t('participation_login_required') || 'Inicia sesión o regístrate para ver tu historial de actividades, estadísticas personales y exportar tus datos.'}
        </p>
        <button
                    onClick={() => openAuthModal('login', '/mi-participacion')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-uncp-verde text-white font-semibold rounded-lg hover:bg-uncp-verdeOscuro transition-colors"
                  >
                  <User className="w-5 h-5" />
                  {t('auth_login_button') || 'Iniciar sesión'}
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
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="p-2 rounded-lg hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
              aria-label={t('back') || 'Volver'}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t('participation_title') || 'Mi Participación'}</h1>
              <p className="text-gray-600 mt-1">{t('participation_subtitle') || 'Tu historial de actividades en EcoUNCP'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{t('export_csv') || 'Exportar CSV'}</span>
            </button>
          </div>
        </div>

        {/* User Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/50 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-uncp-verde/10 flex items-center justify-center">
                <User className="w-8 h-8 text-uncp-verde" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {profile.firstName} {profile.lastName}
                </h2>
                <p className="text-gray-500 text-sm">{profile.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-1 text-xs font-medium bg-uncp-verde/10 text-uncp-verde rounded-full">
                    {t('role_' + profile.role) || profile.role}
                  </span>
                  {profile.institution && (
                    <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
                      {profile.institution}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 mt-4 sm:mt-0 sm:ml-auto border-t sm:border-t-0 sm:border-l pl-0 sm:pl-6 pt-4 sm:pt-0">
              <div className="text-center">
                <p className="text-2xl font-bold text-uncp-verde">{stats.totalActivities}</p>
                <p className="text-xs text-gray-500">{t('stat_activities') || 'Actividades'}</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-uncp-verde">{stats.totalParticipations}</p>
                <p className="text-xs text-gray-500">{t('stat_participations') || 'Participaciones'}</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-uncp-verde">{stats.totalIncidents}</p>
                <p className="text-xs text-gray-500">{t('stat_incidents') || 'Incidencias'}</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-uncp-verde">{stats.avgRating}</p>
                <p className="text-xs text-gray-500">{t('stat_avg_rating') || 'Promedio calificación'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/50">
          <div className="border-b border-gray-200">
            <nav className="flex overflow-x-auto" aria-label="Secciones de participación">
              {[
                { id: 'activities', label: t('tab_activities') || 'Actividades', icon: ActivityIcon, count: stats.totalActivities },
                { id: 'participations', label: t('tab_participations') || 'Mis Participaciones', icon: Award, count: stats.totalParticipations },
                { id: 'incidents', label: t('tab_incidents') || 'Mis Incidencias', icon: AlertCircle, count: stats.totalIncidents },
                { id: 'feedback', label: t('tab_feedback') || 'Mis Calificaciones', icon: Star, count: stats.totalFeedback },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'text-uncp-verde border-b-2 border-uncp-verde bg-white'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="ml-1 px-2 py-0.5 text-xs bg-uncp-verde/10 text-uncp-verde rounded-full">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-4">
            {/* Activities Tab */}
            {activeTab === 'activities' && (
              <div>
                {/* Filters */}
                <div className="mb-4 flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      placeholder={t('search_activities') || 'Buscar actividades...'}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent"
                    />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent bg-white cursor-pointer"
                    >
                      <option value="all">{t('filter_all') || 'Todas las actividades'}</option>
                      <option value="screen_view">{t('activity_screen_view') || 'Vista de pantalla'}</option>
                      <option value="search">{t('activity_search') || 'Búsqueda'}</option>
                      <option value="classify">{t('activity_classify') || 'Clasificación'}</option>
                      <option value="map_open">{t('activity_map_open') || 'Mapa abierto'}</option>
                      <option value="map_filter">{t('activity_map_filter') || 'Filtro de mapa'}</option>
                      <option value="navigate_start">{t('activity_navigate') || 'Navegación'}</option>
                      <option value="point_detail_view">{t('activity_point_detail') || 'Detalle de punto'}</option>
                      <option value="quiz_start">{t('activity_quiz_start') || 'Quiz iniciado'}</option>
                      <option value="quiz_complete">{t('activity_quiz_complete') || 'Quiz completado'}</option>
                      <option value="useful_feedback">{t('activity_feedback') || 'Encuesta utilidad'}</option>
                      <option value="pwa_install">{t('activity_pwa_install') || 'App instalada'}</option>
                      <option value="session_start">{t('activity_session') || 'Sesión iniciada'}</option>
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={dateRange.from}
                        onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                        className="px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent"
                      />
                      <input
                        type="date"
                        value={dateRange.to}
                        onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                        className="px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* Activity Timeline */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200/50">
                  {filteredActivities.length === 0 ? (
                    <div className="p-12 text-center">
                      <ActivityIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {t('no_activities') || 'No hay actividades registradas'}
                      </h3>
                      <p className="text-gray-500">
                        {t('no_activities_desc') || 'Tus actividades aparecerán aquí a medida que uses la aplicación.'}
                      </p>
                    </div>
                  ) : (
                    <React.Fragment>
                      {Object.entries(groupedActivities).map(([date, dayActivities]) => (
                        <div key={date}>
                          <div className="px-6 py-3 bg-gray-50 border-b border-gray-200/50">
                            <span className="text-sm font-semibold text-gray-600">{date}</span>
                            <span className="ml-2 text-sm text-gray-500">({dayActivities.length} {t('activities_count') || 'actividades'})</span>
                          </div>
                          <div className="divide-y divide-gray-200/50">
                            {dayActivities.map((activity) => (
                              <div
                                key={activity.id}
                                className="p-4 hover:bg-gray-50/50 transition-colors"
                              >
                                <div className="flex items-start gap-4">
                                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-uncp-verde/10 flex items-center justify-center">
                                    <ActivityIcon className="w-5 h-5 text-uncp-verde" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <h4 className="font-medium text-gray-900">{getActivityLabel(activity.type)}</h4>
                                      <span className="text-xs text-gray-500">
                                        {new Date(activity.timestamp).toLocaleTimeString(language, {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })}
                                      </span>
                                    </div>
                                    <p className="text-sm text-gray-500 mt-1">{formatMetadata(activity.metadata)}</p>

                                    {(() => {
                                        const isExpanded = expandedIds.has(activity.id);
                                        return (
                                          <button
                                            onClick={() => toggleExpand(activity.id)}
                                            className="mt-2 flex items-center gap-1 text-xs text-uncp-verde hover:text-uncp-verdeOscuro font-medium"
                                          >
                                            {isExpanded ? (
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
                                        );
                                      })()}

                                    {expandedIds.has(activity.id) && (
                                      <div className="mt-3 p-3 bg-gray-50 rounded-lg text-xs text-gray-600 space-y-1">
                                        <div><strong>{t('event_id') || 'ID evento'}:</strong> {activity.id}</div>
                                        <div><strong>{t('user_id') || 'ID usuario'}:</strong> {activity.userId}</div>
                                        <div><strong>{t('timestamp') || 'Timestamp'}:</strong> {activity.timestamp}</div>
                                        <div><strong>{t('type') || 'Tipo'}:</strong> {activity.type}</div>
                                        {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                                          <div><strong>{t('metadata') || 'Metadatos'}:</strong> {JSON.stringify(activity.metadata, null, 2)}</div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </React.Fragment>
                  )}
                </div>
              </div>
            )}

            {/* Participations Tab */}
            {activeTab === 'participations' && (
              <div>
                {userParticipations.length === 0 ? (
                  <div className="p-12 text-center">
                    <Award className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {t('no_participations') || 'No has registrado participaciones aún'}
                    </h3>
                    <p className="text-gray-500 mb-6">
                      {t('no_participations_desc') || 'Tu calificación y comentarios nos ayudan a mejorar EcoUNCP.'}
                    </p>
                    <button
                      onClick={() => {
                        try { sessionStorage.setItem('ecouncp_reopen_drawer', 'true'); } catch {}
                        window.location.href = '/registro-participacion';
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-uncp-verde text-white font-semibold rounded-lg hover:bg-uncp-verdeOscuro transition-colors"
                    >
                      <Award className="w-5 h-5" />
                      {t('go_register_participation') || 'Registrar participación'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userParticipations.map((p) => (
                      <div
                        key={p.id}
                        className="p-4 bg-white rounded-xl shadow-sm border border-gray-200/50 hover:border-uncp-verde/30 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-uncp-verde/10 flex items-center justify-center">
                            <Award className="w-6 h-6 text-uncp-verde" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-medium text-gray-900">
                                {p.firstName} {p.lastName}
                              </h4>
                              <span className="text-xs text-gray-500">
                                {new Date(p.createdAt).toLocaleDateString(language, {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500 mt-1">
                              {t('role_' + p.role) || p.role}
                              {p.institution && <span className="mx-2">•</span>}
                              {p.institution && <span className="text-sm text-gray-500">{p.institution}</span>}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={'w-5 h-5 ' + (star <= p.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')}
                                />
                              ))}
                              <span className="text-sm font-medium text-gray-700">{p.rating}/5</span>
                            </div>
                            {p.comment && (
                              <p className="mt-2 text-sm text-gray-600 italic">"{p.comment}"</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Incidents Tab */}
            {activeTab === 'incidents' && (
              <div>
                {userIncidents.length === 0 ? (
                  <div className="p-12 text-center">
                    <AlertCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {t('incident_no_reports') || 'No has enviado reportes aún'}
                    </h3>
                    <p className="text-gray-500 mb-6">
                      {t('incident_no_reports_desc') || 'Cuando reportes una incidencia, aparecerá aquí con su estado actual.'}
                    </p>
                    <button
                      onClick={() => {
                        try { sessionStorage.setItem('ecouncp_reopen_drawer', 'true'); } catch {}
                        window.location.href = '/mapa';
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-uncp-verde text-white font-semibold rounded-lg hover:bg-uncp-verdeOscuro transition-colors"
                    >
                      <AlertCircle className="w-5 h-5" />
                      {t('go_report_incident') || 'Reportar incidencia'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userIncidents.map((incident) => (
                      <div
                        key={incident.id}
                        className="p-4 bg-white rounded-xl shadow-sm border border-gray-200/50 hover:border-uncp-verde/30 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
                            <AlertCircle className="w-6 h-6 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-medium text-gray-900">{incident.pointName}</h4>
                              <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-700">
                                {incident.status}
                              </span>
                              <span className="text-xs text-gray-500">
                                {new Date(incident.createdAt).toLocaleDateString(language, {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500 mt-1">{incident.type}</p>
                            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{incident.description}</p>
                            {incident.resolvedAt && (
                              <p className="mt-1 text-xs text-green-600">
                                {t('incident_admin_resolved_date') || 'Resuelto el'} {new Date(incident.resolvedAt).toLocaleDateString(language)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Feedback Tab */}
            {activeTab === 'feedback' && (
              <div>
                {userFeedback.length === 0 ? (
                  <div className="p-12 text-center">
                    <Star className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {t('no_feedback') || 'No has enviado calificaciones aún'}
                    </h3>
                    <p className="text-gray-500 mb-6">
                      {t('no_feedback_desc') || 'Tus calificaciones de utilidad aparecerán aquí.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userFeedback.map((f) => (
                      <div
                        key={f.id}
                        className="p-4 bg-white rounded-xl shadow-sm border border-gray-200/50 hover:border-uncp-verde/30 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center">
                            <Star className="w-6 h-6 text-purple-600 fill-purple-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-medium text-gray-900">
                                {f.context || 'Experiencia general'}
                              </h4>
                              <span className="text-xs text-gray-500">
                                {new Date(f.createdAt).toLocaleDateString(language, {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 mt-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={'w-5 h-5 ' + (star <= f.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')}
                                />
                              ))}
                              <span className="text-sm font-medium text-gray-700">{f.rating}/5</span>
                            </div>
                            {f.comment && (
                              <p className="mt-2 text-sm text-gray-600 italic">"{f.comment}"</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-sm text-gray-500">
          <p>{t('participation_footer') || 'Tus datos son privados. Solo tú puedes ver este historial.'}</p>
        </div>
      </div>
    </div>
  );
}
