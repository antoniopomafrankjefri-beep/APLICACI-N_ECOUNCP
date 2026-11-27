import React, { useState, useEffect } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { useUserRegistry } from '../../hooks/useUserRegistry';
import { useCentralData } from '../../hooks/useCentralData';
import { Star, Send, X, CheckCircle, Loader2, User, Mail, Building2, Award, MessageSquare, ArrowLeft, PawPrint, Edit2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function RegistroParticipacion({ onClose, onBack }: { onClose?: () => void; onBack?: () => void }) {
  const { t, language } = useI18n();
  const { isRegistered, getUserId, getAnonId, profile } = useUserRegistry();
  const { addParticipation, updateParticipation, getParticipationsByUser } = useCentralData();
  const navigate = useNavigate();

  const [step, setStep] = useState<'form' | 'success' | 'already_registered' | 'checking'>('checking');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    role: 'estudiante_universitario',
    institution: '',
    rating: 0,
    comment: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showRatingStars, setShowRatingStars] = useState(true);
  const [existingParticipation, setExistingParticipation] = useState<any | null>(null);
  const hasCheckedExistingRef = React.useRef(false);

      const roles = [
        { value: 'estudiante_universitario', label: t('role_estudiante_universitario') || 'Estudiante universitario' },
        { value: 'estudiante_preuniversitario', label: t('role_estudiante_preuniversitario') || 'Estudiante preuniversitario' },
        { value: 'docente', label: t('role_docente') || 'Docente' },
        { value: 'personal_administrativo', label: t('role_personal_administrativo') || 'Personal administrativo' },
        { value: 'personal_limpieza', label: t('role_personal_limpieza') || 'Personal de limpieza' },
        { value: 'comerciante', label: t('role_comerciante') || 'Comerciante' },
        { value: 'reciclador', label: t('role_reciclador') || 'Reciclador' },
        { value: 'vecino', label: t('role_vecino') || 'Vecino / Residente' },
        { value: 'visitante', label: t('role_visitante') || 'Visitante' },
        { value: 'representante_institucional', label: t('role_representante_institucional') || 'Representante institucional' },
        { value: 'otro', label: t('role_otro') || 'Otro' },
      ];

      // Check if user already registered on mount
      useEffect(() => {
      if (hasCheckedExistingRef.current) return;

      const checkExisting = async () => {
        const userId = isRegistered ? getUserId() : getAnonId();
        if (!userId) {
          setStep('form');
          return;
        }

        try {
          const participations = getParticipationsByUser(userId);
          if (participations.length > 0) {
            // Sort by date, most recent first
            participations.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            setExistingParticipation(participations[0]);
            setStep('already_registered');
          } else {
            setStep('form');
          }
        } catch (e) {
          console.warn('Error checking existing participation:', e);
          setStep('form');
        } finally {
          hasCheckedExistingRef.current = true;
        }
      };

      checkExisting();
    }, [isRegistered, getUserId, getAnonId, getParticipationsByUser]);

  const handleUpdateRegistration = () => {
      // Allow updating - prefill form with existing data
      if (existingParticipation) {
        setFormData({
          firstName: existingParticipation.firstName,
          lastName: existingParticipation.lastName,
          email: existingParticipation.email,
          role: existingParticipation.role,
          institution: existingParticipation.institution || '',
          rating: existingParticipation.rating,
          comment: existingParticipation.comment || '',
        });
        setStep('form');
      } else if (isRegistered && profile) {
        // Prefill with profile data for registered users
        setFormData(prev => ({
          ...prev,
          firstName: profile.firstName,
          lastName: profile.lastName,
          email: profile.email,
          role: profile.role,
          institution: profile.institution || '',
        }));
        setStep('form');
      }
    };

  const validateField = (name: string, value: string): string => {
    switch (name) {
      case 'firstName':
        if (!value.trim()) return t('auth_error_firstName') || 'Nombres obligatorios';
        return '';
      case 'lastName':
        if (!value.trim()) return t('auth_error_lastName') || 'Apellidos obligatorios';
        return '';
      case 'email':
        if (!value.trim()) return t('auth_error_email_required') || 'Email obligatorio';
        if (!value.includes('@')) return t('auth_error_email_invalid') || 'Email inválido';
        return '';
      case 'rating':
        if (value === 0) return t('rating_required') || 'Selecciona una calificación';
        return '';
      default:
        return '';
    }
  };

  const handleChange = (name: string, value: any) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    const error = validateField(name, String(value));
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  const handleRatingChange = (rating: number) => {
    setFormData(prev => ({ ...prev, rating }));
    setErrors(prev => ({ ...prev, rating: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();

      // Validate
      const newErrors: Record<string, string> = {};
      Object.keys(formData).forEach(key => {
        if (key === 'rating') {
          if (formData.rating === 0) newErrors.rating = t('rating_required') || 'Selecciona una calificación';
        } else if (['firstName', 'lastName', 'email'].includes(key)) {
          const error = validateField(key, formData[key as keyof typeof formData]);
          if (error) newErrors[key] = error;
        }
      });

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }

      setSubmitting(true);

      try {
        const userId = isRegistered ? getUserId() : getAnonId();
        const now = new Date().toISOString();

        const participationData = {
          userId,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim().toLowerCase(),
          role: formData.role,
          institution: formData.institution?.trim() || undefined,
          rating: formData.rating,
          comment: formData.comment.trim() || undefined,
          createdAt: now,
          isRegistered,
        };

        if (existingParticipation) {
          // Update existing
          updateParticipation(existingParticipation.id, {
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            email: formData.email.trim().toLowerCase(),
            role: formData.role,
            institution: formData.institution?.trim() || undefined,
            rating: formData.rating,
            comment: formData.comment.trim() || undefined,
          });
        } else {
          // Add new
          addParticipation(participationData);
        }

        // Track activity
        try {
          const acts = localStorage.getItem('ecouncp_activities');
          const existingActs = acts ? JSON.parse(acts) : [];
          existingActs.push({
            id: crypto.randomUUID(),
            userId,
            type: existingParticipation ? 'user_registration_update' : 'user_registration',
            timestamp: now,
            metadata: { rating: formData.rating, role: formData.role },
          });
          localStorage.setItem('ecouncp_activities', JSON.stringify(existingActs.slice(-10000)));
        } catch (e) {
          console.warn('Error tracking registration:', e);
        }

        setExistingParticipation({ ...participationData, id: existingParticipation?.id || crypto.randomUUID() });
        setStep('success');
      } catch (e) {
        console.error('Error submitting registration:', e);
        alert(t('registration_error') || 'Error al guardar. Intenta de nuevo.');
      } finally {
        setSubmitting(false);
      }
    };

  const handleBack = () => {
    if (step === 'success' || step === 'already_registered') {
      setStep('form');
    } else {
      // Set flag to reopen drawer when returning to home
      try {
        sessionStorage.setItem('ecouncp_reopen_drawer', 'true');
      } catch {}
      // Navigate to home to reopen drawer
      navigate('/');
      // Also call callbacks for compatibility
      if (onBack) onBack();
      if (onClose) onClose();
    }
  };

  const handleUpdateClick = () => {
    handleUpdateRegistration();
  };

  // Shared styles
  const cardStyle = "bg-white border-2 border-uncp-verdeOscuro rounded-2xl shadow-xl max-w-md mx-auto";
  const cardContent = "p-6";
  const inputStyle = (hasError: boolean) => `w-full pl-10 pr-4 py-3 border rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent ${hasError ? 'border-red-300' : 'border-uncp-verdeOscuro'}`;
  const labelStyle = "block text-sm font-medium text-gray-700 mb-1.5";
  const buttonPrimary = "w-full py-3.5 bg-uncp-verdeOscuro text-gray-900 font-semibold rounded-xl hover:bg-uncp-verde focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 text-base";
  const buttonSecondary = "w-full py-3.5 bg-white border-2 border-uncp-verdeOscuro text-uncp-verdeOscuro font-semibold rounded-xl hover:bg-uncp-verdeOscuro/5 focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors flex items-center justify-center gap-2 text-base";
  const successCard = "bg-white border-2 border-uncp-verde rounded-2xl shadow-xl max-w-md mx-auto";

    // Checking state - show loading while verifying
    if (step === 'checking') {
      return (
        <div className="flex flex-col h-full max-w-md mx-auto py-8 px-4">
          <div className="text-center py-12">
            <div className="w-12 h-12 mx-auto mb-4 border-4 border-uncp-verde border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-600">Verificando tu participación...</p>
          </div>
        </div>
      );
    }

    if (step === 'already_registered') {
      return (
        <div className="flex flex-col h-full max-w-md mx-auto py-8 px-4">
          <button
            onClick={handleBack}
            className="absolute top-4 left-4 p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
            aria-label={t('back') || 'Volver'}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-uncp-verde/10 flex items-center justify-center">
              <CheckCircle className="w-12 h-12 text-uncp-verde" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              {t('registration_already_title') || '¡Ya participaste!'}
            </h2>
            <p className="text-gray-600 mb-6 max-w-sm mx-auto">
              {t('registration_already_message') || 'Ya registraste tu participación y calificación. ¿Quieres actualizarla?'}
            </p>

            <div className="bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl p-4 mb-6 text-left">
              <p className="font-medium text-uncp-verdeOscuro mb-2">{t('your_rating') || 'Tu calificación:'}</p>
              <div className="flex justify-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-8 h-8 ${star <= (existingParticipation?.rating || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                  />
                ))}
              </div>
              {existingParticipation?.comment && (
                <p className="mt-3 text-sm text-gray-600 italic">"{existingParticipation.comment}"</p>
              )}
              <p className="mt-3 text-xs text-gray-500">
                {t('registration_date') || 'Registrado el'} {new Date(existingParticipation?.createdAt || '').toLocaleDateString(language)}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleUpdateClick}
                className="w-full py-3.5 bg-uncp-verdeOscuro text-gray-900 font-semibold rounded-xl hover:bg-uncp-verde focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors flex items-center justify-center gap-2"
              >
                <Edit2 className="w-5 h-5" />
                {t('update_registration') || 'Actualizar mi participación'}
              </button>
              <button
                onClick={() => {
                  setStep('form');
                  try { sessionStorage.setItem('ecouncp_reopen_drawer', 'true'); } catch {}
                  navigate('/');
                  onClose?.();
                }}
                className="w-full py-3 bg-white border-2 border-uncp-verdeOscuro text-uncp-verdeOscuro font-semibold rounded-xl hover:bg-uncp-verdeOscuro/5 focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-5 h-5" />
                {t('back_to_menu') || 'Volver al menú'}
              </button>
            </div>
          </div>
        </div>
      );
    }

  if (step === 'success') {
    return (
      <div className="flex flex-col h-full max-w-md mx-auto py-8 px-4">
        <button
          onClick={handleBack}
          className="absolute top-4 left-4 p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
          aria-label={t('back') || 'Volver'}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center py-12">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-uncp-verde/10 flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-uncp-verde" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            {t('registration_success_title') || '¡Gracias por participar!'}
          </h2>
          <p className="text-gray-600 mb-6 max-w-sm mx-auto">
            {t('registration_success_message') || 'Tu registro y calificación nos ayudan a mejorar EcoUNCP para toda la comunidad universitaria.'}
          </p>

          <div className="bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl p-4 mb-6 text-left">
            <p className="font-medium text-uncp-verdeOscuro mb-2">{t('your_rating') || 'Tu calificación:'}</p>
            <div className="flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-8 h-8 ${star <= formData.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                />
              ))}
            </div>
            {formData.comment && (
              <p className="mt-3 text-sm text-gray-600 italic">"{formData.comment}"</p>
            )}
          </div>

          <button
            onClick={() => {
              setStep('form');
              try { sessionStorage.setItem('ecouncp_reopen_drawer', 'true'); } catch {}
              navigate('/');
              onClose?.();
            }}
            className="w-full py-3 bg-uncp-verdeOscuro text-gray-900 font-semibold rounded-xl hover:bg-uncp-verde focus:outline-none focus:ring-2 focus:ring-uncp-verdeOscuro focus:ring-offset-2 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            {t('back_to_menu') || 'Volver al menú'}
          </button>
        </div>
      </div>
    );
  }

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
          {t('registration_title') || 'Registro de Participación'}
        </h2>
        <div className="w-10" />
      </div>

      {/* Intro */}
      <div className="mb-6 p-4 bg-uncp-verde/5 border border-uncp-verde/20 rounded-xl">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-uncp-verde/10 flex items-center justify-center flex-shrink-0">
            <PawPrint className="w-5 h-5 text-uncp-verde" />
          </div>
          <div className="text-sm text-gray-600">
            <p className="font-medium text-uncp-verdeOscuro mb-1">
              {t('registration_intro_title') || 'Ayúdanos a mejorar EcoUNCP'}
            </p>
            <p>
              {t('registration_intro_text') || 'Tu participación es voluntaria y anónima. Los datos nos ayudan a entender quién usa la app y cómo mejorarla para la comunidad universitaria.'}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Name fields */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="firstName" className={labelStyle}>
              {t('auth_firstName') || 'Nombres'} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={(e) => handleChange('firstName', e.target.value)}
                disabled={submitting}
                className={inputStyle(!!errors.firstName)}
                placeholder={t('auth_firstName_placeholder') || 'Tus nombres'}
                autoComplete="given-name"
              />
            </div>
            {errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName}</p>}
          </div>
          <div>
            <label htmlFor="lastName" className={labelStyle}>
              {t('auth_lastName') || 'Apellidos'} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={(e) => handleChange('lastName', e.target.value)}
                disabled={submitting}
                className={inputStyle(!!errors.lastName)}
                placeholder={t('auth_lastName_placeholder') || 'Tus apellidos'}
                autoComplete="family-name"
              />
            </div>
            {errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName}</p>}
          </div>
        </div>

        {/* Email */}
        <div>
          <label htmlFor="email" className={labelStyle}>
            {t('auth_email') || 'Correo electrónico'} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              disabled={submitting}
              className={inputStyle(!!errors.email)}
              placeholder={t('auth_email_placeholder') || 'ejemplo@correo.com'}
              autoComplete="email"
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>

        {/* Role */}
        <div>
          <label htmlFor="role" className={labelStyle}>
            {t('auth_role') || 'Perfil / Ocupación'} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Award className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={(e) => handleChange('role', e.target.value)}
              disabled={submitting}
              className="w-full pl-10 pr-10 py-3 border border-uncp-verdeOscuro rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent appearance-none bg-white cursor-pointer"
            >
              {roles.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Institution (optional) */}
        <div>
          <label htmlFor="institution" className={labelStyle}>
            {t('auth_institution') || 'Institución / Facultad'} <span className="text-gray-400 text-sm">({t('auth_optional') || 'opcional'})</span>
          </label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              id="institution"
              name="institution"
              value={formData.institution}
              onChange={(e) => handleChange('institution', e.target.value)}
              disabled={submitting}
              className="w-full pl-10 pr-4 py-3 border border-uncp-verdeOscuro rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent"
              placeholder={t('auth_institution_placeholder') || 'Ej. UNCP - Facultad de Ingeniería Química'}
              autoComplete="organization"
            />
          </div>
        </div>

        {/* Star Rating */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            {t('rating_question') || '¿Cómo calificarías EcoUNCP?'} <span className="text-red-500">*</span>
          </label>
          <div className="flex justify-center gap-2" role="radiogroup" aria-label={t('rating_question') || 'Calificación'}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => handleRatingChange(star)}
                onMouseEnter={() => setShowRatingStars(true)}
                className={`p-1 transition-transform hover:scale-110 ${formData.rating >= star ? 'text-yellow-400' : 'text-gray-300'}`}
                aria-label={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
                aria-checked={formData.rating >= star}
              >
                <Star className={`w-10 h-10 ${formData.rating >= star ? 'fill-yellow-400' : ''}`} />
              </button>
            ))}
          </div>
          {errors.rating && <p className="mt-1 text-xs text-red-600 text-center">{errors.rating}</p>}
          <p className="mt-2 text-xs text-center text-gray-500">
            {t('rating_scale') || '1 = Muy mala, 5 = Excelente'}
          </p>
        </div>

        {/* Comment */}
        <div>
          <label htmlFor="comment" className={labelStyle}>
            {t('feedback_comment_placeholder') || 'Comentario adicional (opcional)'}
          </label>
          <textarea
            id="comment"
            name="comment"
            value={formData.comment}
            onChange={(e) => handleChange('comment', e.target.value)}
            disabled={submitting}
            rows={3}
            className="w-full px-4 py-3 border border-uncp-verdeOscuro rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent resize-none"
            placeholder={t('feedback_comment_placeholder') || 'Cuéntanos tu experiencia, sugerencias...'}
          />
        </div>

        {/* Privacy note */}
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-xs text-yellow-800">
          <p className="font-medium mb-2 flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            {t('privacy_note_title') || 'Protección de datos:'}
          </p>
          <ul className="space-y-1 list-disc list-inside">
            <li>{t('privacy_note_1') || 'Datos voluntarios y anónimos (no se comparte tu identidad)'}</li>
            <li>{t('privacy_note_2') || 'Solo usados para mejorar EcoUNCP con fines académicos'}</li>
            <li>{t('privacy_note_3') || 'Puedes solicitar eliminación en cualquier momento'}</li>
          </ul>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={submitting}
          className={buttonPrimary}
        >
          {submitting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {t('auth_submitting') || 'Enviando...'}
            </>
          ) : (
            t('registration_submit') || 'Enviar registro y calificación'
          )}
        </button>
      </form>

      {/* Footer */}
      <p className="mt-6 text-center text-xs text-gray-500">
        {t('registration_footer') || 'Gracias por ayudarnos a construir un campus más sostenible 🌿'}
      </p>
    </div>
  );
}

export default RegistroParticipacion;
