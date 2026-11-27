import React, { useState, useEffect, useMemo } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { useUserRegistry } from '../../hooks/useUserRegistry';
import { useCentralData } from '../../hooks/useCentralData';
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
  AlertCircle,
  Edit2,
  Trash2,
  MoreVertical,
  Star,
  MessageSquare,
  Search,
  Zap,
} from 'lucide-react';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const ADMIN_EMAILS = [
  'antoniopomafrankjefri@gmail.com',
  'castellanoslimaymantakahory@gmail.com',
];

const isAdminEmail = (email: string): boolean => {
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
};

type DateRange = 'all' | '7d' | '30d' | 'custom';
type ViewMode = 'overview' | 'users' | 'participations' | 'incidents' | 'feedback';

export const AdminPanel: React.FC<AdminPanelProps> = ({ isOpen, onClose }) => {
  const { t, language } = useI18n();
  const { profile, isRegistered, isAdmin: userIsAdmin } = useUserRegistry();
  const { 
    users, 
    participations, 
    incidents, 
    feedback, 
    activities,
    getStats,
    downloadCSV,
    checkAdminAccess,
    ADMIN_EMAILS: adminEmails,
  } = useCentralData();

  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [customDateRange, setCustomDateRange] = useState({ from: '', to: '' });
  const [exporting, setExporting] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({ key: 'createdAt', direction: 'desc' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Record<string, any>>({});

  // Verificar acceso admin
  const hasAdminAccess = userIsAdmin || isAdminEmail(profile?.email || '');

  // Cargar datos al autenticar
  useEffect(() => {
    if (authenticated) {
      // Los datos ya se cargan automáticamente via useCentralData
    }
  }, [authenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'ecouncp2026admin' || hasAdminAccess) {
      setAuthenticated(true);
      setPassword('');
      setError(null);
    } else {
      setError('Acceso denegado. Solo administradores autorizados.');
    }
  };

  const handleLogout = () => {
    setAuthenticated(false);
  };

  // Filtrar por rango de fechas
  const filterByDateRange = useCallback((items: any[], dateField: string = 'createdAt') => {
    if (dateRange === 'all') return items;
    
    const cutoff = new Date();
    if (dateRange === '7d') cutoff.setDate(cutoff.getDate() - 7);
    else if (dateRange === '30d') cutoff.setDate(cutoff.getDate() - 30);
    else if (dateRange === 'custom' && customDateRange.from) {
      const from = new Date(customDateRange.from);
      const to = customDateRange.to ? new Date(customDateRange.to) : new Date();
      to.setHours(23, 59, 59, 999);
      return items.filter(item => {
        const d = new Date(item[dateField]);
        return d >= from && d <= to;
      });
    }
    
    return items.filter(item => new Date(item[dateField]) >= cutoff);
  }, [dateRange, customDateRange]);

  // Filtrar por búsqueda
  const filterBySearch = useCallback((items: any[], searchFields: string[]) => {
    if (!searchQuery.trim()) return items;
    const query = searchQuery.toLowerCase();
    return items.filter(item => 
      searchFields.some(field => 
        item[field]?.toString().toLowerCase().includes(query)
      )
    );
  }, [searchQuery]);

  // Ordenar
  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const sortedItems = useMemo(() => {
    let items: any[] = [];
    let searchFields: string[] = [];
    let dateField = 'createdAt';

    switch (viewMode) {
      case 'users':
        items = users.filter(u => !u.isAnonymous);
        searchFields = ['firstName', 'lastName', 'email', 'role', 'institution'];
        dateField = 'registeredAt';
        break;
      case 'participations':
        items = participations;
        searchFields = ['firstName', 'lastName', 'email', 'comment', 'role', 'institution'];
        break;
      case 'incidents':
        items = incidents;
        searchFields = ['pointName', 'type', 'description', 'firstName', 'lastName', 'email'];
        break;
      case 'feedback':
        items = feedback;
        searchFields = ['firstName', 'lastName', 'email', 'comment', 'context'];
        break;
    }

    // Filtrar
    items = filterByDateRange(items, dateField);
    items = filterBySearch(items, searchFields);

    // Ordenar
    items.sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return items;
  }, [viewMode, users, participations, incidents, feedback, dateRange, customDateRange, searchQuery, sortConfig, filterByDateRange, filterBySearch]);

  // Estadísticas en tiempo real
  const stats = getStats();

  // Manejar edición inline
  const handleEdit = (item: any) => {
    setEditingId(item.id);
    setEditData({ ...item });
  };

  const handleSaveEdit = (itemId: string, field: string, value: any) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  const handleConfirmEdit = (itemId: string) => {
    // Aquí se podría implementar la actualización real
    // Por ahora solo cerramos la edición
    setEditingId(null);
    setEditData({});
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const formatDate = (iso: string): string => {
    try {
      return new Date(iso).toLocaleString('es-PE', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric',
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch { return iso; }
  };

  const getStatusColor = (status: string): string => {
    const colors: Record<string, string> = {
      pending: 'bg-blue-50 text-blue-700',
      review: 'bg-yellow-50 text-yellow-700',
      validated: 'bg-purple-50 text-purple-700',
      in_progress: 'bg-orange-50 text-orange-700',
      resolved: 'bg-green-50 text-green-700',
      rejected: 'bg-red-50 text-red-700',
      received: 'bg-blue-50 text-blue-700',
    };
    return colors[status] || 'bg-gray-50 text-gray-700';
  };

  const getStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      pending: 'Pendiente',
      review: 'En revisión',
      validated: 'Validado',
      in_progress: 'En proceso',
      resolved: 'Resuelto',
      rejected: 'Rechazado',
      received: 'Recibido',
    };
    return labels[status] || status;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-7xl max-h-[95vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {!authenticated ? (
          // Pantalla de Login
          <div className="p-8 max-w-md mx-auto w-full">
            <div className="text-center mb-8">
              <Lock className="w-12 h-12 text-uncp-verde mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-text-primary">Panel Administrativo EcoUNCP</h2>
              <p className="text-text-tertiary text-sm mt-2">Acceso restringido - Solo administradores autorizados</p>
              <p className="text-xs text-uncp-verde mt-2">Acceso automático para correos autorizados</p>
            </div>
            
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-sm font-medium text-text-secondary mb-1">
                  Contraseña de administrador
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
                Acceder al Panel
              </button>
            </form>
            
            <div className="mt-6 p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl text-xs text-uncp-verdeOscuro">
              <p className="font-medium mb-2">Correos autorizados (acceso automático):</p>
              <ul className="space-y-1">
                {adminEmails.map((email, i) => (
                  <li key={i} className="font-mono text-sm">{email}</li>
                ))}
              </ul>
              <p className="mt-2">O use la contraseña: <code className="bg-white px-1 rounded">ecouncp2026admin</code></p>
            </div>
          </div>
        ) : (
          // Panel Administrativo
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border-b border-neutral-200 bg-gradient-to-r from-uncp-verde to-uncp-verdeOscuro text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">Panel Administrativo EcoUNCP</h1>
                  <p className="text-xs opacity-90">Registros Generales - Gestión centralizada de datos</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* Buscador global */}
                <div className="relative hidden sm:block">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar en todos los registros..."
                    className="px-10 py-2 pl-10 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50 w-64"
                  />
                </div>
                
                {/* Filtro de fecha */}
                <select
                  value={dateRange}
                  onChange={(e) => { setDateRange(e.target.value as DateRange); setCustomDateRange({ from: '', to: '' }); }}
                  className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  <option value="all">Todo el tiempo</option>
                  <option value="7d">Últimos 7 días</option>
                  <option value="30d">Últimos 30 días</option>
                  <option value="custom">Personalizado</option>
                </select>
                
                {dateRange === 'custom' && (
                  <>
                    <input
                      type="date"
                      value={customDateRange.from}
                      onChange={(e) => setCustomDateRange(prev => ({ ...prev, from: e.target.value }))}
                      className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                    />
                    <input
                      type="date"
                      value={customDateRange.to}
                      onChange={(e) => setCustomDateRange(prev => ({ ...prev, to: e.target.value }))}
                      className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                    />
                  </>
                )}

                {/* Botones de exportación */}
                <div className="flex gap-1">
                  <button
                    onClick={() => downloadCSV('users')}
                    disabled={exporting}
                    className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm hover:bg-white/20 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    <span>Usuarios CSV</span>
                  </button>
                  <button
                    onClick={() => downloadCSV('participations')}
                    disabled={exporting}
                    className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm hover:bg-white/20 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    <span>Participaciones CSV</span>
                  </button>
                  <button
                    onClick={() => downloadCSV('incidents')}
                    disabled={exporting}
                    className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm hover:bg-white/20 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    <span>Incidencias CSV</span>
                  </button>
                  <button
                    onClick={() => downloadCSV('feedback')}
                    disabled={exporting}
                    className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm hover:bg-white/20 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    <span>Feedback CSV</span>
                  </button>
                </div>

                {/* Indicador tiempo real */}
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500/20 border border-green-500/30">
                  <Zap className="w-4 h-4 text-green-300 animate-pulse" />
                  <span className="text-xs text-green-200">Tiempo real</span>
                </div>

                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg hover:bg-white/10 transition"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-5 h-5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-white/10 transition"
                  title="Cerrar panel"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Navegación por pestañas */}
            <div className="flex border-b border-neutral-200 bg-neutral-50 overflow-x-auto">
              {[
                { id: 'overview', label: 'Resumen', icon: BarChart2 },
                { id: 'users', label: 'Usuarios', icon: Users },
                { id: 'participations', label: 'Participaciones', icon: UserCheck },
                { id: 'incidents', label: 'Incidencias', icon: AlertCircle },
                { id: 'feedback', label: 'Calificaciones', icon: Star },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setViewMode(tab.id as ViewMode)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
                    viewMode === tab.id
                      ? 'text-uncp-verde border-b-2 border-uncp-verde bg-white'
                      : 'text-text-tertiary hover:text-text-primary hover:bg-neutral-100'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  {viewMode === tab.id && sortedItems.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 text-xs bg-uncp-verde/10 text-uncp-verde rounded-full">
                      {sortedItems.length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Contenido */}
            <div className="flex-1 overflow-y-auto p-4">
              {viewMode === 'overview' && (
                <OverviewDashboard stats={stats} activities={activities} />
              )}
              {viewMode === 'users' && (
                <UsersTable 
                  items={sortedItems} 
                  editingId={editingId}
                  editData={editData}
                  onEdit={handleEdit}
                  onSave={handleConfirmEdit}
                  onCancel={handleCancelEdit}
                  onChange={handleSaveEdit}
                  formatDate={formatDate}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                />
              )}
              {viewMode === 'participations' && (
                <ParticipationsTable 
                  items={sortedItems} 
                  editingId={editingId}
                  editData={editData}
                  onEdit={handleEdit}
                  onSave={handleConfirmEdit}
                  onCancel={handleCancelEdit}
                  onChange={handleSaveEdit}
                  formatDate={formatDate}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                />
              )}
              {viewMode === 'incidents' && (
                <IncidentsTable 
                  items={sortedItems} 
                  editingId={editingId}
                  editData={editData}
                  onEdit={handleEdit}
                  onSave={handleConfirmEdit}
                  onCancel={handleCancelEdit}
                  onChange={handleSaveEdit}
                  formatDate={formatDate}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                  getStatusColor={getStatusColor}
                  getStatusLabel={getStatusLabel}
                />
              )}
              {viewMode === 'feedback' && (
                <FeedbackTable 
                  items={sortedItems} 
                  formatDate={formatDate}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================
// COMPONENTES DE VISTA
// ============================================

const OverviewDashboard: React.FC<{ 
  stats: any; 
  activities: any[];
}> = ({ stats, activities }) => {
  const { t } = useI18n();
  
  const recentActivity = activities.slice(-10).reverse();

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <StatCard icon={Users} value={stats.totalUsers} label="Usuarios Registrados" color="uncp-verde" />
        <StatCard icon={UserCheck} value={stats.totalParticipations} label="Participaciones" color="blue" />
        <StatCard icon={AlertCircle} value={stats.totalIncidents} label="Incidencias Reportadas" color="red" />
        <StatCard icon={Star} value={stats.avgRating} label="Promedio Calificación" color="amber" />
        <StatCard icon={MessageSquare} value={stats.totalFeedback} label="Feedback Recibido" color="purple" />
        <StatCard icon={Smile} value={`${stats.satisfactionRate}%`} label="Satisfacción" color="green" />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Actividad Reciente (últimos 10)" icon={Activity}>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {recentActivity.map((a, i) => (
              <div key={i} className="flex items-center gap-3 p-2 hover:bg-neutral-50 rounded-lg transition">
                <div className="w-8 h-8 rounded-full bg-uncp-verde/10 flex items-center justify-center flex-shrink-0">
                  <Activity className="w-4 h-4 text-uncp-verde" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{a.type}</p>
                  <p className="text-xs text-text-tertiary">{a.userId.slice(0, 8)}... · {new Date(a.timestamp).toLocaleString('es-PE')}</p>
                </div>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="text-center text-text-tertiary py-8">No hay actividad reciente</p>
            )}
          </div>
        </ChartCard>

        <ChartCard title="Distribución por Módulo" icon={PieChart}>
          <div className="space-y-3">
            {Object.entries(
              activities.reduce((acc, a) => {
                const mod = a.metadata?.screen || a.type;
                acc[mod] = (acc[mod] || 0) + 1;
                return acc;
              }, {} as Record<string, number>)
            ).map(([mod, count]) => (
              <ActivityBar key={mod} label={mod} count={count} max={Math.max(...Object.values(
                activities.reduce((acc, a) => {
                  const m = a.metadata?.screen || a.type;
                  acc[m] = (acc[m] || 0) + 1;
                  return acc;
                }, {} as Record<string, number>)
              ))} />
            ))}
          </div>
        </ChartCard>
      </div>

      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard title="Usuarios hoy" value={stats.totalUsers} icon={UserPlus} color="blue" />
        <MetricCard title="Nuevas participaciones" value={stats.totalParticipations} icon={UserCheck} color="green" />
        <MetricCard title="Nuevas incidencias" value={stats.totalIncidents} icon={AlertCircle} color="red" />
        <MetricCard title="Calificación promedio" value={stats.avgRating} icon={Star} color="amber" />
      </div>
    </div>
  );
};

const UsersTable: React.FC<{
  items: any[];
  editingId: string | null;
  editData: Record<string, any>;
  onEdit: (item: any) => void;
  onSave: (id: string) => void;
  onCancel: () => void;
  onChange: (id: string, field: string, value: any) => void;
  formatDate: (iso: string) => string;
  sortConfig: { key: string; direction: 'asc' | 'desc' };
  onSort: (key: string) => void;
}> = ({ items, editingId, editData, onEdit, onSave, onCancel, onChange, formatDate, sortConfig, onSort }) => {
  const { t } = useI18n();
  const [showCols, setShowCols] = useState<Record<string, boolean>>({
    firstName: true, lastName: true, email: true, role: true, 
    institution: true, registeredAt: true, lastActiveAt: true, isAdmin: true
  });

  const columns = [
    { key: 'firstName', label: 'Nombres' },
    { key: 'lastName', label: 'Apellidos' },
    { key: 'email', label: 'Correo' },
    { key: 'role', label: 'Perfil' },
    { key: 'institution', label: 'Facultad/Institución' },
    { key: 'registeredAt', label: 'Fecha Registro', render: (v: string) => formatDate(v) },
    { key: 'lastActiveAt', label: 'Último Acceso', render: (v: string) => formatDate(v) },
    { key: 'isAdmin', label: 'Admin', render: (v: boolean) => v ? '✅ Sí' : '❌ No' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Usuarios Registrados ({items.length})</h2>
        <div className="flex gap-2">
          <select
            value={showCols.firstName ? 'all' : 'minimal'}
            onChange={(e) => {
              const all = e.target.value === 'all';
              setShowCols(prev => Object.fromEntries(Object.keys(prev).map(k => [k, all])));
            }}
            className="px-3 py-1.5 border border-neutral-300 rounded-lg text-sm"
          >
            <option value="all">Todas las columnas</option>
            <option value="minimal">Solo esenciales</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-tertiary border-b border-neutral-200">
              {columns.map(col => (
                <th 
                  key={col.key} 
                  className="pb-2 px-3 cursor-pointer hover:text-uncp-verde"
                  onClick={() => onSort(col.key)}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {sortConfig.key === col.key && (
                      sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
              ))}
              <th className="pb-2 px-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                {columns.map(col => (
                  <td key={col.key} className="py-2 px-3">
                    {editingId === item.id ? (
                      <input
                        type={col.key === 'isAdmin' ? 'checkbox' : 'text'}
                        defaultChecked={item[col.key]}
                        defaultValue={item[col.key]}
                        onChange={(e) => onChange(item.id, col.key, col.key === 'isAdmin' ? e.target.checked : e.target.value)}
                        className="px-2 py-1 border border-uncp-verde rounded text-sm w-full"
                      />
                    ) : (
                      col.render ? col.render(item[col.key]) : item[col.key]
                    )}
                  </td>
                ))}
                <td className="py-2 px-3">
                  {editingId === item.id ? (
                    <div className="flex gap-1">
                      <button onClick={() => onSave(item.id)} className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600">Guardar</button>
                      <button onClick={onCancel} className="px-2 py-1 text-xs bg-gray-500 text-white rounded hover:bg-gray-600">Cancelar</button>
                    </div>
                  ) : (
                    <button onClick={() => onEdit(item)} className="px-2 py-1 text-xs bg-uncp-verde text-white rounded hover:bg-uncp-verdeOscuro">Editar</button>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-8 text-center text-text-tertiary">
                  No hay usuarios registrados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ParticipationsTable: React.FC<{
  items: any[];
  editingId: string | null;
  editData: Record<string, any>;
  onEdit: (item: any) => void;
  onSave: (id: string) => void;
  onCancel: () => void;
  onChange: (id: string, field: string, value: any) => void;
  formatDate: (iso: string) => string;
  sortConfig: { key: string; direction: 'asc' | 'desc' };
  onSort: (key: string) => void;
}> = ({ items, editingId, editData, onEdit, onSave, onCancel, onChange, formatDate, sortConfig, onSort }) => {
  const { t } = useI18n();

  const columns = [
    { key: 'firstName', label: 'Nombres' },
    { key: 'lastName', label: 'Apellidos' },
    { key: 'email', label: 'Correo' },
    { key: 'rating', label: 'Calificación', render: (v: number) => '⭐'.repeat(v) },
    { key: 'comment', label: 'Comentario', render: (v: string) => v?.slice(0, 50) + (v?.length > 50 ? '...' : '') },
    { key: 'role', label: 'Perfil' },
    { key: 'institution', label: 'Institución' },
    { key: 'createdAt', label: 'Fecha', render: (v: string) => formatDate(v) },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Participaciones ({items.length})</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-tertiary border-b border-neutral-200">
              {columns.map(col => (
                <th 
                  key={col.key} 
                  className="pb-2 px-3 cursor-pointer hover:text-uncp-verde"
                  onClick={() => onSort(col.key)}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {sortConfig.key === col.key && (
                      sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
              ))}
              <th className="pb-2 px-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                {columns.map(col => (
                  <td key={col.key} className="py-2 px-3">
                    {editingId === item.id ? (
                      <input
                        type="text"
                        defaultValue={item[col.key]}
                        onChange={(e) => onChange(item.id, col.key, e.target.value)}
                        className="px-2 py-1 border border-uncp-verde rounded text-sm w-full"
                      />
                    ) : (
                      col.render ? col.render(item[col.key]) : item[col.key]
                    )}
                  </td>
                ))}
                <td className="py-2 px-3">
                  {editingId === item.id ? (
                    <div className="flex gap-1">
                      <button onClick={() => onSave(item.id)} className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600">Guardar</button>
                      <button onClick={onCancel} className="px-2 py-1 text-xs bg-gray-500 text-white rounded hover:bg-gray-600">Cancelar</button>
                    </div>
                  ) : (
                    <button onClick={() => onEdit(item)} className="px-2 py-1 text-xs bg-uncp-verde text-white rounded hover:bg-uncp-verdeOscuro">Editar</button>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-8 text-center text-text-tertiary">
                  No hay participaciones registradas
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const IncidentsTable: React.FC<{
  items: any[];
  editingId: string | null;
  editData: Record<string, any>;
  onEdit: (item: any) => void;
  onSave: (id: string) => void;
  onCancel: () => void;
  onChange: (id: string, field: string, value: any) => void;
  formatDate: (iso: string) => string;
  sortConfig: { key: string; direction: 'asc' | 'desc' };
  onSort: (key: string) => void;
  getStatusColor: (status: string) => string;
  getStatusLabel: (status: string) => string;
}> = ({ items, editingId, editData, onEdit, onSave, onCancel, onChange, formatDate, sortConfig, onSort, getStatusColor, getStatusLabel }) => {
  const { t } = useI18n();

  const columns = [
    { key: 'pointName', label: 'Punto' },
    { key: 'type', label: 'Tipo' },
    { key: 'status', label: 'Estado', render: (v: string) => (
      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(v)}`}>{getStatusLabel(v)}</span>
    )},
    { key: 'description', label: 'Descripción', render: (v: string) => v?.slice(0, 60) + (v?.length > 60 ? '...' : '') },
    { key: 'firstName', label: 'Usuario', render: (v: string, item: any) => `${v || ''} ${item.lastName || ''}`.trim() || 'Anónimo' },
    { key: 'email', label: 'Correo' },
    { key: 'createdAt', label: 'Fecha', render: (v: string) => formatDate(v) },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Incidencias Reportadas ({items.length})</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-tertiary border-b border-neutral-200">
              {columns.map(col => (
                <th 
                  key={col.key} 
                  className="pb-2 px-3 cursor-pointer hover:text-uncp-verde"
                  onClick={() => onSort(col.key)}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {sortConfig.key === col.key && (
                      sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
              ))}
              <th className="pb-2 px-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                {columns.map(col => (
                  <td key={col.key} className="py-2 px-3">
                    {editingId === item.id ? (
                      col.key === 'status' ? (
                        <select
                          defaultValue={item[col.key]}
                          onChange={(e) => onChange(item.id, col.key, e.target.value)}
                          className="px-2 py-1 border border-uncp-verde rounded text-sm w-full"
                        >
                          <option value="pending">Pendiente</option>
                          <option value="review">En revisión</option>
                          <option value="in_progress">En proceso</option>
                          <option value="resolved">Resuelto</option>
                          <option value="rejected">Rechazado</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          defaultValue={item[col.key]}
                          onChange={(e) => onChange(item.id, col.key, e.target.value)}
                          className="px-2 py-1 border border-uncp-verde rounded text-sm w-full"
                        />
                      )
                    ) : (
                      col.render ? col.render(item[col.key], item) : item[col.key]
                    )}
                  </td>
                ))}
                <td className="py-2 px-3">
                  {editingId === item.id ? (
                    <div className="flex gap-1">
                      <button onClick={() => onSave(item.id)} className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600">Guardar</button>
                      <button onClick={onCancel} className="px-2 py-1 text-xs bg-gray-500 text-white rounded hover:bg-gray-600">Cancelar</button>
                    </div>
                  ) : (
                    <button onClick={() => onEdit(item)} className="px-2 py-1 text-xs bg-uncp-verde text-white rounded hover:bg-uncp-verdeOscuro">Editar</button>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-8 text-center text-text-tertiary">
                  No hay incidencias reportadas
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const FeedbackTable: React.FC<{
  items: any[];
  formatDate: (iso: string) => string;
  sortConfig: { key: string; direction: 'asc' | 'desc' };
  onSort: (key: string) => void;
}> = ({ items, formatDate, sortConfig, onSort }) => {
  const { t } = useI18n();

  const columns = [
    { key: 'firstName', label: 'Usuario', render: (v: string, item: any) => `${v || ''} ${item.lastName || ''}`.trim() || 'Anónimo' },
    { key: 'email', label: 'Correo' },
    { key: 'rating', label: 'Calificación', render: (v: number) => '⭐'.repeat(v) },
    { key: 'comment', label: 'Comentario', render: (v: string) => v?.slice(0, 60) + (v?.length > 60 ? '...' : '') },
    { key: 'context', label: 'Contexto/Módulo' },
    { key: 'createdAt', label: 'Fecha', render: (v: string) => formatDate(v) },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Calificaciones y Feedback ({items.length})</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-tertiary border-b border-neutral-200">
              {columns.map(col => (
                <th 
                  key={col.key} 
                  className="pb-2 px-3 cursor-pointer hover:text-uncp-verde"
                  onClick={() => onSort(col.key)}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {sortConfig.key === col.key && (
                      sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                {columns.map(col => (
                  <td key={col.key} className="py-2 px-3">
                    col.render ? col.render(item[col.key], item) : item[col.key]
                  </td>
                ))}
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="py-8 text-center text-text-tertiary">
                  No hay calificaciones registradas
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================
// COMPONENTES UI REUTILIZABLES
// ============================================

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

const MetricCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => {
  const colorMap: Record<string, string> = {
    'blue': 'bg-blue-50 text-blue-600',
    'green': 'bg-green-50 text-green-600',
    'purple': 'bg-purple-50 text-purple-600',
    'amber': 'bg-amber-50 text-amber-600',
    'red': 'bg-red-50 text-red-600',
  };
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-text-tertiary">{title}</span>
        <div className={`p-1.5 rounded-lg ${colorMap[color] || 'bg-neutral-50 text-text-primary'}`}>{icon}</div>
      </div>
      <div className="text-2xl font-bold text-text-primary">{value}</div>
    </div>
  );
};

const ActivityBar: React.FC<{ label: string; count: number; max: number }> = ({ label, count, max }) => (
  <div className="flex items-center gap-3">
    <span className="text-xs text-text-tertiary w-32 truncate">{label}</span>
    <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
      <div className="h-full bg-uncp-verde rounded-full transition-all duration-500" style={{ width: `${max > 0 ? (count / max) * 100 : 0}%` }} />
    </div>
    <span className="text-xs font-medium text-text-primary w-10 text-right">{count}</span>
  </div>
);

export default AdminPanel;