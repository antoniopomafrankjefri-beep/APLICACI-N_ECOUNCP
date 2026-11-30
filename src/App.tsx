import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
} from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import categoriesData from './data/categories.json';
import itemsData from './data/items.json';
import pointsData from './data/points.json';

import { WasteItem, Category, DisposalPoint } from './types';
import { OfflineIndicator } from './components/OfflineIndicator';
import { WasteClassifier } from './components/Classifier/WasteClassifier';
import { WasteDetail } from './components/Classifier/WasteDetail';
import { CampusMap } from './components/Map/CampusMap';
import { EnhancedNearestPointBanner } from './components/Recommendation/EnhancedNearestPointBanner';
import { EducationGuide } from './components/Education/EducationGuide';
import { SurveyExportModal } from './components/FieldSurvey/SurveyExportModal';
import { BottomNav, ActiveTab } from './components/Navigation/BottomNav';
import { WelcomeScreen } from './components/WelcomeScreen';
import { MiParticipacion } from './components/Participation/MiParticipacion';
import { RegistroParticipacion } from './components/Registration/RegistroParticipacion';
import { IncidentReportModal } from './components/Incident/IncidentReportModal';
import { MisReportes } from './components/Incident/MisReportes';
import { useGeolocation } from './hooks/useGeolocation';
import { useI18n } from './hooks/useI18n';
import { haversineDistance } from './utils/distance';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { TopControls } from './components/TopControls';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useSupabaseAuth } from './hooks/useSupabaseAuth';
import { useSupabaseData } from './hooks/useSupabaseData';
import { AuthModalProvider, useAuthModal } from './context/AuthModalContext';
import { AuthModal } from './components/Auth/AuthModal';
import { TallyModalProvider, useTallyModal } from './context/TallyModalContext';
import { TallyModal } from './components/Tally/TallyModal';

// Drawer pages
import {
  ThemeSettingsPage,
  LanguageSettingsPage,
  NotificationsSettingsPage,
  PrivacySettingsPage,
  FAQPage,
  TutorialPage,
  ContactPage,
  CreditsPage,
  VersionPage,
  SharePage,
  LegalPage,
  GlossaryPage,
  TipsPage,
  ChatbotPage,
} from './components/DrawerPages/DrawerPages';

