import { useState, useEffect, useCallback } from 'react';
import { X, Eye, EyeOff, User, Mail, Lock, Building2, UserCheck, Loader2, AlertCircle, CheckCircle, Mail as MailIcon } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';
import { useSupabaseAuth, UserRole } from '../../hooks/useSupabaseAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuthModal } from '../../context/AuthModalContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register';
  returnTo?: string | null;
}

export function AuthModal({ isOpen, onClose, defaultMode = 'login', returnTo }: AuthModalProps) {
  const { t, language } = useI18n();
  const { 
    registerUser, 
    loginUser, 
    isAuthenticating, 
    authError, 
  } = useSupabaseAuth();
  const { closeAuthModal } = useAuthModal();
  
  const [mode, setMode] = useState<'login' | 'register' | 'email-sent'>(defaultMode);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'estudiante_universitario' as UserRole,
    institution: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string>('');

  useEffect(() => {
    setMode(defaultMode);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'estudiante_universitario' as UserRole,
      institution: '',
    });
    setFieldErrors({});
    setRegisteredEmail('');
  }, [isOpen, defaultMode]);

  const validateField = useCallback((name: string, value: string): string => {
    switch (name) {
      case 'firstName':
        if (!value.trim()) return t('auth_error_firstName');
        return '';
      case 'lastName':
        if (!value.trim()) return t('auth_error_lastName');
        return '';
      case 'email':
        if (!value.trim()) return t('auth_error_email_required');
        if (!value.includes('@')) return t('auth_error_email_invalid');
        return '';
      case 'password':
        if (value.length < 8) return t('auth_error_password_short');
        return '';
      case 'confirmPassword':
        if (value !== formData.password) return t('auth_error_password_mismatch');
        return '';
      default:
        return '';
    }
  }, [formData.password, t]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear field error on change
    const error = validateField(name, value);
    setFieldErrors(prev => ({ ...prev, [name]: error }));
  }, [validateField]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields
    const errors: Record<string, string> = {};
    Object.keys(formData).forEach(key => {
      if (mode === 'register' || key === 'email' || key === 'password') {
        const error = validateField(key, formData[key as keyof typeof formData]);
        if (error) errors[key] = error;
      }
    });
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    
    setIsSubmitting(true);
    
    try {
          if (mode === 'register') {
            const result = await registerUser(
              formData.firstName,
              formData.lastName,
              formData.email,
              formData.password,
              formData.role,
              formData.institution
            );

            if (result.success) {
              setMode('email-sent');
              setRegisteredEmail(formData.email);
            } else if (result.error) {
              // Error ya fue seteado en registerUser via setAuthError
              // Pero por si acaso, lo mostramos aquí también
            }
          } else {
                      const result = await loginUser(formData.email, formData.password);

                      if (result.success) {
                        closeAuthModal();
                        if (returnTo) {
                          setTimeout(() => {
                            window.location.href = returnTo;
                          }, 100);
                        }
                      } else if (result.error) {
                        // Error ya fue seteado en loginUser via setAuthError
                      }
                    }
        } finally {
          setIsSubmitting(false);
        }
  };

  const switchMode = () => {
    setMode(prev => prev === 'login' ? 'register' : 'login');
    setFieldErrors({});
  };

  const resendConfirmation = async () => {
    if (!isSupabaseConfigured()) return;
    const { supabase } = await import('../../lib/supabase');
    if (!supabase) return;
    
    setIsSubmitting(true);
    try {
      await supabase.auth.resend({
        type: 'signup',
        email: registeredEmail,
      });
      // Show success message
    } catch (e) {
      console.error('Error resending confirmation:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const roles: { value: UserRole; label: string }[] = [
    { value: 'estudiante_universitario', label: t('role_estudiante_universitario') },
    { value: 'estudiante_preuniversitario', label: t('role_estudiante_preuniversitario') },
    { value: 'docente', label: t('role_docente') },
    { value: 'personal_administrativo', label: t('role_personal_administrativo') },
    { value: 'personal_limpieza', label: t('role_personal_limpieza') },
    { value: 'comerciante', label: t('role_comerciante') },
    { value: 'reciclador', label: t('role_reciclador') },
    { value: 'vecino', label: t('role_vecino') },
    { value: 'visitante', label: t('role_visitante') },
    { value: 'representante_institucional', label: t('role_representante_institucional') },
    { value: 'otro', label: t('role_otro') },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Close button */}
        <button
          onClick={() => { setMode(defaultMode); setRegisteredEmail(''); onClose(); }}
          disabled={isSubmitting}
          className="absolute top-4 right-4 z-10 p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50 transition-colors"
          aria-label={t('auth_close')}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6">
          {/* Header */}
          <div className="text-center mb-6">
            {mode === 'email-sent' ? (
              <>
                <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {t('auth_email_sent_title') || '¡Revisa tu correo!'}
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  {t('auth_email_sent_desc') || 'Hemos enviado un enlace de confirmación a'}
                </p>
                <p className="mt-1 text-sm font-medium text-gray-900">{{registeredEmail}}</p>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-gray-900">
                  {mode === 'login' ? t('auth_login_title') : t('auth_register_title')}
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  {mode === 'login' ? t('auth_login_subtitle') : t('auth_register_subtitle')}
                </p>
              </>
            )}
          </div>

          {/* Error message */}
          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-start gap-2" role="alert">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {mode === 'email-sent' && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
              <p className="font-medium mb-2">{t('auth_check_email_title') || 'Próximos pasos:'}</p>
              <ul className="space-y-1 text-xs">
                <li>• {t('auth_check_email_1') || 'Revisa tu bandeja de entrada (y spam)'}</li>
                <li>• {t('auth_check_email_2') || 'Haz clic en el enlace de confirmación'}</li>
                <li>• {t('auth_check_email_3') || 'Vuelve aquí e inicia sesión'}</li>
              </ul>
            </div>
          )}

          {/* Form */}
          {mode !== 'email-sent' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Register-only fields */}
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
                        {t('auth_firstName')} <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="text"
                          id="firstName"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleChange}
                          disabled={isSubmitting}
                          className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent ${fieldErrors.firstName ? 'border-red-300' : 'border-gray-300'}`}
                          placeholder={t('auth_firstName_placeholder')}
                          autoComplete="given-name"
                        />
                      </div>
                      {fieldErrors.firstName && <p className="mt-1 text-xs text-red-600">{fieldErrors.firstName}</p>}
                    </div>
                    <div>
                      <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
                        {t('auth_lastName')} <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="text"
                          id="lastName"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleChange}
                          disabled={isSubmitting}
                          className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent ${fieldErrors.lastName ? 'border-red-300' : 'border-gray-300'}`}
                          placeholder={t('auth_lastName_placeholder')}
                          autoComplete="family-name"
                        />
                      </div>
                      {fieldErrors.lastName && <p className="mt-1 text-xs text-red-600">{fieldErrors.lastName}</p>}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
                      {t('auth_role')} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <select
                        id="role"
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent appearance-none bg-white cursor-pointer"
                      >
                        {roles.map(r => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="institution" className="block text-sm font-medium text-gray-700 mb-1">
                      {t('auth_institution')} <span className="text-gray-400 text-sm">({t('auth_optional')})</span>
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        id="institution"
                        name="institution"
                        value={formData.institution}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent"
                        placeholder={t('auth_institution_placeholder')}
                        autoComplete="organization"
                      />
                    </div>
                  </div>
                </>
              )}
            
              {/* Email field - both modes */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth_email')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent ${fieldErrors.email ? 'border-red-300' : 'border-gray-300'}`}
                    placeholder={t('auth_email_placeholder')}
                    autoComplete="email"
                  />
                </div>
                {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
              </div>

              {/* Password field - both modes */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth_password')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={`w-full pl-10 pr-12 py-2.5 border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent ${fieldErrors.password ? 'border-red-300' : 'border-gray-300'}`}
                    placeholder={t('auth_password_placeholder')}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? t('auth_hide_password') : t('auth_show_password')}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {fieldErrors.password && <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>}
              </div>

              {/* Confirm password - register only */}
              {mode === 'register' && (
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                    {t('auth_confirmPassword')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirmPassword"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      disabled={isSubmitting}
                      className={`w-full pl-10 pr-12 py-2.5 border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent ${fieldErrors.confirmPassword ? 'border-red-300' : 'border-gray-300'}`}
                      placeholder={t('auth_confirmPassword_placeholder')}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      aria-label={showConfirmPassword ? t('auth_hide_password') : t('auth_show_password')}
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>}
                </div>
              )}

              {/* Submit button */}
              <button
                type="submit"
                disabled={isSubmitting || isAuthenticating}
                className="w-full py-3 bg-uncp-verdeOscuro text-white font-semibold rounded-lg hover:bg-uncp-verdeOscuro/90 focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {isSubmitting || isAuthenticating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {t('auth_submitting')}
                  </>
                ) : mode === 'login' ? (
                  t('auth_login_button')
                ) : (
                  t('auth_register_button')
                )}
              </button>
            </form>
          )}

          {/* Email sent actions */}
          {mode === 'email-sent' && (
            <div className="space-y-3">
              <button
                onClick={() => setMode('login')}
                className="w-full py-3 bg-uncp-verdeOscuro text-white font-semibold rounded-lg hover:bg-uncp-verdeOscuro/90 focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors flex items-center justify-center gap-2"
              >
                <MailIcon className="w-5 h-5" />
                {t('auth_go_login') || 'Ir a iniciar sesión'}
              </button>
              <button
                onClick={resendConfirmation}
                disabled={isSubmitting}
                className="w-full py-3 border-2 border-uncp-verdeOscuro text-uncp-verdeOscuro font-semibold rounded-lg hover:bg-uncp-verdeOscuro/5 focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Loader2 className={isSubmitting ? 'w-5 h-5 animate-spin' : 'w-5 h-5'} />
                {isSubmitting ? t('auth_resending') : t('auth_resend_confirmation')}
              </button>
            </div>
          )}

          {/* Switch mode */}
          {mode !== 'email-sent' && (
            <p className="mt-6 text-center text-sm text-gray-600">
              {mode === 'login' ? t('auth_noAccount') : t('auth_hasAccount')}
              <button
                onClick={switchMode}
                disabled={isSubmitting}
                className="ml-2 text-uncp-verde font-semibold hover:text-uncp-verdeOscuro disabled:opacity-50"
              >
                {mode === 'login' ? t('auth_register_link') : t('auth_login_link')}
              </button>
            </p>
          )}

          {/* Info note for register */}
          {mode === 'register' && (
            <div className="mt-4 p-3 bg-uncp-verde/10 border border-uncp-verde/20 rounded-lg text-sm text-uncp-verdeOscuro">
              <p className="font-medium">{t('auth_info_title')}</p>
              <ul className="mt-1 space-y-1 text-xs">
                <li>• {t('auth_info_voluntary')}</li>
                <li>• {t('auth_info_free')}</li>
                <li>• {t('auth_info_data')}</li>
                <li>• {t('auth_info_noDNI')}</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
