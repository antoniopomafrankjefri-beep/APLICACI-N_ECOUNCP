import React, { useState, useEffect, useRef } from 'react';
import { useI18n } from '../hooks/useI18n';
import { useFeedbackTracker } from '../hooks/useActivityTracker';
import { useUserRegistry } from '../hooks/useUserRegistry';
import { useCentralData } from '../hooks/useCentralData';
import { Star, Send, X, Loader2, MessageSquare, ThumbsUp, ThumbsDown, Check } from 'lucide-react';

type FeedbackType = 'simple' | 'stars' | 'survey';

interface UtilityFeedbackProps {
  context: string;
  type?: FeedbackType;
  onClose?: () => void;
  triggerRef?: React.RefObject<HTMLElement>;
  surveyId?: string;
}

interface SurveyQuestion {
  id: string;
  question: string;
  type: 'yes_partial_no' | 'multiple_choice' | 'stars' | 'text';
  options?: string[];
  required?: boolean;
}

const SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: 'q1',
    question: 'survey_question_1',
    type: 'yes_partial_no',
    required: true,
  },
  {
    id: 'q2',
    question: 'survey_question_2',
    type: 'yes_partial_no',
    required: true,
  },
  {
    id: 'q3',
    question: 'survey_question_3',
    type: 'yes_partial_no',
    required: true,
  },
  {
    id: 'q4',
    question: 'survey_question_4',
    type: 'yes_partial_no',
    required: true,
  },
  {
    id: 'q5',
    question: 'survey_question_5',
    type: 'multiple_choice',
    options: [
      'survey_most_useful_classify',
      'survey_most_useful_map',
      'survey_most_useful_education',
      'survey_most_useful_navigate',
    ],
    required: true,
  },
];

const STORAGE_KEY = 'ecouncp_survey_responses';

