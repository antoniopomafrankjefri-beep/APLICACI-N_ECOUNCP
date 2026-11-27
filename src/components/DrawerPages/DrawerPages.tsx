import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useI18n } from '../../hooks/useI18n';
import { ArrowLeft, Sun, Moon, Monitor, Globe, Bell, Shield, HelpCircle, BookOpen, User, Bot, Settings, Info, ChevronDown, ChevronUp, Palette, Languages, Mail, Share2, FileText, AlertCircle, Target } from 'lucide-react';

interface DrawerPageProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const DrawerPage: React.FC<DrawerPageProps> = ({
  title,
  subtitle,
  icon,
  children,
}) => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    // Check if we came from the drawer
    const fromDrawer = sessionStorage.getItem('ecouncp_from_drawer');
    if (fromDrawer) {
      sessionStorage.removeItem('ecouncp_from_drawer');
      // Set flag to reopen drawer on home page
      sessionStorage.setItem('ecouncp_reopen_drawer', 'true');
      // Navigate to home
      navigate('/');
    } else {
      window.history.back();
    }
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
          {title}
        </h2>
        <div className="w-10" />
      </div>

      {subtitle && (
        <div className="mb-6 p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl text-center">
          <p className="text-sm text-gray-600">{subtitle}</p>
        </div>
      )}

      <div className="flex-1">
        {children}
      </div>
    </div>
  );
};