// Inner component that uses AuthModal context
const MainApp: React.FC = () => {
  const { language, setLanguage, t } = useI18n();
  const { isOpen: authIsOpen, mode: authMode, closeAuthModal, returnTo } = useAuthModal();
  const { profile, isRegistered, isLoading: authLoading, loginUser } = useSupabaseAuth();
  const { incident: tallyIncident, participation: tallyParticipation } = useTallyModal();

  // User geolocation
  const {
    coords: userCoords,
    gpsStatus,
    requestGps,
    setManualReference,
  } = useGeolocation();

  // Typed data from JSON
  const categories: Category[] = categoriesData as Category[];
  const items: WasteItem[] = itemsData as WasteItem[];
  const points: DisposalPoint[] = pointsData as DisposalPoint[];

  // Welcome screen state
  const [showWelcome, setShowWelcome] = useState(true);

  // Navigation and filtering state
      const [activeTab, setActiveTab] = useState<ActiveTab>('classifier');
      const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
      const [showIncidentModal, setShowIncidentModal] = useState(false);
      const [incidentPointId, setIncidentPointId] = useState<string | null>(null);

      // Reopen drawer state
      const [reopenDrawer, setReopenDrawer] = useState(false);
    
      // Navigation after GPS flag
      const [navigateAfterGps, setNavigateAfterGps] = useState(false);

    // PWA Install state
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  // Handle PWA install click
  const handleInstallClick = useCallback(async () => {
    await install();
  }, [install]);

  // Check if welcome screen was already shown
  useEffect(() => {
    try {
      // Permitir reset via query param ?reset=true
      const params = new URLSearchParams(window.location.search);
      if (params.get('reset') === 'true') {
        sessionStorage.removeItem('ecouncp_welcome_shown');
        sessionStorage.removeItem('ecouncp_reopen_drawer');
        // Limpiar el query param para no repetir
        window.history.replaceState({}, '', window.location.pathname);
      }
      const hasSeenWelcome = sessionStorage.getItem('ecouncp_welcome_shown');
      if (hasSeenWelcome) {
        setShowWelcome(false);
      }
    } catch (error) {
      console.warn('No se pudo consultar sessionStorage:', error);
    }
  }, []);

  // Check if drawer should be reopened (from returning from drawer pages)
  useEffect(() => {
    try {
      const shouldReopen = sessionStorage.getItem('ecouncp_reopen_drawer');
      if (shouldReopen) {
        sessionStorage.removeItem('ecouncp_reopen_drawer');
        setReopenDrawer(true);
        // Auto-close after a short delay to let user interact
        setTimeout(() => setReopenDrawer(false), 5000);
      }
    } catch (error) {
      console.warn('No se pudo consultar sessionStorage:', error);
    }
  }, []);

  // Complete the welcome screen
    const handleWelcomeComplete = useCallback(() => {
      try {
        sessionStorage.setItem('ecouncp_welcome_shown', 'true');
      } catch (error) {
        console.warn('No se pudo guardar el estado de bienvenida:', error);
      }
      setShowWelcome(false);
    }, []);

    // Handle navigation after successful login
    useEffect(() => {
      if (returnTo && isRegistered && profile && !authLoading) {
        // Small delay to ensure state is settled
        setTimeout(() => {
          window.location.href = returnTo;
        }, 100);
      }
    }, [returnTo, isRegistered, profile, authLoading]);

    // Transition from classifier to map filtered by category
  const handleFindOnMap = useCallback(
    (categoryId: string) => {
      setSelectedCategoryId(categoryId);
      setActiveTab('map');
    },
    []
  );

  // Filter disposal points by selected category
  const eligiblePoints = useMemo(() => {
    if (!selectedCategoryId) {
      return points;
    }
    return points.filter((point) =>
      point.bins.some((bin) => bin.categoryId === selectedCategoryId)
    );
  }, [points, selectedCategoryId]);

  // Calculate the nearest disposal point - ONLY using real GPS coordinates
    const nearestPoint = useMemo(() => {
      // Solo calcular si tenemos coordenadas reales del usuario (GPS o referencia manual)
      if (eligiblePoints.length === 0 || !userCoords) {
        return null;
      }
      let closest: DisposalPoint = eligiblePoints[0];
      let minDistance = haversineDistance(
        userCoords.lat,
        userCoords.lng,
        closest.lat,
        closest.lng
      );
      for (let i = 1; i < eligiblePoints.length; i++) {
        const point = eligiblePoints[i];
        const distance = haversineDistance(
          userCoords.lat,
          userCoords.lng,
          point.lat,
          point.lng
        );
        if (distance < minDistance) {
          minDistance = distance;
          closest = point;
        }
      }
      return closest;
    }, [eligiblePoints, userCoords]);

      // Auto-navigate to nearest point in Google Maps after GPS is obtained
      useEffect(() => {
        if (navigateAfterGps && userCoords && nearestPoint && selectedCategoryId) {
          // Small delay to ensure state is settled
          setTimeout(() => {
            const url = `https://www.google.com/maps/dir/?api=1&destination=${nearestPoint.lat},${nearestPoint.lng}`;
            window.open(url, '_blank', 'noopener,noreferrer');
            setNavigateAfterGps(false);
          }, 300);
        }
      }, [navigateAfterGps, userCoords, nearestPoint, selectedCategoryId]);

      // Get the selected category object
  const activeCategoryObj = useMemo(() => {
    if (!selectedCategoryId) {
      return null;
    }
    return (
      categories.find((category) => category.id === selectedCategoryId) || null
    );
  }, [categories, selectedCategoryId]);

  // Guide character action handler
    const handleGuideAction = useCallback(
      (action: string, message?: string) => {
        console.log('[Guide] Action:', action, 'Message:', message);
      },
      []
    );

    // Request GPS and navigate to nearest point in Google Maps
    const handleRequestGpsAndNavigate = useCallback(() => {
      if (selectedCategoryId) {
        setNavigateAfterGps(true);
      }
      requestGps();
    }, [requestGps, selectedCategoryId]);

    // IMPORTANT: All Hooks are declared above this conditional.
  if (showWelcome) {
    return (
      <WelcomeScreen onComplete={handleWelcomeComplete} language={language} />
    );
  }

  // Main application with routing
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-bg-primary text-text-primary flex flex-col font-sans pb-20">
        {/* Offline alert banner */}
        <OfflineIndicator />
        {/* Main content */}
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-4 sm:py-6">
        <Routes>
          {/* Classifier tab - List view */}
                    <Route path="/clasificador" element={
                          <div className="space-y-4 animate-in fade-in duration-150">
                            {/* Top Controls - Only on Classifier main page, above banner, not sticky */}
                            <TopControls 
                              isOnline={isOnline}
                              language={language}
                              setLanguage={setLanguage}
                              t={t}
                              onInstallClick={handleInstallClick}
                              installPrompt={isInstallable && !isInstalled}
                            />

                            {/* Institutional Banner - Only on Classifier main page */}
                            <div className="relative rounded-2xl overflow-hidden shadow-lg">
                              <img
                                src="/images/banner-institucional.png"
                                alt="EcoUNCP - Banner Institucional Universidad Nacional del Centro del Peru"
                                className="w-full h-auto object-cover"
                              />
                            </div>
                            <div className="p-4 shadow-lg border border-[#D4A017]/30 bg-gradient-to-br from-[#0B5D3B] via-[#084C2E] to-[#1A1A1A] rounded-2xl">
                              <h2 className="text-lg font-black text-white tracking-tight">
                                {t('app_tagline')}
                              </h2>
                              <p className="mt-1 text-xs text-white/70 font-medium">
                                Busca cualquier residuo comun del campus para
                                ver su categoria, el color del contenedor segun
                                norma peruana y por que debe segregarse alli.
                              </p>
                            </div>
                            <WasteClassifier
                              items={items}
                              categories={categories}
                              onNavigateToMap={handleFindOnMap}
                            />
                          </div>
                        } />

          {/* Detail view - SIBLING route (not nested) */}
          <Route path="/clasificador/residuo/:itemId" element={
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="p-4 shadow-lg border border-[#D4A017]/30 bg-gradient-to-br from-[#0B5D3B] via-[#084C2E] to-[#1A1A1A] rounded-2xl">
                  <h2 className="text-lg font-black text-white tracking-tight">
                    {t('app_tagline')}
                  </h2>
                  <p className="mt-1 text-xs text-white/70 font-medium">
                    Busca cualquier residuo común del campus para
                    ver su categoría, el color del contenedor según
                    norma peruana y por qué debe segregarse allí.
                  </p>
                </div>
                <WasteDetail
                  items={items}
                  categories={categories}
                  onNavigateToMap={handleFindOnMap}
                />
              </div>
            } />

          {/* Map tab */}
          <Route path="/mapa" element={
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="p-4 shadow-lg border border-[#D4A017]/30 bg-gradient-to-br from-[#0B5D3B] via-[#084C2E] to-[#1A1A1A] rounded-2xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-black text-white tracking-tight">
                        {t('map_title')}
                      </h2>
                      <p className="mt-0.5 text-xs text-white/80 font-medium">
                        {t('map_subtitle')}
                      </p>
                    </div>
                    {selectedCategoryId && (
                      <button
                        onClick={() => setSelectedCategoryId(null)}
                        className="self-start sm:self-auto text-xs font-semibold text-white hover:text-[#D4A017] bg-white/10 px-2.5 py-1 rounded-lg border border-white/20"
                      >
                        Restablecer filtro (
                        {categories.find(
                          (category) => category.id === selectedCategoryId
                        )?.name[language] || selectedCategoryId}
                        ) ✕
                      </button>
                    )}
                  </div>
                </div>
                <EnhancedNearestPointBanner
                                                  nearestPoint={nearestPoint}
                                                  category={activeCategoryObj}
                                                  userCoords={userCoords}
                                                  language={language}
                                                  onOpenPoint={() => {}}
                                                  onSelectReferenceSpot={setManualReference}
                                                  onRequestGps={handleRequestGpsAndNavigate}
                                                  gpsStatus={gpsStatus}
                                                  eligiblePoints={eligiblePoints}
                                                  onGuideAction={handleGuideAction}
                                                />
                <CampusMap
                  points={points}
                  categories={categories}
                  selectedCategoryId={selectedCategoryId}
                  nearestPointId={nearestPoint ? nearestPoint.id : null}
                  userCoords={userCoords}
                  language={language}
                  onSelectCategoryFilter={setSelectedCategoryId}
                />
              </div>
            } />

          {/* Education tab */}
          <Route path="/educacion" element={
              <div className="animate-in fade-in duration-150">
                <EducationGuide categories={categories} language={language} />
              </div>
            } />

          {/* Survey tab */}
          <Route path="/levantamiento" element={
              <div className="animate-in fade-in duration-150">
                <SurveyExportModal />
              </div>
            } />

          {/* Mi Participación tab */}
          <Route path="/mi-participacion" element={
              <div className="animate-in fade-in duration-150">
                <MiParticipacion
                  onClose={() => {
                    try { sessionStorage.setItem('ecouncp_reopen_drawer', 'true'); } catch {}
                  }}
                />
              </div>
            } />

          {/* Registro Participación tab */}
          <Route path="/registro-participacion" element={
              <div className="animate-in fade-in duration-150">
                <RegistroParticipacion
                  onBack={() => {
                    try { sessionStorage.setItem('ecouncp_reopen_drawer', 'true'); } catch {}
                  }}
                  onClose={() => {
                    try { sessionStorage.setItem('ecouncp_reopen_drawer', 'true'); } catch {}
                  }}
                />
              </div>
            } />

          {/* Mis Reportes tab */}
          <Route path="/mis-reportes" element={
              <div className="animate-in fade-in duration-150">
                <MisReportes />
              </div>
                          } />

                        {/* Drawer placeholder pages - Configuración */}
          <Route path="/tema" element={
              <div className="animate-in fade-in duration-150">
                <ThemeSettingsPage />
              </div>
            } />
          <Route path="/idioma" element={
              <div className="animate-in fade-in duration-150">
                <LanguageSettingsPage />
              </div>
            } />
          <Route path="/notificaciones" element={
              <div className="animate-in fade-in duration-150">
                <NotificationsSettingsPage />
              </div>
            } />
          <Route path="/privacidad" element={
              <div className="animate-in fade-in duration-150">
                <PrivacySettingsPage />
              </div>
            } />

          {/* Drawer placeholder pages - Ayuda */}
          <Route path="/faq" element={
              <div className="animate-in fade-in duration-150">
                <FAQPage />
              </div>
            } />
          <Route path="/tutorial" element={
              <div className="animate-in fade-in duration-150">
                <TutorialPage />
              </div>
            } />
          <Route path="/contacto" element={
              <div className="animate-in fade-in duration-150">
                <ContactPage />
              </div>
            } />

          {/* Drawer placeholder pages - Asistente IA */}
          <Route path="/chatbot" element={
              <div className="animate-in fade-in duration-150">
                <ChatbotPage />
              </div>
            } />
          <Route path="/tips" element={
              <div className="animate-in fade-in duration-150">
                <TipsPage />
              </div>
            } />

          {/* Drawer placeholder pages - Aprender */}
          <Route path="/glosario" element={
              <div className="animate-in fade-in duration-150">
                <GlossaryPage />
              </div>
            } />

          {/* Drawer placeholder pages - Sobre la App */}
          <Route path="/creditos" element={
              <div className="animate-in fade-in duration-150">
                <CreditsPage />
              </div>
            } />
          <Route path="/version" element={
              <div className="animate-in fade-in duration-150">
                <VersionPage />
              </div>
            } />
          <Route path="/compartir" element={
              <div className="animate-in fade-in duration-150">
                <SharePage />
              </div>
            } />
          <Route path="/legal" element={
              <div className="animate-in fade-in duration-150">
                <LegalPage />
              </div>
            } />

          {/* Redirect root to clasificador */}
          <Route index element={<Navigate to="/clasificador" replace />} />
        </Routes>
        </main>
        {/* Bottom navigation */}
        <BottomNav
          activeTab={activeTab}
          onChangeTab={(tab) => {
                      const routes: Partial<Record<ActiveTab, string>> = {
                        classifier: '/clasificador',
                        map: '/mapa',
                        survey: '/levantamiento',
                      };
                      if (routes[tab]) {
                        setActiveTab(tab);
                      }
                    }}
          reopenDrawer={reopenDrawer}
          filteredCategoryCount={selectedCategoryId ? eligiblePoints.length : undefined}
        />
        {/* Incident Report Modal */}
        <IncidentReportModal
          isOpen={showIncidentModal}
          onClose={() => setShowIncidentModal(false)}
          points={points.map(p => ({ id: p.id, name: p.name, code: p.code }))}
          defaultPointId={incidentPointId}
        />
        {/* Global Auth Modal */}
                <AuthModal
                  isOpen={authIsOpen}
                  onClose={closeAuthModal}
                  defaultMode={authMode}
                />
                {/* Tally Incident Modal - uses context state */}
                        <TallyModal
                          isOpen={tallyIncident.isOpen}
                          onClose={tallyIncident.close}
                          tallyUrl="https://tally.so/r/q5VQD2"
                          title="Reportar Incidencia"
                          prefillParams={tallyIncident.pointCode && tallyIncident.pointName ? { 'punto_codigo': tallyIncident.pointCode, 'punto_nombre': tallyIncident.pointName } : {}}
                        />
                        {/* Tally Participation Modal - uses context state */}
                        <TallyModal
                          isOpen={tallyParticipation.isOpen}
                          onClose={tallyParticipation.close}
                          tallyUrl="https://tally.so/r/yXYAXB"
                          title="Registro de Participación"
                        />
              </div>
    </BrowserRouter>
  );
};

// Root component with AuthModalProvider
export default function App() {
  return (
    <AuthModalProvider>
      <TallyModalProvider>
        <MainApp />
      </TallyModalProvider>
    </AuthModalProvider>
  );
}