export const UtilityFeedback: React.FC<UtilityFeedbackProps> = ({ 
  context, 
  type = 'simple',
  onClose,
  triggerRef,
  surveyId = 'general_feedback',
}) => {
  const { t, language } = useI18n();
  const { trackFeedback } = useFeedbackTracker();
  const { getUserId, isRegistered, getAnonId } = useUserRegistry();
  const { addFeedback } = useCentralData();
  const [show, setShow] = useState(false);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const modalRef = useRef<HTMLDivElement>(null);

  // Check if already responded to this survey
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const responses = JSON.parse(stored);
        const userId = isRegistered ? getUserId() : getAnonId();
        const hasResponded = responses.some((r: any) => 
          r.surveyId === surveyId && r.userId === userId
        );
        if (hasResponded) {
          return;
        }
      }
    } catch (e) {
      console.warn('Error checking survey responses:', e);
    }
    
    // Show after delay
    const timer = setTimeout(() => setShow(true), 3000);
    return () => clearTimeout(timer);
  }, [context, surveyId, isRegistered, getUserId, getAnonId]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        if (!submitted) {
          setShow(false);
          onClose?.();
        }
      }
    };
    if (show) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [show, submitted, onClose]);

  const saveResponse = async (data: any) => {
      setLoading(true);
      try {
        const userId = isRegistered ? getUserId() : getAnonId();
        const responseData = {
          surveyId,
          userId,
          isRegistered,
          context,
          data,
          timestamp: new Date().toISOString(),
        };

        // Track as feedback activity
        trackFeedback(data.useful === true || data.rating >= 4, context);

        // Save to centralized data
        addFeedback({
          userId,
          firstName: isRegistered ? undefined : undefined, // Will be filled by profile if registered
          lastName: isRegistered ? undefined : undefined,
          email: isRegistered ? undefined : undefined,
          rating: data.rating || (data.useful === true ? 5 : 1),
          comment: data.comment,
          context,
          surveyId,
          createdAt: new Date().toISOString(),
          isRegistered,
        });

        // Also save to legacy localStorage for backward compatibility
        try {
          const stored = localStorage.getItem(STORAGE_KEY);
          const existing = stored ? JSON.parse(stored) : [];
          existing.push(responseData);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(-1000)));
        } catch (e) {
          console.warn('Error saving survey response:', e);
        }

        setSubmitted(true);
        setTimeout(() => {
          setShow(false);
          onClose?.();
        }, 2000);
      } catch (e) {
        console.warn('Error saving response:', e);
      } finally {
        setLoading(false);
      }
    };

  const handleSimpleResponse = (useful: boolean) => {
    saveResponse({ useful, context, type: 'simple' });
  };

  const handleStarsResponse = () => {
    saveResponse({ 
      rating, 
      comment: comment.trim() || undefined, 
      context, 
      type: 'stars' 
    });
  };

  const handleSurveyResponse = () => {
    // Validate required fields
    const currentQuestion = SURVEY_QUESTIONS[step];
    if (currentQuestion.required && !responses[currentQuestion.id]) {
      return; // Could show validation error
    }

    if (step === SURVEY_QUESTIONS.length - 1) {
      // Last question - submit all
      saveResponse({ 
        responses, 
        comment: comment.trim() || undefined,
        context, 
        type: 'survey' 
      });
    } else {
      setStep(step + 1);
    }
  };

  const handleAnswerSelect = (questionId: string, answer: any) => {
    setResponses(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setComment(e.target.value);
  };

  const handleRatingChange = (stars: number) => {
    setRating(stars);
  };

  if (!show || submitted) return null;

  // Render based on type
  if (type === 'simple') {
    return (
      <div 
        className="fixed bottom-4 right-4 z-50 animate-in slide-up duration-300"
        role="dialog"
        aria-label={t('feedback_question') || 'Encuesta de utilidad'}
      >
        <div className="bg-white rounded-2xl shadow-xl border border-neutral-200 p-4 w-80 max-w-[90vw]">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h4 className="font-semibold text-text-primary text-sm">
                {t('feedback_question') || '¿Te resultó útil esta información?'}
              </h4>
              <p className="text-xs text-text-tertiary mt-0.5">
                {context === 'classify' && (t('feedback_context_classify') || 'Clasificación de residuo')}
                {context === 'navigate' && (t('feedback_context_navigate') || 'Navegación a punto')}
                {context === 'quiz' && (t('feedback_context_quiz') || 'Cuestionario')}
                {context === 'map' && (t('feedback_context_map') || 'Mapa de puntos')}
              </p>
            </div>
            <button
              onClick={() => { setShow(false); onClose?.(); }}
              className="p-1 text-text-tertiary hover:text-text-primary rounded-lg hover:bg-neutral-100 transition"
              aria-label={t('close') || 'Cerrar'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!loading ? (
            <div className="flex gap-3">
              <button
                onClick={() => handleSimpleResponse(true)}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-uncp-verde-pale hover:bg-uncp-verde/20 text-uncp-verde font-semibold text-sm transition-all active:scale-[0.98]"
              >
                <ThumbsUp className="w-5 h-5" />
                <span>{t('feedback_yes') || 'Sí, me sirvió'}</span>
              </button>
              <button
                onClick={() => handleSimpleResponse(false)}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-text-secondary font-semibold text-sm transition-all active:scale-[0.98]"
              >
                <ThumbsDown className="w-5 h-5" />
                <span>{t('feedback_no') || 'No, me confundió'}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 py-3 text-uncp-verde font-medium">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t('feedback_thanks_yes') || '¡Gracias!'}</span>
              <Check className="w-5 h-5" />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (type === 'stars') {
    return (
      <div 
        ref={modalRef}
        className="fixed bottom-4 right-4 z-50 animate-in slide-up duration-300"
        role="dialog"
        aria-label={t('rating_title') || 'Califica tu experiencia'}
      >
        <div className="bg-white rounded-2xl shadow-xl border border-neutral-200 p-4 w-80 max-w-[90vw]">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h4 className="font-semibold text-text-primary text-sm">
                {t('rating_title') || 'Califica tu experiencia'}
              </h4>
              <p className="text-xs text-text-tertiary mt-0.5">
                {t('feedback_stars_question') || '¿Cómo calificarías esta experiencia?'}
              </p>
            </div>
            <button
              onClick={() => { setShow(false); onClose?.(); }}
              className="p-1 text-text-tertiary hover:text-text-primary rounded-lg hover:bg-neutral-100 transition"
              aria-label={t('close') || 'Cerrar'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!loading ? (
            <>
              {/* Star rating */}
              <div className="flex justify-center gap-1 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRatingChange(star)}
                    onMouseEnter={() => setHoveredStar(star)}
                    onMouseLeave={() => setHoveredStar(0)}
                    className="p-1 transition-transform hover:scale-110"
                    aria-label={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
                  >
                    <Star 
                      className={`w-8 h-8 ${star <= (hoveredStar || rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                    />
                  </button>
                ))}
              </div>

              {/* Comment */}
              <div className="mb-4">
                <textarea
                  value={comment}
                  onChange={handleCommentChange}
                  placeholder={t('feedback_comment_placeholder') || 'Comentario opcional...'}
                  rows={3}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => { setShow(false); onClose?.(); }}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-neutral-300 text-text-secondary font-medium hover:bg-neutral-50 transition"
                >
                  {t('feedback_skip') || 'Omitir'}
                </button>
                <button
                  onClick={handleStarsResponse}
                  disabled={rating === 0 || loading}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-uncp-verde text-white font-medium hover:bg-uncp-verdeOscuro disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                      {t('feedback_submit') || 'Enviar'}
                    </>
                  ) : (
                    t('feedback_submit') || 'Enviar'
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center gap-2 py-3 text-uncp-verde font-medium">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{rating >= 4 ? (t('feedback_thanks_yes') || '¡Gracias!') : (t('feedback_thanks_no') || 'Gracias, lo mejoraremos')}</span>
              <Check className="w-5 h-5" />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Survey type
  const currentQuestion = SURVEY_QUESTIONS[step];
  const progress = ((step + 1) / SURVEY_QUESTIONS.length) * 100;

  return (
    <div 
      ref={modalRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 animate-in fade-in duration-200"
      role="dialog"
      aria-label={t('survey_title') || 'Encuesta de utilidad'}
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[85vh] overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 border-b border-neutral-200">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-text-primary">{t('survey_title') || 'Encuesta de utilidad'}</h3>
            <button
              onClick={() => { setShow(false); onClose?.(); }}
              className="p-1 text-text-tertiary hover:text-text-primary rounded-lg hover:bg-neutral-100 transition"
              aria-label={t('close') || 'Cerrar'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {/* Progress bar */}
          <div className="w-full h-1.5 bg-neutral-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-uncp-verde transition-all duration-300" 
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-text-tertiary mt-1 text-right">
            Pregunta {step + 1} de {SURVEY_QUESTIONS.length}
          </p>
        </div>

        {/* Question content */}
        <div className="p-4 overflow-y-auto">
          {!loading ? (
            <>
              <h4 className="font-semibold text-text-primary mb-4">
                {t(currentQuestion.question) || currentQuestion.question}
              </h4>

              {currentQuestion.type === 'yes_partial_no' && (
                <div className="space-y-2">
                  {[
                    { value: 'yes', label: t('survey_options_useful') || 'Sí', color: 'bg-uncp-verde-pale text-uncp-verde hover:bg-uncp-verde/20' },
                    { value: 'partial', label: t('survey_options_partial') || 'Parcialmente', color: 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100' },
                    { value: 'no', label: t('survey_options_not') || 'No', color: 'bg-red-50 text-red-700 hover:bg-red-100' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => handleAnswerSelect(currentQuestion.id, opt.value)}
                      className={`w-full py-3 px-4 rounded-xl text-left font-medium transition ${responses[currentQuestion.id] === opt.value ? 'ring-2 ring-uncp-verde' : opt.color}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'multiple_choice' && currentQuestion.options && (
                <div className="space-y-2">
                  {currentQuestion.options.map((optionKey) => (
                    <button
                      key={optionKey}
                      onClick={() => handleAnswerSelect(currentQuestion.id, optionKey)}
                      className={`w-full py-3 px-4 rounded-xl border border-neutral-300 text-left font-medium transition ${responses[currentQuestion.id] === optionKey ? 'bg-uncp-verde-pale border-uncp-verde text-uncp-verde' : 'hover:bg-neutral-50'}`}
                    >
                      {t(optionKey) || optionKey}
                    </button>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'stars' && (
                <div className="flex justify-center gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleAnswerSelect(currentQuestion.id, star)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star 
                        className={`w-10 h-10 ${star <= (responses[currentQuestion.id] || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                      />
                    </button>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'text' && (
                <textarea
                  value={responses[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                  placeholder="Escribe tu respuesta..."
                  rows={3}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent resize-none"
                />
              )}

              {/* Optional comment on last question */}
              {step === SURVEY_QUESTIONS.length - 1 && (
                <div className="mt-6">
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    {t('feedback_comment_placeholder') || 'Comentario adicional (opcional)'}
                  </label>
                  <textarea
                    value={comment}
                    onChange={handleCommentChange}
                    placeholder={t('feedback_comment_placeholder') || 'Cuéntanos más...'}
                    rows={3}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-uncp-verde focus:border-transparent resize-none"
                  />
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center gap-2 py-6 text-uncp-verde font-medium">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t('feedback_submit') || 'Enviando...'}</span>
            </div>
          )}
        </div>

        {/* Footer buttons */}
        <div className="p-4 border-t border-neutral-200 flex gap-3">
          {step > 0 && (
            <button
              onClick={() => setStep(step - 1)}
              className="flex-1 py-2.5 px-4 rounded-xl border border-neutral-300 text-text-secondary font-medium hover:bg-neutral-50 transition"
            >
              {t('back') || 'Atrás'}
            </button>
          )}
          <button
            onClick={handleSurveyResponse}
            disabled={loading || (currentQuestion.required && !responses[currentQuestion.id])}
            className="flex-1 py-2.5 px-4 rounded-xl bg-uncp-verde text-white font-medium hover:bg-uncp-verdeOscuro disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {step === SURVEY_QUESTIONS.length - 1 
              ? (t('survey_submit') || 'Enviar encuesta') 
              : (t('next') || 'Siguiente')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UtilityFeedback;