import React, { useState, useEffect } from 'react';
import { Search, MapPin, Database, Menu, X, BookOpen, User, ChevronDown, ChevronUp } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';
import { Link, useNavigate } from 'react-router-dom';

export type ActiveTab = 'classifier' | 'map' | 'survey' | 'more';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  filteredCategoryCount?: number;
  reopenDrawer?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  filteredCategoryCount,
  reopenDrawer,
}) => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [showMoreDrawer, setShowMoreDrawer] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
      aprender: true,
      participacion: true,
    });

  // Reopen drawer when navigating back from drawer pages
  React.useEffect(() => {
    if (reopenDrawer) {
      setShowMoreDrawer(true);
    }
  }, [reopenDrawer]);

  const mainTabs: { id: Exclude<ActiveTab, 'more'>; label: string; icon: React.ReactNode; path: string; badge?: number }[] = [
    {
      id: 'classifier',
      label: t('nav_classify'),
      icon: <Search className="w-5 h-5" />,
      path: '/clasificador',
    },
    {
      id: 'map',
      label: t('nav_map'),
      icon: <MapPin className="w-5 h-5" />,
      path: '/mapa',
    },
    {
      id: 'survey',
      label: t('nav_field_survey'),
      icon: <Database className="w-5 h-5" />,
      path: '/levantamiento',
    },
  ];

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const drawerSections = [
    {
      key: 'aprender',
      label: t('drawer_learn') || 'Aprender',
      icon: <BookOpen className="w-5 h-5" />,
      items: [
        { key: 'education', label: t('nav_education') || 'Guía y Quiz', path: '/educacion' },
      ],
    },
    {
      key: 'participacion',
      label: t('drawer_participation') || 'Mi Participación',
      icon: <User className="w-5 h-5" />,
      items: [
        { key: 'registro_participacion', label: t('drawer_registration') || 'Registro de Participación', path: '/registro-participacion' },
      ],
    },
  ];

  const handleTabClick = (tabId: ActiveTab) => {
    if (tabId === 'more') {
      setShowMoreDrawer(true);
      return;
    }
    onChangeTab(tabId);
    navigate(mainTabs.find(t => t.id === tabId)?.path || '/');
  };

  return (
    <>
      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200/90 shadow-xl safe-area-inset-bottom">
        <div className="max-w-md mx-auto grid grid-cols-4 px-2 py-1.5">
          {mainTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Link
                key={tab.id}
                to={tab.path}
                onClick={() => handleTabClick(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-200 text-[11px] font-semibold relative ${
                  isActive
                    ? 'text-uncp-verde font-bold bg-uncp-verde-pale shadow-sm'
                    : 'text-text-tertiary hover:text-text-primary hover:bg-neutral-100'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <div className="relative">
                  {tab.icon}
                  {tab.id === 'map' && filteredCategoryCount !== undefined && filteredCategoryCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-uncp-verde animate-pulse" />
                  )}
                </div>
                <span className="mt-1 tracking-tight leading-none truncate max-w-full">
                  {tab.label}
                </span>
              </Link>
            );
          })}
          {/* Más tab - Hamburger menu */}
          <button
            onClick={() => handleTabClick('more')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-200 text-[11px] font-semibold relative ${
              activeTab === 'more'
                ? 'text-uncp-verde font-bold bg-uncp-verde-pale shadow-sm'
                : 'text-text-tertiary hover:text-text-primary hover:bg-neutral-100'
            }`}
            aria-label={t('nav_more') || 'Más opciones'}
            aria-expanded={showMoreDrawer}
          >
            <div className="relative">
              <Menu className="w-5 h-5" />
            </div>
            <span className="mt-1 tracking-tight leading-none truncate max-w-full">
              {t('nav_more') || 'Más'}
            </span>
          </button>
        </div>
      </nav>

      {/* More Drawer - Slide in from right */}
      {showMoreDrawer && (
        <div className="fixed inset-0 z-50 animate-in fade-in duration-200" role="dialog" aria-label={t('nav_more') || 'Más opciones'}>
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setShowMoreDrawer(false)}
            aria-hidden="true"
          />
          
          {/* Drawer Panel */}
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 border-b border-neutral-200 bg-white sticky top-0 z-10">
              <h2 className="text-lg font-bold text-text-primary">
                {t('nav_more') || 'Más opciones'}
              </h2>
              <button
                onClick={() => setShowMoreDrawer(false)}
                className="p-2 rounded-lg hover:bg-neutral-100 text-text-tertiary hover:text-text-primary transition-colors"
                aria-label={t('close') || 'Cerrar'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {drawerSections.map((section) => (
                <div key={section.key} className="space-y-2">
                  <button
                    onClick={() => toggleSection(section.key)}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-neutral-50 hover:bg-neutral-100 transition-colors text-left"
                    aria-expanded={expandedSections[section.key]}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-uncp-verde/10 flex items-center justify-center text-uncp-verde">
                        {section.icon}
                      </div>
                      <span className="font-semibold text-text-primary">{section.label}</span>
                    </div>
                    <ChevronDown className={`w-5 h-5 text-text-tertiary transition-transform ${expandedSections[section.key] ? 'rotate-180' : ''}`} />
                  </button>

                  {expandedSections[section.key] && (
                                                        <div className="space-y-1 pl-12 animate-in slide-down duration-200">
                                                          {section.items.map((item) => (
                                                            <button
                                                              key={item.key}
                                                              onClick={() => {
                                                                console.log('Navigating to:', item.path);
                                                                navigate(item.path);
                                                                setShowMoreDrawer(false);
                                                                // Set a flag to show back button on the target page
                                                                try {
                                                                  sessionStorage.setItem('ecouncp_from_drawer', 'true');
                                                                } catch (e) {}
                                                              }}
                                                              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-neutral-50 transition-colors text-left"
                                                            >
                                                              <span className="text-sm font-medium text-text-secondary">{item.label}</span>
                                                            </button>
                                                          ))}
                                                        </div>
                                                      )}
                </div>
              ))}

              {/* User info at bottom if registered */}
              <div className="pt-4 border-t border-neutral-200">
                <p className="text-xs text-text-tertiary text-center mb-2">
                  {t('drawer_app_version') || 'EcoUNCP v2.0.0'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};