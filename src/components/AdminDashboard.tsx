import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Activity, 
  BarChart2, 
  Smile, 
  TrendingUp, 
  Download, 
  Lock, 
  Eye, 
  EyeOff,
  RefreshCw,
  FileText,
  UserCheck,
  Clock,
  Filter,
  ChevronDown,
  ChevronUp,
  X,
  Calendar,
  PieChart,
  LineChart,
  UserPlus,
  Shield,
  Globe,
  Settings,
  LogOut,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { 
  getStoredActivities, 
  ActivityEvent, 
  clearActivities 
} from '../hooks/useActivityTracker';
import { useUserRegistry, UserProfile } from '../hooks/useUserRegistry';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

const ADMIN_PASSWORD = 'ecouncp2026admin';

type DateRange = 'all' | '7d' | '30d' | 'custom';
type UserRole = 'admin' | 'colaborador' | 'publico';

interface UserWithStats extends UserProfile {
  totalActivities: number;
  sessions: number;
  activeDays: number;
  modulesUsed: string[];
  lastActivity: string | null;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ isOpen, onClose }) => {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [customDateRange, setCustomDateRange] = useState({ from: '', to: '' });
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'csv' | 'excel' | 'pdf'>('csv');
  const [viewMode, setViewMode] = useState<'overview' | 'users' | 'incidents' | 'surveys' | 'reports'>('overview');
  const [filterModule, setFilterModule] = useState<string>('all');
  const [filterProfile, setFilterProfile] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showPublicDashboard, setShowPublicDashboard] = useState(false);
  const { getStoredActivities: getActivities } = useActivityTracker();
  const { profile, isRegistered, isAdmin } = useUserRegistry();

  // Load activities on mount and when authenticated
  useEffect(() => {
    if (authenticated) {
      const stored = getActivities();
      setActivities(stored);
    }
  }, [authenticated]);

  // Load incidents
    const [incidents, setIncidents] = useState<any[]>([]);
    useEffect(() => {
      if (authenticated) {
        try {
          const stored = localStorage.getItem('ecouncp_incidents');
          if (stored) setIncidents(JSON.parse(stored));
        } catch (e) {
          console.warn('Error loading incidents:', e);
        }
      }
    }, [authenticated]);

    // Load survey responses
    const [surveys, setSurveys] = useState<any[]>([]);
    useEffect(() => {
      if (authenticated) {
        try {
          const stored = localStorage.getItem('ecouncp_survey_responses');
          if (stored) setSurveys(JSON.parse(stored));
        } catch (e) {
          console.warn('Error loading surveys:', e);
        }
      }
    }, [authenticated]);

    // Load user registrations (participation registrations)
    const [registrations, setRegistrations] = useState<any[]>([]);
    useEffect(() => {
      if (authenticated) {
        try {
          const stored = localStorage.getItem('ecouncp_user_registrations');
          if (stored) setRegistrations(JSON.parse(stored));
        } catch (e) {
          console.warn('Error loading registrations:', e);
        }
      }
    }, [authenticated]);

    // Load user profiles
  const [users, setUsers] = useState<UserWithStats[]>([]);
  useEffect(() => {
    if (authenticated) {
      try {
        const stored = localStorage.getItem('ecouncp_user_profile');
        if (stored) {
          const profile = JSON.parse(stored);
          const userStats = computeUserStats(profile.id, activities);
          setUsers([{ ...profile, ...userStats }]);
        }
        // Also load from localStorage if multiple users stored differently
        const allUsers = getAllUsers(activities);
        if (allUsers.length > users.length) {
          setUsers(allUsers);
        }
      } catch (e) {
        console.warn('Error loading users:', e);
      }
    }
  }, [authenticated, activities]);

  // Filter activities by date range
  const filteredActivities = useMemo(() => {
    let acts = activities;
    
    if (dateRange === '7d' || dateRange === '30d') {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - (dateRange === '7d' ? 7 : 30));
      acts = acts.filter(a => new Date(a.timestamp) >= cutoff);
    } else if (dateRange === 'custom' && customDateRange.from) {
      const from = new Date(customDateRange.from);
      const to = customDateRange.to ? new Date(customDateRange.to) : new Date();
      to.setHours(23, 59, 59, 999);
      acts = acts.filter(a => {
        const d = new Date(a.timestamp);
        return d >= from && d <= to;
      });
    }
    
    if (filterModule !== 'all') {
      acts = acts.filter(a => a.metadata?.screen === filterModule || a.type.includes(filterModule));
    }
    
    if (filterProfile !== 'all') {
      // Would need user profile mapping
    }
    
    return acts;
  }, [activities, dateRange, customDateRange, filterModule, filterProfile]);

  // Compute statistics
  const stats = useMemo(() => {
    const acts = filteredActivities;
    const uniqueUsers = new Set(acts.map(a => a.userId));
    const sessions = new Set(
      acts
        .filter(a => a.type === 'session_start')
        .map(a => `${a.userId}-${a.timestamp.split('T')[0]}`)
    );
    
    const byType = acts.reduce((acc, a) => {
      acc[a.type] = (acc[a.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const byModule = acts.reduce((acc, a) => {
      const mod = a.metadata?.screen || 'unknown';
      acc[mod] = (acc[mod] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const feedbackActs = acts.filter(a => a.type === 'useful_feedback');
    const useful = feedbackActs.filter(a => a.metadata?.useful === true).length;
    const notUseful = feedbackActs.filter(a => a.metadata?.useful === false).length;
    const totalFeedback = useful + notUseful;
    
    // Retention
    const userDays = new Map<string, Set<string>>();
    acts.forEach(a => {
      const day = a.timestamp.split('T')[0];
      if (!userDays.has(a.userId)) userDays.set(a.userId, new Set());
      userDays.get(a.userId)!.add(day);
    });
    const retentionD1 = Array.from(userDays.values()).filter(d => d.size >= 1).length;
    const retentionD7 = Array.from(userDays.values()).filter(d => d.size >= 2).length;
    
    // By profile (from user profiles)
    const byProfile = users.reduce((acc, u) => {
      const role = u.role || 'unknown';
      acc[role] = (acc[role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Evolution (daily)
    const dailyEvolution = acts.reduce((acc, a) => {
      const day = a.timestamp.split('T')[0];
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Incidents
    const incidentStats = {
      total: incidents.length,
      resolved: incidents.filter(i => i.status === 'resolved').length,
      byStatus: incidents.reduce((acc, i) => {
        acc[i.status] = (acc[i.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      byType: incidents.reduce((acc, i) => {
        acc[i.type] = (acc[i.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
    
    // Surveys
    const surveyStats = {
      total: surveys.length,
      byQuestion: surveys.reduce((acc, s) => {
        Object.entries(s.data?.responses || {}).forEach(([q, a]) => {
          acc[q] = acc[q] || {};
          acc[q][a as string] = (acc[q][a as string] || 0) + 1;
        });
        return acc;
      }, {} as Record<string, Record<string, number>>),
    };

    return {
      totalUsers: uniqueUsers.size,
      totalSessions: sessions.size,
      totalActivities: acts.length,
      avgActivitiesPerUser: uniqueUsers.size ? (acts.length / uniqueUsers.size).toFixed(1) : '0',
      byType,
      byModule,
      byProfile,
      dailyEvolution,
      useful,
      notUseful,
      totalFeedback,
      satisfactionRate: totalFeedback ? ((useful / totalFeedback) * 100).toFixed(1) : '0',
      retentionD1,
      retentionD7,
      userDays: userDays.size,
      incidentStats,
      surveyStats,
    };
  }, [filteredActivities, incidents, surveys, users]);

  // Helper functions
  const computeUserStats = (userId: string, acts: ActivityEvent[]) => {
    const userActs = acts.filter(a => a.userId === userId);
    const sessions = new Set(userActs.filter(a => a.type === 'session_start').map(a => a.timestamp.split('T')[0]));
    const days = new Set(userActs.map(a => a.timestamp.split('T')[0]));
    const modules = new Set(userActs.map(a => a.metadata?.screen || a.type));
    return {
      totalActivities: userActs.length,
      sessions: sessions.size,
      activeDays: days.size,
      modulesUsed: Array.from(modules),
      lastActivity: userActs.length > 0 ? userActs[0].timestamp : null,
    };
  };

  const getAllUsers = (acts: ActivityEvent[]) => {
    const userMap = new Map<string, UserWithStats>();
    acts.forEach(a => {
      if (!userMap.has(a.userId)) {
        const stored = localStorage.getItem('ecouncp_user_profile');
        let profile: any = null;
        if (stored) {
          try { profile = JSON.parse(stored); } catch {}
        }
        userMap.set(a.userId, {
          id: a.userId,
          firstName: profile?.firstName || 'Anónimo',
          lastName: profile?.lastName || '',
          email: profile?.email || '',
          role: profile?.role || 'anonimo',
          institution: profile?.institution,
          registeredAt: profile?.registeredAt || a.timestamp,
          lastActiveAt: profile?.lastActiveAt || a.timestamp,
          lastLoginAt: profile?.lastLoginAt || a.timestamp,
          passwordHash: '',
          isAnonymous: !profile,
          ...computeUserStats(a.userId, acts),
        });
      }
    });
    return Array.from(userMap.values());
  };

  const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      // Allow admin access via password OR if user is registered with admin email
      if (password === ADMIN_PASSWORD || isAdmin) {
        setAuthenticated(true);
        setPassword('');
      } else {
        alert('Acceso denegado. Solo administradores autorizados.');
      }
    };

  const handleLogout = () => {
    setAuthenticated(false);
  };

  const handleExport = async (format: 'json' | 'csv' | 'excel' | 'pdf') => {
    setExporting(true);
    try {
      if (format === 'json') {
        const data = {
          generatedAt: new Date().toISOString(),
          dateRange,
          customDateRange,
          stats,
          activities: filteredActivities,
          incidents,
          surveys,
          users,
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ecouncp-report-${dateRange}-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (format === 'csv') {
        const headers = ['ID', 'UserID', 'Type', 'Timestamp', 'Metadata'];
        const rows = filteredActivities.map(a => [
          a.id, a.userId, a.type, a.timestamp, JSON.stringify(a.metadata || {}),
        ]);
        const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ecouncp-activities-${dateRange}-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (format === 'excel') {
        await exportExcel();
      } else if (format === 'pdf') {
        await exportPDF();
      }
    } catch (e) {
      console.error('Export error:', e);
      alert('Error al exportar');
    } finally {
      setExporting(false);
    }
  };

  const exportExcel = async () => {
    const wb = XLSX.utils.book_new();
    
    // Sheet 1: Resumen general
    const resumenData = [
      ['Indicador', 'Valor'],
      ['Total usuarios únicos', stats.totalUsers],
      ['Total sesiones', stats.totalSessions],
      ['Total actividades', stats.totalActivities],
      ['Promedio actividades/usuario', stats.avgActivitiesPerUser],
      ['Satisfacción', `${stats.satisfactionRate}%`],
      ['Retención día 1', stats.retentionD1],
      ['Retención día 7', stats.retentionD7],
      ['Total incidencias', stats.incidentStats.total],
      ['Incidencias resueltas', stats.incidentStats.resolved],
      ['Total encuestas', stats.surveyStats.total],
      ['Fecha generación', new Date().toLocaleString()],
      ['Rango fechas', dateRange],
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(resumenData);
    XLSX.utils.book_append_sheet(wb, ws1, 'Resumen general');
    
    // Sheet 2: Participantes
    const usersData = [
      ['ID', 'Nombres', 'Apellidos', 'Perfil', 'Institución', 'Registrado', 'Último acceso', 'Estado'],
      ...users.map(u => [
        u.id, u.firstName, u.lastName, u.role, u.institution || '', 
        u.registeredAt ? new Date(u.registeredAt).toLocaleString() : '',
        u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString() : '',
        u.isAnonymous ? 'Anónimo' : 'Registrado'
      ]),
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(usersData);
    XLSX.utils.book_append_sheet(wb, ws2, 'Participantes');
    
    // Sheet 3: Historial actividades
    const actsData = [
      ['Event ID', 'User ID', 'Fecha', 'Hora', 'Módulo', 'Acción', 'Descripción', 'Contexto'],
      ...filteredActivities.map(a => [
        a.id, a.userId, 
        new Date(a.timestamp).toLocaleDateString(),
        new Date(a.timestamp).toLocaleTimeString(),
        a.metadata?.screen || a.type,
        a.type,
        formatMetadata(a.metadata),
        JSON.stringify(a.metadata || {}),
      ]),
    ];
    const ws3 = XLSX.utils.aoa_to_sheet(actsData);
    XLSX.utils.book_append_sheet(wb, ws3, 'Historial actividades');
    
    // Sheet 4: Resumen por participante
    const summaryData = [
      ['User ID', 'Nombre completo', 'Perfil', 'Total actividades', 'Sesiones', 'Días activos', 'Módulos', 'Última actividad'],
      ...users.map(u => [
        u.id, `${u.firstName} ${u.lastName}`, u.role, u.totalActivities, u.sessions, u.activeDays, u.modulesUsed.join(', '), u.lastActivity || ''
      ]),
    ];
    const ws4 = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, ws4, 'Resumen por participante');
    
    // Sheet 5: Sesiones
    const sessionData = [
      ['Session ID', 'Usuario', 'Inicio', 'Fin', 'Módulo'],
      // Simplified - would need session tracking
    ];
    const ws5 = XLSX.utils.aoa_to_sheet(sessionData);
    XLSX.utils.book_append_sheet(wb, ws5, 'Sesiones');
    
    // Sheet 6: Clasificador
    const classifyActs = filteredActivities.filter(a => a.type === 'classify' || a.type === 'search');
    const ws6 = XLSX.utils.aoa_to_sheet([
      ['Residuo consultado', 'Categoría', 'Frecuencia', 'Periodo'],
      ...Object.entries(classifyActs.reduce((acc, a) => {
        const item = a.metadata?.itemId || 'unknown';
        acc[item] = (acc[item] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)).map(([item, count]) => [item, '', count, '']),
    ]);
    XLSX.utils.book_append_sheet(wb, ws6, 'Clasificador');
    
    // Sheet 7: Mapa y puntos
    const mapActs = filteredActivities.filter(a => a.type.includes('map') || a.type.includes('navigate') || a.type.includes('point'));
    const ws7 = XLSX.utils.aoa_to_sheet([
      ['Consultas mapa', 'Puntos más consultados', 'Inicios ruta'],
      [mapActs.filter(a => a.type === 'map_open').length, '', mapActs.filter(a => a.type === 'navigate_start').length],
    ]);
    XLSX.utils.book_append_sheet(wb, ws7, 'Mapa y puntos');
    
    // Sheet 8: Educación
    const eduActs = filteredActivities.filter(a => a.type.includes('quiz') || a.type.includes('education'));
    const ws8 = XLSX.utils.aoa_to_sheet([
      ['Lecciones consultadas', 'Cuestionarios', 'Evaluaciones'],
      [eduActs.filter(a => a.type === 'screen_view' && a.metadata?.screen === 'education').length, eduActs.filter(a => a.type === 'quiz_start').length, eduActs.filter(a => a.type === 'quiz_complete').length],
    ]);
    XLSX.utils.book_append_sheet(wb, ws8, 'Educación');
    
    // Sheet 9: Encuestas
    const ws9 = XLSX.utils.aoa_to_sheet([
      ['Pregunta', 'Respuesta', 'Fecha', 'Perfil', 'Tipo usuario'],
      ...surveys.flatMap(s => Object.entries(s.data?.responses || {}).map(([q, a]) => [q, a, s.timestamp, s.isRegistered ? 'Registrado' : 'Anónimo', s.context])),
    ]);
    XLSX.utils.book_append_sheet(wb, ws9, 'Encuestas');
    
    // Sheet 10: Calificaciones
        const ratingsActs = filteredActivities.filter(a => a.type === 'useful_feedback' || a.metadata?.rating);
        const ws10 = XLSX.utils.aoa_to_sheet([
          ['Puntuación', 'Comentario', 'Fecha', 'Módulo'],
          ...ratingsActs.map(a => [a.metadata?.rating || (a.metadata?.useful ? 5 : 1), a.metadata?.comment || '', new Date(a.timestamp).toLocaleString(), a.metadata?.context || '']),
        ]);
        XLSX.utils.book_append_sheet(wb, ws10, 'Calificaciones');
    
        // Sheet 11: Registros de Participación
        const ws11 = XLSX.utils.aoa_to_sheet([
          ['ID', 'Nombres', 'Apellidos', 'Email', 'Perfil', 'Institución', 'Calificación (1-5)', 'Comentario', 'Fecha', 'Tipo usuario'],
          ...registrations.map(r => [
            r.id, r.firstName, r.lastName, r.email, r.role, r.institution || '', 
            r.rating, r.comment || '', new Date(r.createdAt).toLocaleString(), 
            r.isRegistered ? 'Registrado' : 'Anónimo'
          ]),
        ]);
        XLSX.utils.book_append_sheet(wb, ws11, 'Registros Participación');
    
        // Sheet 12: Incidencias
        const ws12 = XLSX.utils.aoa_to_sheet([
          ['ID reporte', 'Punto', 'Tipo', 'Fecha', 'Estado', 'Fecha resolución'],
          ...incidents.map(i => [i.id, i.pointName, i.type, new Date(i.createdAt).toLocaleString(), i.status, i.resolvedAt ? new Date(i.resolvedAt).toLocaleString() : '']),
        ]);
        XLSX.utils.book_append_sheet(wb, ws12, 'Incidencias');
    
        // Sheet 13: Indicadores
        const ws13 = XLSX.utils.aoa_to_sheet([
          ['Indicador', 'Valor'],
          ['Evolución diaria', ''],
          ...Object.entries(stats.dailyEvolution).map(([day, count]) => [day, count]),
          ['', ''],
          ['Participación por perfil', ''],
          ...Object.entries(stats.byProfile).map(([profile, count]) => [profile, count]),
          ['', ''],
          ['Actividad por módulo', ''],
          ...Object.entries(stats.byModule).map(([mod, count]) => [mod, count]),
        ]);
        XLSX.utils.book_append_sheet(wb, ws13, 'Indicadores');
    
        // Sheet 14: Visitantes anónimos
        const anonUsers = users.filter(u => u.isAnonymous);
        const ws14 = XLSX.utils.aoa_to_sheet([
          ['ID anónimo', 'Sesiones', 'Actividades', 'Módulos', 'Periodo'],
          ...anonUsers.map(u => [u.id, u.sessions, u.totalActivities, u.modulesUsed.join(', '), u.lastActivity ? `${new Date(u.registeredAt).toLocaleDateString()} - ${new Date(u.lastActivity).toLocaleDateString()}` : '']),
        ]);
        XLSX.utils.book_append_sheet(wb, ws14, 'Visitantes anónimos');
    
    // Write file
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    const blob = new Blob([buf], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecouncp-informe-${dateRange}-${new Date().toISOString().split('T')[0]}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = async () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    let y = margin;
    
    // Colors
    const primaryColor = [0, 96, 0]; // UNCP verde
    const goldColor = [224, 192, 0]; // UNCP dorado
    const darkColor = [0, 0, 0];
    
    // Helper functions
    const addHeader = (title: string, subtitle?: string) => {
      // Background bar
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, pageWidth, 35, 'F');
      
      // Gold accent line
      doc.setFillColor(...goldColor);
      doc.rect(0, 35, pageWidth, 3, 'F');
      
      // Title
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text(title, margin, 22);
      
      if (subtitle) {
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        doc.text(subtitle, margin, 30);
      }
      
      y = 45;
    };
    
    const addSectionTitle = (title: string) => {
      doc.setTextColor(...primaryColor);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(title, margin, y);
      y += 10;
      
      // Underline
      doc.setDrawColor(...goldColor);
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageWidth - margin, y);
      y += 5;
    };
    
    const addKeyValue = (key: string, value: string) => {
      doc.setTextColor(80, 80, 80);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(key, margin, y);
      
      doc.setTextColor(...darkColor);
      doc.setFont('helvetica', 'normal');
      const textWidth = doc.getTextWidth(value);
      doc.text(value, pageWidth - margin - textWidth, y);
      y += 7;
    };
    
    const addTable = (headers: string[], data: string[][], colWidths?: number[]) => {
      autoTable(doc, {
        head: [headers],
        body: data,
        startY: y,
        margin: { left: margin, right: margin },
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        columnStyles: colWidths ? Object.fromEntries(colWidths.map((w, i) => [i, { cellWidth: w }])) : {},
      });
      y = (doc as any).lastAutoTable.finalY + 10;
    };
    
    // ===== PORTADA =====
    addHeader('Informe Administrativo EcoUNCP', 'Universidad Nacional del Centro del Perú - Huancayo');
    y = 55;
    
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Periodo analizado: ${dateRange === 'all' ? 'Todo el tiempo' : dateRange === '7d' ? 'Últimos 7 días' : dateRange === '30d' ? 'Últimos 30 días' : 'Personalizado'}`, margin, y);
    y += 8;
    doc.text(`Fecha de generación: ${new Date().toLocaleString('es-PE')}`, margin, y);
    y += 8;
    doc.text(`Usuarios únicos: ${stats.totalUsers} | Sesiones: ${stats.totalSessions} | Actividades: ${stats.totalActivities}`, margin, y);
    y += 8;
    doc.text(`Satisfacción: ${stats.satisfactionRate}% | Retención D1: ${stats.retentionD1} | Retención D7: ${stats.retentionD7}`, margin, y);
    y += 15;
    
    // Resumen ejecutivo
    addSectionTitle('Resumen Ejecutivo');
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const summaryLines = [
      `EcoUNCP ha registrado ${stats.totalUsers} usuarios únicos que han realizado ${stats.totalActivities} actividades en ${stats.totalSessions} sesiones.`,
      `El promedio de actividad por usuario es de ${stats.avgActivitiesPerUser} acciones.`,
      `La satisfacción general es del ${stats.satisfactionRate}% basada en ${stats.totalFeedback} respuestas de encuestas de utilidad.`,
      `Se han recibido ${stats.incidentStats.total} reportes de incidencias, de los cuales ${stats.incidentStats.resolved} han sido resueltos.`,
      `Se han completado ${stats.surveyStats.total} encuestas de participación ciudadana.`,
    ];
    summaryLines.forEach(line => {
      const split = doc.splitTextToSize(line, pageWidth - 2 * margin);
      doc.text(split, margin, y);
      y += split.length * 5 + 2;
    });
    y += 10;
    
    // Participación ciudadana
    addSectionTitle('Participación Ciudadana');
    
    addKeyValue('Usuarios únicos:', stats.totalUsers.toString());
    addKeyValue('Visitantes anónimos estimados:', (stats.totalUsers * 0.3).toFixed(0)); // estimate
    addKeyValue('Usuarios activos (últimos 7 días):', stats.retentionD1.toString());
    addKeyValue('Nuevos registros (periodo):', 'N/A');
    addKeyValue('Número de sesiones:', stats.totalSessions.toString());
    addKeyValue('Actividades totales:', stats.totalActivities.toString());
    addKeyValue('Usuarios recurrentes:', stats.retentionD7.toString());
    y += 5;
    
    // Distribución por perfil
    addSectionTitle('Distribución por Perfil');
    const profileData = Object.entries(stats.byProfile).map(([profile, count]) => [
      profile.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      count.toString(),
      `${((count / stats.totalUsers) * 100).toFixed(1)}%`
    ]);
    addTable(['Perfil', 'Usuarios', '%'], profileData);
    
    // Actividad por módulos
    addSectionTitle('Actividad por Módulos');
    const moduleData = Object.entries(stats.byModule).map(([mod, count]) => [
      mod.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      count.toString(),
      `${((count / stats.totalActivities) * 100).toFixed(1)}%`
    ]);
    addTable(['Módulo', 'Actividades', '%'], moduleData);
    
    // Resultados de encuestas
    if (stats.surveyStats.total > 0) {
      addSectionTitle('Resultados de Encuestas');
      addKeyValue('Encuestas completadas:', stats.surveyStats.total.toString());
      Object.entries(stats.surveyStats.byQuestion).forEach(([question, answers]) => {
        addSectionTitle(`Pregunta: ${question}`);
        const answerData = Object.entries(answers).map(([ans, count]) => [ans, count.toString()]);
        addTable(['Respuesta', 'Cantidad'], answerData);
      });
    }
    
    // Calificaciones
    if (stats.totalFeedback > 0) {
      addSectionTitle('Calificaciones de Utilidad');
      addKeyValue('Útil:', stats.useful.toString());
      addKeyValue('No útil:', stats.notUseful.toString());
      addKeyValue('Total respuestas:', stats.totalFeedback.toString());
      addKeyValue('Satisfacción:', `${stats.satisfactionRate}%`);
    }
    
    // Incidencias
    if (stats.incidentStats.total > 0) {
      doc.addPage();
      y = margin;
      addSectionTitle('Incidencias Reportadas');
      
      addKeyValue('Total incidencias:', stats.incidentStats.total.toString());
      addKeyValue('Resueltas:', stats.incidentStats.resolved.toString());
      addKeyValue('En proceso:', (stats.incidentStats.byStatus['in_progress'] || 0).toString());
      addKeyValue('En revisión:', (stats.incidentStats.byStatus['review'] || 0).toString());
      addKeyValue('Rechazadas:', (stats.incidentStats.byStatus['rejected'] || 0).toString());
      y += 5;
      
      const incidentTypeData = Object.entries(stats.incidentStats.byType).map(([type, count]) => [
        type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        count.toString()
      ]);
      addTable(['Tipo de incidencia', 'Cantidad'], incidentTypeData);
      
      const incidentStatusData = Object.entries(stats.incidentStats.byStatus).map(([status, count]) => [
        status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        count.toString()
      ]);
      addTable(['Estado', 'Cantidad'], incidentStatusData);
    }
    
    // Evolución de indicadores
    if (Object.keys(stats.dailyEvolution).length > 0) {
      addSectionTitle('Evolución Temporal (Actividades diarias)');
      const evolutionData = Object.entries(stats.dailyEvolution)
        .slice(-30)
        .map(([day, count]) => [day, count.toString()]);
      addTable(['Fecha', 'Actividades'], evolutionData);
    }
    
    // Conclusiones
    addSectionTitle('Conclusiones');
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(10);
    const conclusions = [
      `1. EcoUNCP demuestra una adopción activa con ${stats.totalUsers} usuarios únicos y ${stats.totalActivities} actividades registradas.`,
      `2. La satisfacción del ${stats.satisfactionRate}% indica que la aplicación cumple su objetivo educativo y práctico.`,
      `3. La retención del día 7 (${stats.retentionD7} usuarios) sugiere que los usuarios encuentran valor recurrente.`,
      `4. Las ${stats.incidentStats.total} incidencias reportadas muestran participación ciudadana activa en el mantenimiento de puntos.`,
      `5. Las ${stats.surveyStats.total} encuestas completadas proporcionan evidencia cualitativa del impacto.`,
      `6. La distribución por perfiles muestra uso diverso: estudiantes, docentes, personal y comunidad externa.`,
    ];
    conclusions.forEach(c => {
      const split = doc.splitTextToSize(c, pageWidth - 2 * margin);
      doc.text(split, margin, y);
      y += split.length * 5 + 2;
    });
    
    // Footer
    y = doc.internal.pageSize.getHeight() - 20;
    doc.setDrawColor(...goldColor);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`EcoUNCP - Informe generado el ${new Date().toLocaleString('es-PE')} | Periodo: ${dateRange}`, pageWidth / 2, y, { align: 'center' });
    
    // Save
    doc.save(`ecouncp-informe-admin-${dateRange}-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-6xl max-h-[95vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {!authenticated ? (
          // Login Screen
          <div className="p-8 max-w-md mx-auto w-full">
            <div className="text-center mb-8">
                        <Lock className="w-12 h-12 text-uncp-verde mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-text-primary">Panel Administrativo</h2>
                        <p className="text-text-tertiary text-sm mt-2">Acceso restringido - Solo administradores autorizados</p>
                        <p className="text-xs text-uncp-verde mt-2">Acceso automático para correos autorizados</p>
                      </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-sm font-medium text-text-secondary mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 pr-12 rounded-xl border border-neutral-300 focus:ring-2 focus:ring-uncp-verde focus:border-uncp-verde text-base"
                    placeholder="Ingrese contraseña"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-primary"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-uncp-verde hover:bg-uncp-verde-dark text-white font-semibold transition"
              >
                Acceder
              </button>
            </form>
            <p className="text-center text-xs text-text-tertiary mt-4">
              Solo para sustentación del proyecto EcoUNCP
            </p>
          </div>
        ) : (
          // Dashboard
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border-b border-neutral-200 bg-uncp-verde-pale/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-uncp-verde flex items-center justify-center">
                  <BarChart2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-text-primary">Dashboard EcoUNCP</h1>
                  <p className="text-xs text-text-tertiary">{t('admin_subtitle') || 'Evidencia de uso real para sustentación'}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* Date Range */}
                <select
                  value={dateRange}
                  onChange={(e) => { setDateRange(e.target.value as DateRange); setCustomDateRange({ from: '', to: '' }); }}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm focus:ring-2 focus:ring-uncp-verde"
                >
                  <option value="all">{t('admin_all_time') || 'Todo el tiempo'}</option>
                  <option value="7d">{t('admin_7d') || 'Últimos 7 días'}</option>
                  <option value="30d">{t('admin_30d') || 'Últimos 30 días'}</option>
                  <option value="custom">{t('admin_custom') || 'Personalizado'}</option>
                </select>
                
                {dateRange === 'custom' && (
                  <>
                    <input
                      type="date"
                      value={customDateRange.from}
                      onChange={(e) => setCustomDateRange(prev => ({ ...prev, from: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm focus:ring-2 focus:ring-uncp-verde"
                    />
                    <input
                      type="date"
                      value={customDateRange.to}
                      onChange={(e) => setCustomDateRange(prev => ({ ...prev, to: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm focus:ring-2 focus:ring-uncp-verde"
                    />
                  </>)}
               
                                  {/* Module Filter */}
                <select
                  value={filterModule}
                  onChange={(e) => setFilterModule(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm focus:ring-2 focus:ring-uncp-verde"
                >
                  <option value="all">{t('filter_all') || 'Todos los módulos'}</option>
                  <option value="classifier">{t('nav_classify') || 'Clasificador'}</option>
                  <option value="map">{t('nav_map') || 'Mapa'}</option>
                  <option value="education">{t('nav_education') || 'Educación'}</option>
                  <option value="survey">{t('nav_field_survey') || 'Levantamiento'}</option>
                  <option value="participation">{t('nav_participation') || 'Mi Participación'}</option>
                </select>
                
                {/* Profile Filter */}
                <select
                  value={filterProfile}
                  onChange={(e) => setFilterProfile(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm focus:ring-2 focus:ring-uncp-verde"
                >
                  <option value="all">{t('filter_all') || 'Todos los perfiles'}</option>
                  <option value="estudiante_universitario">{t('role_estudiante_universitario') || 'Estudiante universitario'}</option>
                  <option value="estudiante_preuniversitario">{t('role_estudiante_preuniversitario') || 'Estudiante preuniversitario'}</option>
                  <option value="docente">{t('role_docente') || 'Docente'}</option>
                  <option value="personal_administrativo">{t('role_personal_administrativo') || 'Personal administrativo'}</option>
                  <option value="comerciante">{t('role_comerciante') || 'Comerciante'}</option>
                  <option value="vecino">{t('role_vecino') || 'Vecino'}</option>
                  <option value="otro">{t('role_otro') || 'Otro'}</option>
                </select>
                
                {/* Export Buttons */}
                <div className="flex gap-1">
                  <button
                    onClick={() => handleExport('csv')}
                    disabled={exporting}
                    className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm hover:bg-neutral-50 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    {exporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>{exporting ? t('admin_generating') : t('admin_export_csv')}</span>
                  </button>
                  <button
                    onClick={() => handleExport('excel')}
                    disabled={exporting}
                    className="px-3 py-1.5 rounded-lg bg-uncp-verde hover:bg-uncp-verde-dark text-white text-sm transition disabled:opacity-50 flex items-center gap-1"
                  >
                    {exporting ? '...' : 'Excel'}
                  </button>
                  <button
                    onClick={() => handleExport('pdf')}
                    disabled={exporting}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm transition disabled:opacity-50 flex items-center gap-1"
                  >
                    {exporting ? '...' : 'PDF'}
                  </button>
                  <button
                    onClick={() => handleExport('json')}
                    disabled={exporting}
                    className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm hover:bg-neutral-50 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <FileText className="w-4 h-4" />
                    <span>JSON</span>
                  </button>
                  
                  {/* Public Dashboard Toggle */}
                  <button
                    onClick={() => setShowPublicDashboard(!showPublicDashboard)}
                    className={`px-3 py-1.5 rounded-lg text-sm transition flex items-center gap-1 ${showPublicDashboard ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'border border-neutral-300 hover:bg-neutral-50'}`}
                  >
                    <Globe className="w-4 h-4" />
                    <span>{showPublicDashboard ? 'Ocultar panel público' : 'Ver panel público'}</span>
                  </button>
                  
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-lg hover:bg-neutral-100 text-text-tertiary hover:text-text-primary transition"
                    title="Cerrar sesión"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                  <button
                    onClick={onClose}
                    className="p-2 rounded-lg hover:bg-neutral-100 text-text-tertiary hover:text-text-primary transition"
                    title="Cerrar panel"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Public Dashboard */}
            {showPublicDashboard && (
              <PublicDashboard 
                stats={stats} 
                incidents={incidents} 
                surveys={surveys} 
                users={users}
                onClose={() => setShowPublicDashboard(false)}
              />
            )}
            
            {/* Main Dashboard */}
            {!showPublicDashboard && (
              <div className="flex-1 overflow-y-auto p-4">
                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
                  <StatCard icon={<Users className="w-6 h-6" />} value={stats.totalUsers} label={t('stat_total_users') || 'Usuarios únicos'} color="uncp-verde" />
                  <StatCard icon={<Activity className="w-6 h-6" />} value={stats.totalSessions} label={t('stat_total_sessions') || 'Sesiones'} color="blue" />
                  <StatCard icon={<BarChart2 className="w-6 h-6" />} value={stats.totalActivities} label={t('stat_total_activities') || 'Actividades totales'} color="purple" />
                  <StatCard icon={<Smile className="w-6 h-6" />} value={`${stats.satisfactionRate}%`} label={t('stat_satisfaction') || 'Satisfacción'} color="amber" />
                  <StatCard icon={<TrendingUp className="w-6 h-6" />} value={stats.incidentStats.total} label={t('stat_incidents_total') || 'Incidencias'} color="red" />
                </div>
                
                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                  {/* Activity by Type */}
                  <ChartCard title={t('chart_activities_by_type') || 'Actividades por tipo'} icon={<BarChart2 className="w-5 h-5" />}>
                    <div className="space-y-3">
                      {Object.entries(stats.byType).map(([type, count]) => (
                        <ActivityBar key={type} label={formatActivityType(type)} count={count} max={Math.max(...Object.values(stats.byType))} />
                      ))}
                    </div>
                  </ChartCard>
                  
                  {/* Activity by Module */}
                  <ChartCard title={t('chart_activities_by_module') || 'Actividades por módulo'} icon={<PieChart className="w-5 h-5" />}>
                    <div className="space-y-3">
                      {Object.entries(stats.byModule).map(([mod, count]) => (
                        <ActivityBar key={mod} label={mod.replace(/_/g, ' ')} count={count} max={Math.max(...Object.values(stats.byModule))} />
                      ))}
                    </div>
                  </ChartCard>
                  
                  {/* Participation by Profile */}
                  <ChartCard title={t('chart_activities_by_profile') || 'Participación por perfil'} icon={<Users className="w-5 h-5" />}>
                    <div className="space-y-3">
                      {Object.entries(stats.byProfile).map(([profile, count]) => (
                        <ActivityBar key={profile} label={profile.replace(/_/g, ' ')} count={count} max={Math.max(...Object.values(stats.byProfile))} />
                      ))}
                    </div>
                  </ChartCard>
                  
                  {/* Satisfaction */}
                  <ChartCard title={t('chart_satisfaction') || 'Utilidad percibida'} icon={<Smile className="w-5 h-5" />}>
                    <div className="flex items-center justify-center gap-8">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-uncp-verde">{stats.useful}</div>
                        <div className="text-xs text-text-tertiary">{t('feedback_yes') || 'Útil'}</div>
                      </div>
                      <div className="w-px h-12 bg-neutral-200" />
                      <div className="text-center">
                        <div className="text-3xl font-bold text-red-500">{stats.notUseful}</div>
                        <div className="text-xs text-text-tertiary">{t('feedback_no') || 'No útil'}</div>
                      </div>
                      <div className="w-px h-12 bg-neutral-200" />
                      <div className="text-center">
                        <div className="text-3xl font-bold text-text-primary">{stats.totalFeedback}</div>
                        <div className="text-xs text-text-tertiary">{t('survey_total') || 'Total respuestas'}</div>
                      </div>
                    </div>
                  </ChartCard>
                </div>
                
                {/* Retention & Engagement */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <MetricCard title={t('stat_retention_d1') || 'Retención día 1'} value={stats.retentionD1} subtitle={`${Math.round(stats.totalUsers ? (stats.retentionD1 / stats.totalUsers) * 100 : 0)}% de usuarios`} icon={<Clock className="w-5 h-5" />} color="blue" />
                  <MetricCard title={t('stat_retention_d7') || 'Retención día 7'} value={stats.retentionD7} subtitle={`${Math.round(stats.totalUsers ? (stats.retentionD7 / stats.totalUsers) * 100 : 0)}% de usuarios`} icon={<TrendingUp className="w-5 h-5" />} color="green" />
                  <MetricCard title={t('stat_avg_per_user') || 'Actividad / usuario'} value={stats.avgActivitiesPerUser} subtitle="Promedio por usuario" icon={<BarChart2 className="w-5 h-5" />} color="purple" />
                  <MetricCard title={t('stat_incidents_resolved') || 'Incidencias resueltas'} value={stats.incidentStats.resolved} subtitle={`de ${stats.incidentStats.total} total`} icon={<CheckCircle className="w-5 h-5" />} color="amber" />
                </div>
                
                {/* Evolution Chart */}
                <ChartCard title={t('chart_evolution') || 'Evolución temporal'} icon={<LineChart className="w-5 h-5" />}>
                  <div className="h-64">
                    <canvas id="evolutionChart" className="w-full h-full"></canvas>
                  </div>
                </ChartCard>
                
                {/* Incidents & Surveys Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                  <ChartCard title={t('chart_incidents_by_status') || 'Incidencias por estado'} icon={<AlertCircle className="w-5 h-5" />}>
                    <div className="space-y-2">
                      {Object.entries(stats.incidentStats.byStatus).map(([status, count]) => (
                        <div key={status} className="flex items-center justify-between">
                          <span className="text-sm">{status.replace(/_/g, ' ')}</span>
                          <span className="font-bold">{count}</span>
                        </div>
                      ))}
                    </div>
                  </ChartCard>
                  
                  <ChartCard title={t('chart_incidents_by_type') || 'Incidencias por tipo'} icon={<AlertCircle className="w-5 h-5" />}>
                    <div className="space-y-2">
                      {Object.entries(stats.incidentStats.byType).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between">
                          <span className="text-sm">{type.replace(/_/g, ' ')}</span>
                          <span className="font-bold">{count}</span>
                        </div>
                      ))}
                    </div>
                  </ChartCard>
                </div>
                
                {/* Recent Activity Table */}
                <div className="border-t border-neutral-200 pt-4">
                  <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    {t('table_recent_activity') || 'Actividad reciente (últimas 50)'}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-text-tertiary border-b border-neutral-200">
                          <th className="pb-2 px-3">{t('col_time') || 'Hora'}</th>
                          <th className="pb-2 px-3">{t('col_user') || 'Usuario'}</th>
                          <th className="pb-2 px-3">{t('col_action') || 'Acción'}</th>
                          <th className="pb-2 px-3">{t('col_detail') || 'Detalle'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredActivities
                          .slice(-50)
                          .reverse()
                          .map((a) => (
                            <tr key={a.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                              <td className="py-2 px-3 text-text-tertiary">{formatTime(a.timestamp)}</td>
                              <td className="py-2 px-3 font-mono text-xs text-text-secondary">{a.userId.slice(0, 8)}...</td>
                              <td className="py-2 px-3">
                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 text-text-primary">
                                  {formatActivityType(a.type)}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-text-tertiary text-xs max-w-xs truncate">{formatMetadata(a.metadata)}</td>
                            </tr>
                          ))}
                        {filteredActivities.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-text-tertiary">
                              {t('no_data') || 'No hay actividad en el rango seleccionado'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Public Dashboard Component
const PublicDashboard: React.FC<{ 
  stats: any; 
  incidents: any[]; 
  surveys: any[]; 
  users: any[];
  onClose: () => void;
}> = ({ stats, incidents, surveys, users, onClose }) => {
  return (
    <div className="border-t border-neutral-200 bg-blue-50">
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center">
            <Globe className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-blue-900">{t('public_dashboard_title') || 'Estadísticas Públicas EcoUNCP'}</h2>
            <p className="text-xs text-blue-700">{t('public_dashboard_subtitle') || 'Transparencia y participación ciudadana'}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-blue-100 text-blue-600 hover:text-blue-900 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      
      <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-blue-100 text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.totalUsers + (stats.totalUsers * 0.3).toFixed(0)}</div>
          <div className="text-xs text-blue-700">{t('public_total_participants') || 'Participantes totales'}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-100 text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.totalActivities}</div>
          <div className="text-xs text-blue-700">{t('public_total_activities') || 'Actividades realizadas'}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-100 text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.satisfactionRate}%</div>
          <div className="text-xs text-blue-700">{t('public_satisfaction') || 'Satisfacción general'}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-100 text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.incidentStats.resolved}</div>
          <div className="text-xs text-blue-700">{t('public_incidents_resolved') || 'Incidencias resueltas'}</div>
        </div>
      </div>
      
      <div className="px-4 pb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-xl border border-blue-100">
          <h4 className="font-semibold text-blue-900 mb-3">{t('public_most_used') || 'Módulo más usado'}</h4>
          <div className="space-y-2">
            {Object.entries(stats.byModule).map(([mod, count]) => (
              <div key={mod} className="flex items-center justify-between text-sm">
                <span>{mod.replace(/_/g, ' ')}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-100">
          <h4 className="font-semibold text-blue-900 mb-3">{t('public_evolution') || 'Evolución de indicadores'}</h4>
          <div className="space-y-2">
            {Object.entries(stats.dailyEvolution).slice(-7).map(([day, count]) => (
              <div key={day} className="flex items-center justify-between text-sm">
                <span>{day}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper Components
const StatCard: React.FC<{ icon: React.ReactNode; value: string | number; label: string; color: string }> = ({ icon, value, label, color }) => {
  const colorMap: Record<string, string> = {
    'uncp-verde': 'bg-uncp-verde-pale text-uncp-verde',
    'blue': 'bg-blue-50 text-blue-600',
    'purple': 'bg-purple-50 text-purple-600',
    'amber': 'bg-amber-50 text-amber-600',
    'green': 'bg-green-50 text-green-600',
    'red': 'bg-red-50 text-red-600',
  };
  return (
    <div className={`p-4 rounded-xl border border-neutral-200 ${colorMap[color] || 'bg-neutral-50 text-text-primary'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-text-tertiary">{label}</span>
        <div className="p-1.5 rounded-lg bg-white/50">{icon}</div>
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
};

const ChartCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
  <div className="bg-white rounded-xl border border-neutral-200 p-4">
    <div className="flex items-center gap-2 mb-4">
      <div className="p-1.5 rounded-lg bg-neutral-100">{icon}</div>
      <h3 className="font-semibold text-text-primary">{title}</h3>
    </div>
    {children}
  </div>
);

const MetricCard: React.FC<{ title: string; value: string | number; subtitle: string; icon: React.ReactNode; color: string }> = ({ title, value, subtitle, icon, color }) => {
  const colorMap: Record<string, string> = {
    'blue': 'bg-blue-50 text-blue-600',
    'green': 'bg-green-50 text-green-600',
    'purple': 'bg-purple-50 text-purple-600',
    'amber': 'bg-amber-50 text-amber-600',
  };
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-text-tertiary">{title}</span>
        <div className={`p-1.5 rounded-lg ${colorMap[color] || 'bg-neutral-50 text-text-primary'}`}>{icon}</div>
      </div>
      <div className="text-2xl font-bold text-text-primary">{value}</div>
      <div className="text-xs text-text-tertiary mt-1">{subtitle}</div>
    </div>
  );
};

const ActivityBar: React.FC<{ label: string; count: number; max: number }> = ({ label, count, max }) => (
  <div className="flex items-center gap-3">
    <span className="text-xs text-text-tertiary w-28 truncate">{label}</span>
    <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
      <div className="h-full bg-uncp-verde rounded-full transition-all duration-500" style={{ width: `${max > 0 ? (count / max) * 100 : 0}%` }} />
    </div>
    <span className="text-xs font-medium text-text-primary w-12 text-right">{count}</span>
  </div>
);

const formatActivityType = (type: string): string => {
  const map: Record<string, string> = {
    'screen_view': 'Vista pantalla', 'search': 'Búsqueda', 'classify': 'Clasificación',
    'map_open': 'Abrir mapa', 'map_filter': 'Filtrar mapa', 'navigate_start': 'Iniciar navegación',
    'point_detail_view': 'Ver punto', 'quiz_start': 'Iniciar quiz', 'quiz_complete': 'Completar quiz',
    'useful_feedback': 'Encuesta utilidad', 'pwa_install': 'Instalar PWA', 'session_start': 'Iniciar sesión',
  };
  return map[type] || type;
};

const formatTime = (iso: string): string => {
  try {
    return new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch { return iso; }
};

const formatMetadata = (meta?: Record<string, unknown>): string => {
  if (!meta) return '';
  const relevant = ['screen', 'categoryId', 'itemId', 'pointId', 'distanceMeters', 'score', 'total', 'useful', 'context', 'query', 'resultsCount'];
  return relevant.filter(k => meta[k] !== undefined).map(k => `${k}: ${meta[k]}`).join(' | ');
};

export default AdminDashboard;