// Individual placeholder pages
export const ThemeSettingsPage: React.FC = () => {
  const { t, theme, setTheme } = useI18n();
  
  const themes = [
    { value: 'light', label: t('theme_light') || 'Claro', icon: <Sun className="w-5 h-5" /> },
    { value: 'dark', label: t('theme_dark') || 'Oscuro', icon: <Moon className="w-5 h-5" /> },
    { value: 'system', label: t('theme_system') || 'Sistema', icon: <Monitor className="w-5 h-5" /> },
  ];

  return (
    <DrawerPage
      title={t('drawer_theme') || 'Tema'}
      subtitle={t('theme_subtitle') || 'Elige cómo se ve la app'}
      icon={<Palette className="w-5 h-5" />}
    >
      <div className="space-y-3">
        {themes.map((themeOption) => (
          <button
            key={themeOption.value}
            onClick={() => setTheme(themeOption.value as 'light' | 'dark' | 'system')}
            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-colors ${
              theme === themeOption.value
                ? 'border-uncp-verde bg-uncp-verde/5'
                : 'border-neutral-200 hover:border-uncp-verde/50'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-uncp-verde/10 flex items-center justify-center text-uncp-verde">
              {themeOption.icon}
            </div>
            <span className="font-medium text-gray-900">{themeOption.label}</span>
            {theme === themeOption.value && (
              <svg className="ml-auto w-5 h-5 text-uncp-verde" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        ))}
      </div>
    </DrawerPage>
  );
};

export const LanguageSettingsPage: React.FC = () => {
  const { t, language, setLanguage } = useI18n();
  
  const languages = [
    { value: 'es', label: 'Español', flag: '🇪🇸' },
    { value: 'pt', label: 'Português', flag: '🇧🇷' },
    { value: 'en', label: 'English', flag: '🇺🇸' },
  ];

  return (
    <DrawerPage
      title={t('drawer_language') || 'Idioma'}
      subtitle={t('language_subtitle') || 'Selecciona tu idioma preferido'}
      icon={<Languages className="w-5 h-5" />}
    >
      <div className="space-y-3">
        {languages.map((lang) => (
          <button
            key={lang.value}
            onClick={() => setLanguage(lang.value as 'es' | 'pt' | 'en')}
            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-colors ${
              language === lang.value
                ? 'border-uncp-verde bg-uncp-verde/5'
                : 'border-neutral-200 hover:border-uncp-verde/50'
            }`}
          >
            <span className="text-2xl">{lang.flag}</span>
            <span className="font-medium text-gray-900">{lang.label}</span>
            {language === lang.value && (
              <svg className="ml-auto w-5 h-5 text-uncp-verde" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        ))}
      </div>
    </DrawerPage>
  );
};

export const NotificationsSettingsPage: React.FC = () => {
  const { t } = useI18n();
  const [notifications, setNotifications] = React.useState(true);
  const [emailNotifications, setEmailNotifications] = React.useState(false);
  const [pushNotifications, setPushNotifications] = React.useState(true);

  return (
    <DrawerPage
      title={t('drawer_notifications') || 'Notificaciones'}
      subtitle={t('notifications_subtitle') || 'Gestiona tus preferencias de notificación'}
      icon={<Bell className="w-5 h-5" />}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-uncp-verde/10 flex items-center justify-center text-uncp-verde">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{t('notifications_enabled') || 'Notificaciones activas'}</p>
              <p className="text-sm text-gray-500">{t('notifications_enabled_desc') || 'Recibe alertas y recordatorios'}</p>
            </div>
          </div>
          <button
            onClick={() => setNotifications(!notifications)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              notifications ? 'bg-uncp-verde' : 'bg-neutral-300'
            }`}
            role="switch"
            aria-checked={notifications}
          >
            <span
              className={`absolute top-1 transition-transform w-5 h-5 bg-white rounded-full shadow-md ${
                notifications ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{t('notifications_email') || 'Notificaciones por email'}</p>
              <p className="text-sm text-gray-500">{t('notifications_email_desc') || 'Recibe resúmenes y actualizaciones por correo'}</p>
            </div>
          </div>
          <button
            onClick={() => setEmailNotifications(!emailNotifications)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              emailNotifications ? 'bg-uncp-verde' : 'bg-neutral-300'
            }`}
            role="switch"
            aria-checked={emailNotifications}
          >
            <span
              className={`absolute top-1 transition-transform w-5 h-5 bg-white rounded-full shadow-md ${
                emailNotifications ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{t('notifications_push') || 'Notificaciones push'}</p>
              <p className="text-sm text-gray-500">{t('notifications_push_desc') || 'Alertas instantáneas en tu dispositivo'}</p>
            </div>
          </div>
          <button
            onClick={() => setPushNotifications(!pushNotifications)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              pushNotifications ? 'bg-uncp-verde' : 'bg-neutral-300'
            }`}
            role="switch"
            aria-checked={pushNotifications}
          >
            <span
              className={`absolute top-1 transition-transform w-5 h-5 bg-white rounded-full shadow-md ${
                pushNotifications ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
    </DrawerPage>
  );
};

export const PrivacySettingsPage: React.FC = () => {
  const { t } = useI18n();
  const [analytics, setAnalytics] = React.useState(true);
  const [locationTracking, setLocationTracking] = React.useState(true);
  const [dataSharing, setDataSharing] = React.useState(false);

  return (
    <DrawerPage
      title={t('drawer_privacy') || 'Privacidad y Datos'}
      subtitle={t('privacy_subtitle') || 'Controla cómo se usan tus datos'}
      icon={<Shield className="w-5 h-5" />}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-uncp-verde/10 flex items-center justify-center text-uncp-verde">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{t('privacy_analytics') || 'Análisis de uso'}</p>
              <p className="text-sm text-gray-500">{t('privacy_analytics_desc') || 'Ayuda a mejorar la app con datos anónimos'}</p>
            </div>
          </div>
          <button
            onClick={() => setAnalytics(!analytics)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              analytics ? 'bg-uncp-verde' : 'bg-neutral-300'
            }`}
            role="switch"
            aria-checked={analytics}
          >
            <span
              className={`absolute top-1 transition-transform w-5 h-5 bg-white rounded-full shadow-md ${
                analytics ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{t('privacy_location') || 'Ubicación'}</p>
              <p className="text-sm text-gray-500">{t('privacy_location_desc') || 'Permite encontrar puntos de acopio cercanos'}</p>
            </div>
          </div>
          <button
            onClick={() => setLocationTracking(!locationTracking)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              locationTracking ? 'bg-uncp-verde' : 'bg-neutral-300'
            }`}
            role="switch"
            aria-checked={locationTracking}
          >
            <span
              className={`absolute top-1 transition-transform w-5 h-5 bg-white rounded-full shadow-md ${
                locationTracking ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{t('privacy_sharing') || 'Compartir datos'}</p>
              <p className="text-sm text-gray-500">{t('privacy_sharing_desc') || 'Comparte datos anónimos para investigación'}</p>
            </div>
          </div>
          <button
            onClick={() => setDataSharing(!dataSharing)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              dataSharing ? 'bg-uncp-verde' : 'bg-neutral-300'
            }`}
            role="switch"
            aria-checked={dataSharing}
          >
            <span
              className={`absolute top-1 transition-transform w-5 h-5 bg-white rounded-full shadow-md ${
                dataSharing ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-xs text-yellow-800">
          <p className="font-medium mb-2 flex items-center gap-2">
            <Shield className="w-4 h-4" />
            {t('privacy_note_title') || 'Protección de datos:'}
          </p>
          <ul className="space-y-1 list-disc list-inside">
            <li>{t('privacy_note_1') || 'Datos anónimos y voluntarios'}</li>
            <li>{t('privacy_note_2') || 'Solo fines académicos y de mejora'}</li>
            <li>{t('privacy_note_3') || 'Puedes solicitar eliminación en cualquier momento'}</li>
          </ul>
        </div>
      </div>
    </DrawerPage>
  );
};

export const FAQPage: React.FC = () => {
  const { t } = useI18n();
  const [openFaq, setOpenFaq] = React.useState<string | null>(null);

  const faqs = [
    { q: t('faq_1_q') || '¿Cómo uso el clasificador?', a: t('faq_1_a') || 'Escribe el nombre del residuo en la barra de búsqueda y la app te dirá en qué contenedor va según la norma NTP 900.058:2019.' },
    { q: t('faq_2_q') || '¿Funciona sin internet?', a: t('faq_2_a') || 'Sí, EcoUNCP es una PWA offline-first. El mapa y el clasificador funcionan sin conexión.' },
    { q: t('faq_3_q') || '¿Cómo reporto un punto dañado?', a: t('faq_3_a') || 'En el mapa, toca un punto y usa el botón "Reportar incidencia". Puedes añadir foto y descripción.' },
    { q: t('faq_4_q') || '¿Mis datos están seguros?', a: t('faq_4_a') || 'Sí, tus datos son anónimos, se guardan solo en tu dispositivo y no se comparten con terceros.' },
    { q: t('faq_5_q') || '¿Cómo cambio de idioma?', a: t('faq_5_a') || 'Ve a Más > Configuración > Idioma y elige entre Español, Portugués e Inglés.' },
  ];

  return (
    <DrawerPage
      title={t('drawer_faq') || 'Preguntas Frecuentes'}
      subtitle={t('faq_subtitle') || 'Respuestas rápidas a dudas comunes'}
      icon={<HelpCircle className="w-5 h-5" />}
    >
      <div className="space-y-3">
        {faqs.map((faq, index) => (
          <div key={index} className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setOpenFaq(openFaq === faq.q ? null : faq.q)}
              className="w-full flex items-center justify-between p-4 text-left"
            >
              <span className="font-medium text-gray-900 pr-4">{faq.q}</span>
              <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform ${openFaq === faq.q ? 'rotate-180' : ''}`} />
            </button>
            {openFaq === faq.q && (
              <div className="px-4 pb-4 border-t border-neutral-200 animate-in slide-down duration-200">
                <p className="text-sm text-gray-600">{faq.a}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </DrawerPage>
  );
};

export const TutorialPage: React.FC = () => {
  const { t } = useI18n();
  const [step, setStep] = React.useState(0);

  const steps = [
    { title: t('tutorial_1_title') || 'Clasifica tus residuos', desc: t('tutorial_1_desc') || 'Busca cualquier residuo y te diremos en qué contenedor va según la norma NTP 900.058:2019.' },
    { title: t('tutorial_2_title') || 'Encuentra puntos cercanos', desc: t('tutorial_2_desc') || 'El mapa te muestra los 55+ puntos de acopio en el campus con navegación peatonal a Google Maps.' },
    { title: t('tutorial_3_title') || 'Aprende y gana puntos', desc: t('tutorial_3_desc') || 'Completa el quiz educativo y registra tu participación para ayudar a mejorar la app.' },
    { title: t('tutorial_4_title') || 'Reporta incidencias', desc: t('tutorial_4_desc') || 'Si ves un contenedor dañado o mal ubicado, repórtalo desde el mapa con foto y descripción.' },
  ];

  return (
    <DrawerPage
      title={t('drawer_tutorial') || 'Tutorial Interactivo'}
      subtitle={t('tutorial_subtitle') || 'Aprende a usar EcoUNCP paso a paso'}
      icon={<BookOpen className="w-5 h-5" />}
    >
      <div className="space-y-6">
        <div className="flex justify-center gap-2 mb-4">
          {steps.map((_, index) => (
            <div
              key={index}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                index === step ? 'bg-uncp-verde' : 'bg-neutral-300'
              }`}
            />
          ))}
        </div>

        <div className="text-center mb-6">
          <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-uncp-verde/10 flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-uncp-verde" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">{steps[step].title}</h3>
          <p className="text-gray-600 mt-2">{steps[step].desc}</p>
        </div>

        <div className="flex justify-center gap-4">
          <button
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            className="px-6 py-2.5 bg-white border-2 border-uncp-verdeOscuro text-uncp-verdeOscuro font-semibold rounded-xl hover:bg-uncp-verdeOscuro/5 disabled:opacity-50 transition-colors"
          >
            {t('back') || 'Anterior'}
          </button>
          <button
            onClick={() => setStep(Math.min(steps.length - 1, step + 1))}
            disabled={step === steps.length - 1}
            className="px-6 py-2.5 bg-uncp-verdeOscuro text-white font-semibold rounded-xl hover:bg-uncp-verde disabled:opacity-50 transition-colors"
          >
            {step === steps.length - 1 ? (t('finish') || 'Finalizar') : (t('next') || 'Siguiente')}
          </button>
        </div>
      </div>
    </DrawerPage>
  );
};

export const ContactPage: React.FC = () => {
  const { t } = useI18n();
  const [subject, setSubject] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [sent, setSent] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, this would send to a backend
    setSent(true);
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <DrawerPage
      title={t('drawer_contact') || 'Contactar Soporte'}
      subtitle={t('contact_subtitle') || 'Envíanos tus dudas, sugerencias o reportes'}
      icon={<Mail className="w-5 h-5" />}
    >
      {sent ? (
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-uncp-verde/10 flex items-center justify-center">
            <svg className="w-10 h-10 text-uncp-verde" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">{t('contact_sent_title') || '¡Mensaje enviado!'}</h3>
          <p className="text-gray-600 mb-6">{t('contact_sent_message') || 'Gracias por contactarnos. Te responderemos pronto.'}</p>
          <button
            onClick={() => setSent(false)}
            className="px-6 py-2.5 bg-uncp-verdeOscuro text-white font-semibold rounded-xl hover:bg-uncp-verde transition-colors"
          >
            {t('back_to_form') || 'Volver al formulario'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('contact_subject') || 'Asunto'}</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full pl-4 pr-10 py-3 border border-uncp-verdeOscuro rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent appearance-none bg-white cursor-pointer"
            >
              <option value="">{t('contact_subject_placeholder') || 'Selecciona un tema'}</option>
              <option value="bug">{t('contact_bug') || 'Error / Bug'}</option>
              <option value="suggestion">{t('contact_suggestion') || 'Sugerencia'}</option>
              <option value="question">{t('contact_question') || 'Pregunta general'}</option>
              <option value="other">{t('contact_other') || 'Otro'}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('contact_message') || 'Mensaje'}</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              className="w-full px-4 py-3 border border-uncp-verdeOscuro rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent resize-none"
              placeholder={t('contact_message_placeholder') || 'Describe tu duda o problema...'}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-uncp-verdeOscuro text-white font-semibold rounded-xl hover:bg-uncp-verde focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors"
          >
            {t('contact_send') || 'Enviar mensaje'}
          </button>
        </form>
      )}
    </DrawerPage>
  );
};

export const CreditsPage: React.FC = () => {
  const { t } = useI18n();

  return (
    <DrawerPage
      title={t('drawer_credits') || 'Créditos y Equipo'}
      subtitle={t('credits_subtitle') || 'Personas que hicieron posible EcoUNCP'}
      icon={<User className="w-5 h-5" />}
    >
      <div className="space-y-6">
        <div className="text-center">
          <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-uncp-verde/10 flex items-center justify-center">
            <Bot className="w-10 h-10 text-uncp-verde" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">EcoUNCP</h3>
          <p className="text-gray-600 mt-1">{t('credits_tagline') || 'Segregación inteligente de residuos para UNCP'}</p>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-neutral-50 rounded-xl">
            <h4 className="font-bold text-gray-900 mb-2">{t('credits_development') || 'Desarrollo'}</h4>
            <p className="text-sm text-gray-600">{t('credits_dev_names') || 'Equipo de Investigación FIQ-UNCP'}</p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-xl">
            <h4 className="font-bold text-gray-900 mb-2">{t('credits_design') || 'Diseño y UX'}</h4>
            <p className="text-sm text-gray-600">{t('credits_design_names') || 'Equipo EcoUNCP'}</p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-xl">
            <h4 className="font-bold text-gray-900 mb-2">{t('credits_data') || 'Datos y Normativa'}</h4>
            <p className="text-sm text-gray-600">{t('credits_data_names') || 'NTP 900.058:2019 - Norma Peruana de Gestión de Residuos'}</p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-xl">
            <h4 className="font-bold text-gray-900 mb-2">{t('credits_tech') || 'Tecnologías'}</h4>
            <p className="text-sm text-gray-600">React 19, TypeScript, Vite, Leaflet, Tailwind CSS, Workbox (PWA)</p>
          </div>
        </div>

        <div className="p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl text-center text-sm text-uncp-verdeOscuro">
          <p className="font-medium">{t('credits_university') || 'Universidad Nacional del Centro del Perú'}</p>
          <p>{t('credits_faculty') || 'Facultad de Ingeniería Química'}</p>
          <p className="mt-2">{t('credits_year') || '2024 - Proyecto Académico'}</p>
        </div>
      </div>
    </DrawerPage>
  );
};

export const VersionPage: React.FC = () => {
  const { t } = useI18n();

  return (
    <DrawerPage
      title={t('drawer_version') || 'Versión y Cambios'}
      subtitle={t('version_subtitle') || 'Historial de actualizaciones'}
      icon={<FileText className="w-5 h-5" />}
    >
      <div className="space-y-4">
        <div className="p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-uncp-verdeOscuro">v2.1.0</span>
            <span className="text-xs bg-uncp-verde text-white px-2 py-0.5 rounded">{t('version_latest') || 'Actual'}</span>
          </div>
          <p className="text-sm text-gray-600 mb-3">{t('version_210_desc') || 'Sistema de participación completo, EcoBot IA, panel admin, reportes de incidencias, configuración funcional'}</p>
          <div className="space-y-1 text-xs text-gray-500">
            <p>• {t('version_210_1') || 'Registro de participación con calificación 5 estrellas'}</p>
            <p>• {t('version_210_2') || 'EcoBot: Asistente IA ambiental conversacional'}</p>
            <p>• {t('version_210_3') || 'Panel admin con gráficos y exportación Excel/PDF'}</p>
            <p>• {t('version_210_4') || 'Reportes de incidencias con fotos'}</p>
            <p>• {t('version_210_5') || 'Configuración: Tema, Idioma, Notificaciones, Privacidad'}</p>
            <p>• {t('version_210_6') || 'Navegación con botón volver consistente'}</p>
          </div>
        </div>

        <div className="p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-gray-900">v2.0.0</span>
            <span className="text-xs text-gray-500">{t('version_200_date') || 'Oct 2024'}</span>
          </div>
          <div className="space-y-1 text-xs text-gray-500">
            <p>• {t('version_200_1') || '55 puntos de acopio verificados en campus UNCP'}</p>
            <p>• {t('version_200_2') || 'Clasificador NTP 900.058:2019 completo (7 categorías)'}</p>
            <p>• {t('version_200_3') || 'Mapa offline + navegación peatonal Google Maps'}</p>
            <p>• {t('version_200_4') || 'Quiz educativo gamificado'}</p>
            <p>• {t('version_200_5') || 'PWA instalable ES/PT/EN'}</p>
          </div>
        </div>

        <div className="p-4 bg-neutral-50 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-gray-900">v1.0.0</span>
            <span className="text-xs text-gray-500">{t('version_100_date') || 'Sep 2024'}</span>
          </div>
          <p className="text-xs text-gray-500">{t('version_100_desc') || 'Versión inicial: Clasificador básico + Mapa estático'}</p>
        </div>
      </div>
    </DrawerPage>
  );
};

export const SharePage: React.FC = () => {
  const { t } = useI18n();
  const [copied, setCopied] = React.useState(false);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'EcoUNCP',
          text: t('share_text') || 'Descarga EcoUNCP y ayuda a segregar residuos correctamente en UNCP',
          url: window.location.origin,
        });
      } catch (e) {
        // User cancelled
      }
    } else {
      navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <DrawerPage
      title={t('drawer_share') || 'Compartir App'}
      subtitle={t('share_subtitle') || 'Invita a otros a usar EcoUNCP'}
      icon={<Share2 className="w-5 h-5" />}
    >
      <div className="space-y-4 text-center">
        <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-uncp-verde/10 flex items-center justify-center">
          <Share2 className="w-10 h-10 text-uncp-verde" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">{t('share_title') || 'Comparte EcoUNCP'}</h3>
        <p className="text-gray-600">{t('share_description') || 'Ayuda a más personas a segregar correctamente sus residuos'}</p>

        <button
          onClick={handleShare}
          className="w-full py-3 bg-uncp-verdeOscuro text-white font-semibold rounded-xl hover:bg-uncp-verde focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors flex items-center justify-center gap-2 mx-auto max-w-xs"
        >
          <Share2 className="w-5 h-5" />
          {copied ? (t('share_copied') || '¡Enlace copiado!') : (t('share_button') || 'Compartir')}
        </button>

        <div className="p-4 bg-neutral-50 rounded-xl text-sm text-gray-600">
          <p>{t('share_link') || 'Enlace:'}</p>
          <p className="font-mono text-xs text-uncp-verde break-all mt-1">{window.location.origin}</p>
        </div>
      </div>
    </DrawerPage>
  );
};

export const LegalPage: React.FC = () => {
  const { t } = useI18n();

  return (
    <DrawerPage
      title={t('drawer_legal') || 'Términos y Privacidad'}
      subtitle={t('legal_subtitle') || 'Información legal y política de privacidad'}
      icon={<Shield className="w-5 h-5" />}
    >
      <div className="space-y-6 text-sm text-gray-600">
        <div>
          <h4 className="font-bold text-gray-900 mb-2">{t('legal_terms_title') || 'Términos de Uso'}</h4>
          <p>{t('legal_terms_text') || 'EcoUNCP es una aplicación académica sin fines de lucro desarrollada para la comunidad universitaria de UNCP. El uso es gratuito y voluntario.'}</p>
        </div>

        <div>
          <h4 className="font-bold text-gray-900 mb-2">{t('legal_privacy_title') || 'Política de Privacidad'}</h4>
          <p className="mb-2">{t('legal_privacy_1') || 'No recopilamos datos personales identificables sin tu consentimiento explícito.'}</p>
          <p className="mb-2">{t('legal_privacy_2') || 'Los datos de participación son anónimos y se usan solo para mejorar la app con fines académicos.'}</p>
          <p className="mb-2">{t('legal_privacy_3') || 'La ubicación se usa solo localmente para encontrar puntos cercanos y no se almacena en servidores.'}</p>
          <p>{t('legal_privacy_4') || 'Puedes solicitar la eliminación de tus datos en cualquier momento desde Configuración > Privacidad.'}</p>
        </div>

        <div>
          <h4 className="font-bold text-gray-900 mb-2">{t('legal_license_title') || 'Licencia'}</h4>
          <p>{t('legal_license_text') || 'Código abierto bajo licencia MIT. Datos de NTP 900.058:2019 son de dominio público.'}</p>
        </div>

        <div>
          <h4 className="font-bold text-gray-900 mb-2">{t('legal_contact_title') || 'Contacto Legal'}</h4>
          <p>{t('legal_contact_text') || 'Facultad de Ingeniería Química - UNCP\nJr. Huancavelica 355, Huancayo, Perú'}</p>
        </div>
      </div>
    </DrawerPage>
  );
};

export const GlossaryPage: React.FC = () => {
  const { t } = useI18n();

  const claves = [
    {
      icon: '🎯',
      titulo: t('clave_1_titulo') || 'La Regla de Oro: Separa en Origen',
      desc: t('clave_1_desc') || 'Si separas DESDE QUE GENERAS el residuo (en cocina, baño, oficina), el 90% se recicla. Si mezclas, casi nada se recupera.',
      impacto: t('clave_1_impacto') || '💡 Un hogar que separa en origen ahorra 500kg/año al relleno sanitario',
    },
    {
      icon: '💧',
      titulo: t('clave_2_titulo') || 'Regla del Enjuague Rápido',
      desc: t('clave_2_desc') || 'Enjuaga SOLO envases con residuos de comida/bebida (yogur, jugo, salsa). No necesitas lavar papel, cartón ni plásticos limpios.',
      impacto: t('clave_2_impacto') || '💡 Evita contaminar toneladas de reciclaje y malos olores en tu casa',
    },
    {
      icon: '📦',
      titulo: t('clave_3_titulo') || 'Aplasta y Compacta',
      desc: t('clave_3_desc') || 'Aplasta botellas plásticas, cajas de cartón, latas. Ocupan 80% menos espacio en tu tacho y en el camión recolector.',
      impacto: t('clave_3_impacto') || '💡 Un camión compactado recoge 3x más material = menos viajes = menos CO2',
    },
    {
      icon: '⚠️',
      titulo: t('clave_4_titulo') || 'Peligrosos: Nunca en la Basura Común',
      desc: t('clave_4_desc') || 'Pilas, baterías, medicamentos vencidos, aerosoles, pinturas → Punto Limpio / Punto de Acopio Peligrosos. Contaminan agua y suelo por siglos.',
      impacto: t('clave_4_impacto') || '💡 Una pila contamina 600,000 litros de agua = consumo de 1 persona por 5 años',
    },
    {
      icon: '🔄',
      titulo: t('clave_5_titulo') || 'Orgánicos = Compost, No Basura',
      desc: t('clave_5_desc') || 'Cáscaras, posos de café, restos de frutas/verduras → Compostera o punto orgánico. En bolsas negras generan metano (25x peor que CO2).',
      impacto: t('clave_5_impacto') || '💡 1kg orgánicos = 0.5kg compost = tierra fértil para 1m² de huerto',
    },
    {
      icon: '📱',
      titulo: t('clave_6_titulo') || '¿Dudas? Usa la App Antes de Tirar',
      desc: t('clave_6_desc') || 'Clasificador → escribe el residuo → te dice contenedor exacto + punto más cercano. Menos errores = más reciclaje real.',
      impacto: t('clave_6_impacto') || '💡 Usar el clasificador reduce errores en 70% = reciclaje real + limpio',
    },
  ];

  const testQuestions = [
    { item: 'Botella de agua vacía', answer: '🟦 Azul (Plásticos)' },
    { item: 'Caja de cereal', answer: '🟦 Azul (Papel/Cartón)' },
    { item: 'Pila gastada', answer: '🔴 Rojo (Peligrosos)' },
    { item: 'Cáscara de banana', answer: '🟤 Marrón (Orgánicos)' },
  ];

  return (
    <DrawerPage
      title={t('claves_titulo') || 'Claves para Reciclar Mejor'}
      subtitle={t('claves_subtitulo') || '6 acciones simples que cambian todo'}
      icon={<Target className="w-5 h-5" />}
    >
      <div className="space-y-3">
        <div className="mb-4 p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl">
          <p className="text-sm text-uncp-verdeOscuro text-center font-medium">
            {t('claves_intro') || 'No necesitas ser experto. Solo 6 hábitos simples cambian todo.'}
          </p>
        </div>

        <div className="space-y-3">
          {claves.map((clave, index) => (
            <div key={index} className="bg-white border border-neutral-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow duration-300">
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <span className="text-3xl">{clave.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-gray-900">{clave.titulo}</h4>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-uncp-verde/10 text-uncp-verde">
                        #{index + 1}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">{clave.desc}</p>
                    <p className="text-xs text-uncp-verde mt-2 font-medium">{clave.impacto}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bonus: Test rápido */}
        <div className="mt-6 p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl">
          <p className="text-sm font-bold text-uncp-verdeOscuro text-center mb-3">
            {t('claves_test_titulo') || '🧪 Test Rápido: ¿Sabes dónde va?'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {testQuestions.map((q, i) => (
              <div key={i} className="bg-white p-3 rounded-lg border border-neutral-200 text-center">
                <p className="text-sm font-medium text-gray-900">{q.item}</p>
                <p className="text-xs text-uncp-verde font-bold mt-1">{q.answer}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-center text-gray-500 mt-3">
            {t('claves_test_footer') || '¿Acertaste todas? ¡Usa el Clasificador para más!'}
          </p>
        </div>
      </div>
    </DrawerPage>
  );
};
export const TipsPage: React.FC = () => {
  const { t } = useI18n();

  const tips = [
    { title: t('tip_personal_1_title') || 'Separa en origen', desc: t('tip_personal_1_desc') || 'Ten contenedores separados en casa/cocina para no mezclar residuos.' },
    { title: t('tip_personal_2_title') || 'Lava antes de tirar', desc: t('tip_personal_2_desc') || 'Enjuaga envases de comida para evitar malos olores y contaminación.' },
    { title: t('tip_personal_3_title') || 'Aplasta y compacta', desc: t('tip_personal_3_desc') || 'Aplasta botellas y cajas para que ocupen menos espacio.' },
    { title: t('tip_personal_4_title') || 'Peligrosos aparte', desc: t('tip_personal_4_desc') || 'Nunca mezcles pilas, medicamentos o químicos con la basura común.' },
    { title: t('tip_personal_5_title') || 'Orgánicos a compost', desc: t('tip_personal_5_desc') || 'Si tienes jardín, haz compost con restos de frutas y verduras.' },
    { title: t('tip_personal_6_title') || 'Consulta la app', desc: t('tip_personal_6_desc') || '¿Dudas? Usa el clasificador o pregúntale a EcoBot.' },
  ];

  return (
    <DrawerPage
      title={t('drawer_personal_tips') || 'Tips Personalizados'}
      subtitle={t('tips_personal_subtitle') || 'Consejos para mejorar tu segregación'}
      icon={<Bot className="w-5 h-5" />}
    >
      <div className="space-y-3">
        {tips.map((tip, index) => (
          <div key={index} className="bg-white border border-neutral-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-uncp-verde/10 flex items-center justify-center text-uncp-verde flex-shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-gray-900">{tip.title}</h4>
                <p className="text-sm text-gray-600 mt-1">{tip.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </DrawerPage>
  );
};

// Chatbot page - placeholder for EcoBot
export const ChatbotPage: React.FC = () => {
  const { t } = useI18n();
  const [messages, setMessages] = React.useState<Array<{id: string, text: string, isUser: boolean}>>([
    { id: '1', text: t('chatbot_welcome') || '🐾 ¡Hola! Soy EcoBot, tu asistente ambiental. ¿En qué te ayudo hoy?', isUser: false }
  ]);
  const [input, setInput] = React.useState('');

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = { id: Date.now().toString(), text: input, isUser: true };
    setMessages(prev => [...prev, userMsg]);
    const userInput = input;
    setInput('');
    
    // Simple bot response
    setTimeout(() => {
      let response = t('chatbot_thinking') || 'Déjame pensar...';
      if (userInput.toLowerCase().includes('plástico') || userInput.toLowerCase().includes('plastic')) {
        response = t('chatbot_plastic') || '🐾 Los plásticos van en el contenedor BLANCO según NTP 900.058:2019. Incluye botellas, envases, bolsas y tapas. ¡Lávalos antes de tirar!';
      } else if (userInput.toLowerCase().includes('papel') || userInput.toLowerCase().includes('cartón')) {
        response = t('chatbot_paper') || '🐾 Papel y cartón van en el contenedor AZUL. Periódicos, cajas, cuadernos limpios. ¡Aplástalas para ahorrar espacio!';
      } else if (userInput.toLowerCase().includes('orgánico') || userInput.toLowerCase().includes('comida')) {
        response = t('chatbot_organic') || '🐾 Los orgánicos van en el contenedor MARRÓN. Restos de comida, cáscaras, posos de café. ¡Ideal para compost!';
      } else if (userInput.toLowerCase().includes('vidrio') || userInput.toLowerCase().includes('botella')) {
        response = t('chatbot_glass') || '🐾 El vidrio va en el contenedor VERDE. Botellas, frascos, vasos. NO cristales ni espejos.';
      } else if (userInput.toLowerCase().includes('metal') || userInput.toLowerCase().includes('lata')) {
        response = t('chatbot_metal') || '🐾 Los metales van en el contenedor AMARILLO. Latas de bebida, conservas, tapas metálicas.';
      } else if (userInput.toLowerCase().includes('peligroso') || userInput.toLowerCase().includes('pila') || userInput.toLowerCase().includes('batería')) {
        response = t('chatbot_hazardous') || '🐾 ¡Peligrosos al contenedor ROJO! Pilas, baterías, medicamentos, químicos, aerosoles. Nunca en la basura común.';
      } else if (userInput.toLowerCase().includes('punto') || userInput.toLowerCase().includes('dónde') || userInput.toLowerCase().includes('acopio')) {
        response = t('chatbot_points') || '🐾 Usa la pestaña "Mapa" para ver los 55+ puntos de acopio en el campus. ¡Tiene navegación a Google Maps!';
      } else {
        response = t('chatbot_generic') || '🐾 Puedo ayudarte a clasificar residuos, encontrar puntos de acopio o explicar la norma NTP 900.058:2019. ¿Qué necesitas?';
      }
      setMessages(prev => [...prev, { id: (Date.now()+1).toString(), text: response, isUser: false }]);
    }, 500);
  };

  return (
    <DrawerPage
      title={t('drawer_chatbot') || 'EcoBot - Asistente IA'}
      subtitle={t('chatbot_subtitle') || 'Tu asistente ambiental conversacional'}
      icon={<Bot className="w-5 h-5" />}
    >
      <div className="flex flex-col h-[60vh]">
        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-2">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] px-4 py-2.5 rounded-2xl ${
                  msg.isUser
                    ? 'bg-uncp-verdeOscuro text-white rounded-br-md'
                    : 'bg-neutral-100 text-gray-900 rounded-bl-md'
                }`}
              >
                <p className="text-sm">{msg.text}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('chatbot_placeholder') || 'Pregúntame sobre residuos...'}
            className="flex-1 px-4 py-2.5 border border-uncp-verdeOscuro rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde"
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-uncp-verdeOscuro text-white rounded-xl hover:bg-uncp-verde transition-colors"
            aria-label={t('chatbot_send') || 'Enviar'}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </DrawerPage>
  );
};