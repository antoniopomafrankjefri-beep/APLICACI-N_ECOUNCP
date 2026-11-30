import React, { useState, useEffect, useRef } from 'react';
import { X, ExternalLink, Loader2, Maximize2, RefreshCw } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

interface TallyModalProps {
  isOpen: boolean;
  onClose: () => void;
  tallyUrl: string;
  title: string;
  prefillParams?: Record<string, string>;
}

export function TallyModal({ isOpen, onClose, tallyUrl, title, prefillParams = {} }: TallyModalProps) {
  const { t, language } = useI18n();
  const [iframeSrc, setIframeSrc] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Extract form ID from tally URL (e.g., https://tally.so/r/yXYAXB -> yXYAXB)
  const getFormId = (url: string): string => {
    try {
      const urlObj = new URL(url);
      const parts = urlObj.pathname.split('/');
      return parts[parts.length - 1] || '';
    } catch {
      return '';
    }
  };

  // Build embed URL with prefill parameters
  useEffect(() => {
    if (!isOpen) return;

    const formId = getFormId(tallyUrl);
    let embedUrl: string;

    if (formId) {
      // Use Tally's official embed URL format
      embedUrl = `https://tally.so/embed/${formId}`;
    } else {
      // Fallback to original URL with embed params
      const url = new URL(tallyUrl);
      url.searchParams.set('embed', '1');
      url.searchParams.set('hideTitle', '1');
      embedUrl = url.toString();
    }

    // Add prefill parameters
    Object.entries(prefillParams).forEach(([key, value]) => {
      if (value) {
        const separator = embedUrl.includes('?') ? '&' : '?';
        embedUrl += `${separator}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
      }
    });

    // Add language parameter
    const lang = language === 'pt' ? 'pt' : language === 'en' ? 'en' : 'es';
    embedUrl += `${embedUrl.includes('?') ? '&' : '?'}lang=${lang}`;

    console.log('[TallyModal] Loading embed:', embedUrl);
    setIframeSrc(embedUrl);
    setIsLoading(true);
    setHasError(false);
    setShowFallback(false);

    // Timeout fallback: if iframe doesn't load in 8 seconds, show fallback button
    timeoutRef.current = setTimeout(() => {
      if (isLoading) {
        console.log('[TallyModal] Load timeout - showing fallback');
        setShowFallback(true);
      }
    }, 8000);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isOpen, tallyUrl, prefillParams, language, isLoading]);

  // Handle iframe load events
  const handleIframeLoad = () => {
    console.log('[TallyModal] Iframe loaded successfully');
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsLoading(false);
    setHasError(false);
  };

  const handleIframeError = () => {
    console.error('[TallyModal] Iframe error');
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsLoading(false);
    setHasError(true);
    setShowFallback(true);
  };

  const openInNewTab = () => {
    window.open(tallyUrl, '_blank', 'noopener,noreferrer');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="tally-modal-title">
      <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-neutral-200 bg-uncp-verde/5 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-uncp-verde/10 flex items-center justify-center">
              <Maximize2 className="w-5 h-5 text-uncp-verde" />
            </div>
            <h2 id="tally-modal-title" className="text-lg font-bold text-text-primary">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={openInNewTab}
              className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-500 hover:text-neutral-700 transition-colors"
              aria-label={t('open_external') || 'Abrir en nueva pestaña'}
              title={t('open_external') || 'Abrir en nueva pestaña'}
            >
              <ExternalLink className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-500 hover:text-neutral-700 transition-colors"
              aria-label={t('close') || 'Cerrar'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden relative min-h-[400px]">
          {/* Loading state */}
          {isLoading && !showFallback && (
            <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 mx-auto border-4 border-uncp-verde border-t-transparent rounded-full animate-spin" />
                <p className="text-text-secondary">{t('loading_form') || 'Cargando formulario...'}</p>
                <p className="text-xs text-text-tertiary">{t('loading_form_note') || 'Esto puede tardar unos segundos'}</p>
              </div>
            </div>
          )}

          {/* Iframe - always render but hidden during loading/error */}
          <iframe
            ref={iframeRef}
            src={iframeSrc}
            className={`w-full h-full border-0 ${(isLoading && !showFallback) || hasError ? 'hidden' : ''}`}
            title={title}
            allow="camera; microphone; clipboard-write"
            loading="eager"
            onLoad={handleIframeLoad}
            onError={handleIframeError}
            style={{ minHeight: '400px' }}
          />

          {/* Error state */}
          {hasError && (
            <div className="absolute inset-0 flex items-center justify-center bg-white z-10 p-8">
              <div className="text-center max-w-md space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-red-50 flex items-center justify-center">
                  <RefreshCw className="w-8 h-8 text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-text-primary">{t('form_load_error') || 'No se pudo cargar el formulario'}</h3>
                <p className="text-text-secondary">{t('form_load_error_desc') || 'El formulario no se puede mostrar incrustado.'}</p>
                <button
                  onClick={openInNewTab}
                  className="flex items-center justify-center gap-2 mx-auto px-4 py-2.5 bg-uncp-verde text-white font-medium rounded-lg hover:bg-uncp-verdeOscuro transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  {t('open_external') || 'Abrir en nueva pestaña'}
                </button>
              </div>
            </div>
          )}

          {/* Fallback button - shown after timeout or error */}
          {(showFallback || hasError) && (
            <div className="absolute bottom-4 left-4 right-4 z-20 pointer-events-none">
              <div className="max-w-4xl mx-auto pointer-events-auto">
                <button
                  onClick={openInNewTab}
                  className="w-full sm:w-auto mx-auto block sm:inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-uncp-verde text-white font-medium rounded-lg hover:bg-uncp-verdeOscuro transition-colors shadow-lg border border-uncp-verde/30"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{t('open_external_fallback') || 'Abrir formulario en nueva pestaña'}</span>
                </button>
                <p className="mt-2 text-center text-xs text-text-tertiary">
                  {t('iframe_note') || 'El formulario no se puede incrustar. Usa el botón para abrirlo externamente.'}
                </p>
              </div>
            </div>
          )}

          {/* Always-visible external link at bottom for easy access */}
          <div className="absolute bottom-12 left-4 right-4 z-10 pointer-events-none">
            <div className="max-w-4xl mx-auto pointer-events-auto text-center">
              <button
                onClick={openInNewTab}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border-2 border-uncp-verde/30 text-uncp-verde font-medium rounded-lg hover:bg-uncp-verde/5 hover:border-uncp-verde transition-colors shadow-sm"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="text-sm">{t('open_external_link') || '¿Problemas para cargar? Abrir en nueva pestaña'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile hint */}
        <div className="hidden sm:block px-4 py-2 bg-neutral-50 border-t border-neutral-200 text-center">
          <p className="text-xs text-text-tertiary">{t('scroll_form_hint') || 'Desplázate dentro del formulario para ver todos los campos'}</p>
        </div>
      </div>
    </div>
  );
}

export default TallyModal;
