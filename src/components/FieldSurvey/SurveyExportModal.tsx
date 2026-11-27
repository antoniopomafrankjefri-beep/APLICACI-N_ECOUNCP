import React, { useState } from 'react';
import { Download, Copy, Check, FileSpreadsheet, Database, AlertCircle, Info } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export const SurveyExportModal: React.FC = () => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleDownloadCsv = () => {
    // Fetch the actual template file from public folder
    fetch('/template_levantamiento_uncp.csv')
      .then(res => res.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'template_levantamiento_uncp.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      })
      .catch(() => {
        // Fallback: generate from known header
        const header = 'codigo,nombre_lugar,referencia_edificio,latitud,longitud,foto_url,estado_conservacion,accesibilidad,recipientes_detalle,observaciones';
        const guide = '# complete cada campo: codigo | nombre | referencia | lat | lon | foto | estado | acceso | recipientes | obs\n# formato recipientes: plastico:1;papel:1;vidrio:1 (sep. por ;)\n# estados: bueno/regular/malo | acceso: nivel/rampa/escalones';
        const blob = new Blob([`${header}\n${guide}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'template_levantamiento_uncp.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      });
  };

  const handleCopyCsv = () => {
    const header = 'codigo,nombre_lugar,referencia_edificio,latitud,longitud,foto_url,estado_conservacion,accesibilidad,recipientes_detalle,observaciones';
    const guide = '# complete cada campo: codigo | nombre | referencia | lat | lon | foto | estado | acceso | recipientes | obs\n# formato recipientes: plastico:1;papel:1;vidrio:1 (sep. por ;)\n# estados: bueno/regular/malo | acceso: nivel/rampa/escalones';
    const csvText = `${header}\n${guide}`;
    navigator.clipboard.writeText(csvText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base sm:text-lg font-black">
            {t('field_survey_title') || 'Plantilla de Levantamiento de Campo'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {t('field_survey_desc') || 'Descargue la plantilla oficial para registrar nuevos puntos de acopio y estaciones ecológicas.'}
        </p>
      </div>

      {/* Field Protocol Guidelines */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          Protocolo de Mapeo en Campus (Regla Central)
        </h3>

        <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 font-medium">
            <strong>1 Marcador = 1 Punto de Acopio Oficial:</strong> Cada fila en la plantilla representa una estación física completa (ej. isla de 3 o 4 tachos juntos). Nunca registres tachos aislados individuales como puntos separados si están contiguos.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">1. Georreferenciación GPS:</span>
              <p className="mt-0.5 text-slate-600">
                Usa Google Maps o una app de GPS en tu celular situado exactamente frente a la estación para tomar latitud y longitud con 5 decimales.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">2. Conteo de recipientes:</span>
              <p className="mt-0.5 text-slate-600">
                Anota el color y la categoría de cada tacho existente en la estación (blanco, azul, negro, verde, amarillo, marrón, rojo).
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">3. Estado de conservación:</span>
              <p className="mt-0.5 text-slate-600">
                Clasifica como <em>bueno</em>, <em>regular</em> o <em>malo</em> para alimentar los reportes de mantenimiento de la UNCP.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-800">4. Accesibilidad física:</span>
              <p className="mt-0.5 text-slate-600">
                Registra si tiene <em>rampa</em>, acceso <em>a nivel</em> o requiere subir <em>escalones</em>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Professional Template Interface - NO CSV content visible */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t('field_survey_title') || 'Plantilla de Levantamiento de Campo'}
              </h3>
              <p className="text-xs text-slate-500">
                {t('field_survey_desc') || 'Descargue la plantilla oficial para registrar nuevos puntos de acopio y estaciones ecológicas.'}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleDownloadCsv}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{t('download_csv_template') || 'Descargar plantilla CSV'}</span>
          </button>
          <button
            onClick={handleCopyCsv}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-emerald-600 bg-white hover:bg-emerald-50 text-emerald-700 text-sm font-semibold transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? (t('csv_copied') || '¡Copiado!') : (t('copy_csv_template') || 'Copiar estructura CSV')}</span>
          </button>
        </div>

        {/* Brief explanatory text */}
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600 leading-relaxed">
              <p className="font-medium text-slate-800 mb-1">Cómo usar la plantilla:</p>
              <ol className="list-decimal list-inside space-y-1 text-slate-600">
                <li>Descargue la plantilla (botón verde) o copie la estructura</li>
                <li>Complete en Excel o Google Sheets siguiendo la guía de columnas</li>
                <li>Exporte a CSV y envíelo al administrador para validación</li>
              </ol>
              <p className="mt-2 text-slate-500">
                <strong>Regla clave:</strong> 1 marcador = 1 punto de acopio (estación completa con múltiples tachos).
              </p>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 text-center">
          * La plantilla incluye headers y guía de formato. No requiere compilar ni modificar código TypeScript.
        </p>
      </div>
    </div>
  );
};
