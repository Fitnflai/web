import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Save,
  Edit2,
  Printer,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usersService } from '@/services/endpoints/users';
import { usePlanWeekNavigation } from '@/hooks/usePlanWeekNavigation';
import { toast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils';
import { useAppStore } from '@/store/useAppStore';
import {
  EvaluationReportData,
  StatusTone,
  adaptEvaluationReport,
  buildEvaluationPatchPayload,
  createFallbackEvaluationReport,
  formatCommaNumber,
  formatMinutesToHours,
  formatShortDateEs,
  getBmiCategory,
  getMetricChange,
  getWeightThresholds,
} from './evaluationReportModel';

interface ClinicalReportTabProps {
  patientId: string;
  readOnly?: boolean;
  patient?: any;
}

const TONE_TOP_BORDER: Record<StatusTone, string> = {
  green: 'border-t-[#10B981]',
  amber: 'border-t-[#F59E0B]',
  red: 'border-t-[#EF4444]',
  gray: 'border-t-[#9CA3AF]',
};

const TONE_TEXT: Record<StatusTone, string> = {
  green: 'text-[#059669]',
  amber: 'text-[#D97706]',
  red: 'text-[#DC2626]',
  gray: 'text-[#6B7280]',
};

const TONE_BADGE_LABEL: Record<StatusTone, string> = {
  green: 'VAS BIEN',
  amber: 'ATENCIÓN',
  red: 'REVISAR',
  gray: 'SIN DATO',
};

interface NumericFieldProps {
  value: number;
  isEditing: boolean;
  onChange: (val: number) => void;
  step?: string;
  decimals?: number;
  className?: string;
  inputClassName?: string;
  zeroAsDash?: boolean;
  suffix?: string;
}

const NumericField: React.FC<NumericFieldProps> = ({
  value,
  isEditing,
  onChange,
  step = '0.1',
  decimals = 1,
  className,
  inputClassName,
  zeroAsDash = false,
  suffix = '',
}) => {
  if (isEditing) {
    return (
      <input
        type="number"
        step={step}
        value={Number.isNaN(value) ? '' : value}
        onChange={(e) => {
          const parsed = parseFloat(e.target.value);
          onChange(Number.isNaN(parsed) ? 0 : parsed);
        }}
        className={cn(
          'bg-sky-50 border border-sky-400 rounded px-1.5 py-0.5 text-[#18181B] font-bold outline-none focus:ring-2 focus:ring-sky-500 w-20 text-center',
          inputClassName
        )}
      />
    );
  }
  if (zeroAsDash && (!value || value <= 0)) {
    return <span className={className}>—</span>;
  }
  return (
    <span className={className}>
      {formatCommaNumber(value, decimals)}
      {suffix}
    </span>
  );
};

const ReportPageHeader: React.FC<{
  titleRight: string;
  subtitleRight: string;
  subtitleLeft: string;
  compact?: boolean;
}> = ({ titleRight, subtitleRight, subtitleLeft, compact = false }) => (
  <div className="bg-[#141414] text-white px-7 py-4 border-b-[3px] border-[#E8622A] flex items-center justify-between gap-4">
    <div className="flex items-center gap-3">
      <img
        src="/favicon.png"
        alt="Fitnflai"
        className={cn('object-contain shrink-0', compact ? 'h-6 w-6' : 'h-8 w-8')}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
      <div>
        <div className={cn('font-bold tracking-tight leading-none', compact ? 'text-base' : 'text-lg')}>
          Fitnflai
        </div>
        {!compact && (
          <div className="text-[11px] text-[#A1A1AA] mt-1">{subtitleLeft}</div>
        )}
      </div>
    </div>
    <div className="text-right">
      {compact ? (
        <div className="text-[11px] text-[#E4E4E7] font-medium">
          <span className="font-bold text-white">{titleRight}</span> · {subtitleLeft}
        </div>
      ) : (
        <>
          <div className="text-[15px] font-bold text-white leading-tight">{titleRight}</div>
          <div className="text-[11px] text-[#A1A1AA] mt-0.5">{subtitleRight}</div>
        </>
      )}
    </div>
  </div>
);

const WeightSpectrumBar: React.FC<{ estaturaM: number; pesoActual: number }> = ({
  estaturaM,
  pesoActual,
}) => {
  const { bajoPesoMax, saludableMax, sobrepesoMax } = getWeightThresholds(estaturaM);
  const minScale = Math.max(35, bajoPesoMax - 12);
  const maxScale = sobrepesoMax + 15;
  const clamped = Math.min(maxScale, Math.max(minScale, pesoActual || saludableMax));
  const markerPct = ((clamped - minScale) / (maxScale - minScale)) * 100;

  return (
    <div className="mt-4">
      <div className="relative pt-6 pb-5">
        <div
          className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
          style={{ left: `${markerPct}%` }}
        >
          <span className="text-[11px] font-extrabold text-[#18181B] whitespace-nowrap">
            {formatCommaNumber(pesoActual, 1)} kg
          </span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#18181B] border-2 border-white shadow mt-0.5" />
        </div>

        <div className="h-2.5 w-full rounded-full overflow-hidden flex">
          <div className="h-full bg-[#BAE6FD]" style={{ width: '18%' }} />
          <div className="h-full bg-[#86EFAC]" style={{ width: '32%' }} />
          <div className="h-full bg-[#FDE68A]" style={{ width: '25%' }} />
          <div className="h-full bg-[#FCA5A5]" style={{ width: '25%' }} />
        </div>

        <div className="grid grid-cols-4 text-[10px] font-semibold text-[#3F3F46] mt-1.5">
          <div>
            <div>Bajo peso</div>
            <div className="text-[9px] text-[#71717A] font-normal text-right pr-2">
              {formatCommaNumber(bajoPesoMax, 1)}
            </div>
          </div>
          <div className="text-center">
            <div>Saludable</div>
            <div className="text-[9px] text-[#71717A] font-normal text-right pr-1">
              {formatCommaNumber(saludableMax, 1)}
            </div>
          </div>
          <div className="text-center">
            <div>Sobrepeso</div>
            <div className="text-[9px] text-[#71717A] font-normal text-right pr-1">
              {formatCommaNumber(sobrepesoMax, 1)}
            </div>
          </div>
          <div className="text-right">
            <div>Obesidad</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const WeeklyWeightChart: React.FC<{
  points: { label: string; peso: number }[];
  metaSaludable: number;
}> = ({ points, metaSaludable }) => {
  const safePoints = points.length > 0 ? points : [{ label: 'Sem 1', peso: metaSaludable + 0.6 }];
  const allWeights = [...safePoints.map((p) => p.peso), metaSaludable];
  const minW = Math.floor(Math.min(...allWeights) - 2);
  const maxW = Math.ceil(Math.max(...allWeights) + 2);
  const range = Math.max(4, maxW - minW);

  const width = 420;
  const height = 165;
  const padL = 32;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const getY = (w: number) => padT + chartH - ((w - minW) / range) * chartH;
  const metaY = getY(metaSaludable);
  const yTicks = [minW, Math.round(minW + range * 0.33), Math.round(minW + range * 0.66), maxW];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
      {/* Sobrepeso zone (above meta) */}
      <rect
        x={padL}
        y={padT}
        width={chartW}
        height={Math.max(0, metaY - padT)}
        fill="#FEF3C7"
        opacity={0.7}
      />
      {/* Saludable zone (below meta) */}
      <rect
        x={padL}
        y={metaY}
        width={chartW}
        height={Math.max(0, padT + chartH - metaY)}
        fill="#D1FAE5"
        opacity={0.65}
      />

      {yTicks.map((t, i) => {
        const y = getY(t);
        return (
          <g key={i}>
            <line x1={padL} y1={y} x2={padL + chartW} y2={y} stroke="#E4E4E7" strokeWidth="0.7" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#71717A">
              {t}
            </text>
          </g>
        );
      })}

      {/* Meta dashed line */}
      <line
        x1={padL}
        y1={metaY}
        x2={padL + chartW}
        y2={metaY}
        stroke="#059669"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <text x={padL + chartW - 4} y={metaY - 4} textAnchor="end" fontSize="9" fontWeight="700" fill="#059669">
        meta: {formatCommaNumber(metaSaludable, 1)} kg
      </text>

      <text x={padL + 6} y={padT + chartH - 6} fontSize="9" fontWeight="600" fill="#059669">
        Saludable
      </text>
      <text x={padL + chartW - 6} y={padT + 12} textAnchor="end" fontSize="9" fontWeight="600" fill="#D97706">
        Sobrepeso
      </text>

      {/* Polyline if multiple points */}
      {safePoints.length > 1 && (
        <polyline
          fill="none"
          stroke="#E8622A"
          strokeWidth="2"
          points={safePoints
            .map((pt, i) => {
              const x = padL + ((i + 0.5) / safePoints.length) * chartW;
              return `${x},${getY(pt.peso)}`;
            })
            .join(' ')}
        />
      )}

      {safePoints.map((pt, i) => {
        const x = padL + ((i + 0.5) / safePoints.length) * chartW;
        const y = getY(pt.peso);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="4.5" fill="#E8622A" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x={x} y={y - 9} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#18181B">
              {formatCommaNumber(pt.peso, 1)}
            </text>
            <text x={x} y={height - 6} textAnchor="middle" fontSize="9" fill="#71717A">
              {pt.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const ConsistencyBarChart: React.FC<{
  bars: { label: string; hechas: number; programadas: number; pct: number }[];
}> = ({ bars }) => {
  const safeBars = bars.slice(0, 6);
  const width = 360;
  const height = 105;
  const padL = 32;
  const padR = 10;
  const padT = 12;
  const padB = 22;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const y75 = padT + chartH * (1 - 0.75);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
      <line x1={padL} y1={y75} x2={padL + chartW} y2={y75} stroke="#71717A" strokeWidth="1" strokeDasharray="3 3" />
      <text x={padL - 4} y={y75 + 3} textAnchor="end" fontSize="8.5" fontWeight="700" fill="#52525B">
        75%
      </text>

      {safeBars.map((bar, i) => {
        const slotW = chartW / safeBars.length;
        const barW = Math.min(34, slotW * 0.56);
        const x = padL + i * slotW + (slotW - barW) / 2;
        const clampedPct = Math.min(100, Math.max(0, bar.pct));
        const barH = Math.max(4, (clampedPct / 100) * chartH);
        const y = padT + chartH - barH;
        const fill = clampedPct >= 75 ? '#059669' : clampedPct > 0 ? '#F59E0B' : '#EF4444';

        return (
          <g key={i}>
            <rect
              x={x}
              y={clampedPct > 0 ? y : padT + chartH - 3}
              width={barW}
              height={clampedPct > 0 ? barH : 3}
              rx="3"
              fill={fill}
            />
            {bar.hechas > 0 && (
              <text x={x + barW / 2} y={y + 12} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                {bar.hechas}/{bar.programadas}
              </text>
            )}
            <text x={x + barW / 2} y={height - 5} textAnchor="middle" fontSize="9" fill="#71717A">
              {bar.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const ClinicalReportTab: React.FC<ClinicalReportTabProps> = ({
  patientId,
  readOnly = false,
  patient: patientProp,
}) => {
  const queryClient = useQueryClient();
  const selectedPatient = useAppStore((state) => state.selectedPatient);
  const selectedUser = useAppStore((state) => state.selectedUser);

  const patient = useMemo(
    () =>
      patientProp ||
      selectedPatient ||
      selectedUser || {
        id_usuario: patientId,
        nombre: 'Samir Morales Cambio',
        genero: 'Femenino',
        edad: 26,
        altura: 1.7,
        peso: 72.6,
        ciudad: 'Managua',
        altitud: 540,
        objetivo_principal: 'Prepararme para una competencia',
      },
    [patientProp, selectedPatient, selectedUser, patientId]
  );

  const {
    selectedWeek,
    canGoPrev,
    canGoNext,
    goToPrevWeek,
    goToNextWeek,
    planStartDate,
    formattedDateRange,
  } = usePlanWeekNavigation({
    userId: patientId,
    patient,
    allowFuture: false,
  });

  const [reportDraft, setReportDraft] = useState<EvaluationReportData | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<EvaluationReportData | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const isMockPatient =
    !patientId ||
    patientId.startsWith('uid-') ||
    patientId.startsWith('pro-') ||
    patientId.startsWith('esp-') ||
    patientId.length < 10;

  const {
    data: apiClinicalData,
    isLoading: isApiLoading,
    error: apiError,
    isError: isApiError,
  } = useQuery({
    queryKey: ['clinicalReport', patientId, planStartDate],
    queryFn: () => usersService.getUserTabDetalle(patientId, 'reporte_clinico', planStartDate),
    enabled: !isMockPatient && !!patientId,
  });

  const is404Error =
    !isMockPatient &&
    isApiError &&
    ((apiError as any)?.response?.status === 404 || apiError?.message?.includes('404'));

  useEffect(() => {
    setIsEditing(false);
    if (isMockPatient) {
      const mockData = createFallbackEvaluationReport(selectedWeek, patient);
      setReportDraft(mockData);
      setSavedSnapshot(mockData);
      return;
    }

    if (apiClinicalData) {
      const adapted = adaptEvaluationReport(apiClinicalData, selectedWeek, patient);
      setReportDraft(adapted);
      setSavedSnapshot(adapted);
    } else if (is404Error) {
      setReportDraft(null);
      setSavedSnapshot(null);
    }
  }, [patient, isMockPatient, apiClinicalData, is404Error, selectedWeek]);

  const updateField = <K extends keyof EvaluationReportData>(
    key: K,
    value: EvaluationReportData[K]
  ) => {
    setReportDraft((prev) => (prev ? { ...prev, [key]: value } : null));
  };

  const handleSave = async () => {
    if (!reportDraft) return;
    setIsSaving(true);
    try {
      if (!isMockPatient && reportDraft.id_reporte) {
        const payload = buildEvaluationPatchPayload(reportDraft);
        await usersService.updateInformeEvaluacion(reportDraft.id_reporte, payload);
        await queryClient.invalidateQueries({
          queryKey: ['clinicalReport', patientId, planStartDate],
        });
      }
      setSavedSnapshot(reportDraft);
      setIsEditing(false);
      toast.show('Informe de evaluación guardado exitosamente.', 'success');
    } catch (error) {
      console.error('Error saving evaluation report:', error);
      toast.show('Error al guardar los cambios del informe.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    if (savedSnapshot) {
      setReportDraft(savedSnapshot);
    }
    setIsEditing(false);
  };

  const handleGenerateFallback = () => {
    const generated = createFallbackEvaluationReport(selectedWeek, patient);
    setReportDraft(generated);
    setSavedSnapshot(generated);
    setIsEditing(true);
  };

  if (isApiLoading && !isMockPatient) {
    return (
      <div className="p-8 text-center text-surface-muted animate-pulse">
        Cargando informe de evaluación...
      </div>
    );
  }

  if (!reportDraft) {
    const statusCode = (apiError as any)?.response?.status;
    const apiErrMsg =
      (apiError as any)?.response?.data?.detail ||
      (apiError as any)?.response?.data?.message ||
      (apiError as any)?.message;

    return (
      <div className="card-base p-10 bg-surface-card border border-surface-border rounded-xl text-center flex flex-col items-center justify-center min-h-[280px]">
        <span className="text-4xl mb-3">📋</span>
        <div className="text-[14px] font-bold text-white uppercase tracking-wide">
          Semana sin informe de evaluación
        </div>
        <p className="text-[12px] text-surface-muted max-w-[420px] mt-1.5 mb-4 leading-relaxed">
          No hay un informe de evaluación generado para esta semana ({formattedDateRange}).
        </p>
        {isApiError && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-[11px] font-mono text-red-300 max-w-[520px] break-words">
            Error API {statusCode ? `(${statusCode})` : ''}: {apiErrMsg || 'Sin detalle'} ·
            fecha_inicio_plan={planStartDate}
          </div>
        )}
        {!isApiError && !isMockPatient && !apiClinicalData && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] font-mono text-amber-300 max-w-[520px]">
            El servidor devolvió una respuesta vacía para fecha_inicio_plan={planStartDate}.
          </div>
        )}
        {!readOnly && (
          <Button
            variant="primary"
            onClick={handleGenerateFallback}
            className="bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold"
          >
            Generar borrador de informe
          </Button>
        )}
      </div>
    );
  }

  const bmiInfo = getBmiCategory(reportDraft.imc);
  const { metaSaludable } = getWeightThresholds(reportDraft.estatura_m);
  const progressPct = Math.min(
    100,
    Math.max(8, Math.round((reportDraft.semana_actual / Math.max(1, reportDraft.total_semanas)) * 100))
  );

  const patientMetaLine = `${reportDraft.genero} · ${
    reportDraft.edad ? `${reportDraft.edad} años` : '—'
  } · ${formatCommaNumber(reportDraft.estatura_m, 2)} m · ${reportDraft.ciudad} (${
    reportDraft.altitud_m
  } m)`;

  const waistStatus: StatusTone =
    reportDraft.cintura_cm <= 0
      ? 'gray'
      : reportDraft.cintura_cm < 85
      ? 'green'
      : reportDraft.cintura_cm <= 102
      ? 'amber'
      : 'red';

  const consistencyTone: StatusTone =
    reportDraft.constancia_pct >= 75 ? 'green' : reportDraft.constancia_pct >= 50 ? 'amber' : 'red';

  const painTone: StatusTone =
    reportDraft.molestias_max_eva <= 0
      ? 'green'
      : reportDraft.molestias_max_eva <= 4
      ? 'amber'
      : 'red';

  const progressRows = [
    {
      key: 'resistencia_vo2' as const,
      title: 'Resistencia (VO₂ máx)',
      desc: `El oxígeno máximo que tu cuerpo usa al hacer ejercicio (ml por kilo, por minuto). Sale de correr 12 minutos, ajustado a nivel del mar porque vives a ${reportDraft.altitud_m} m.`,
      initial: reportDraft.inicio_resistencia_vo2,
      current: reportDraft.resistencia_vo2,
      decimals: 1,
      lowerIsBetter: false,
      step: '0.1',
    },
    {
      key: 'fuerza_piernas' as const,
      title: 'Fuerza de piernas',
      desc: 'Para levantarte, subir gradas o correr. Prueba: sentarte y levantarte de una silla todas las veces que puedas en 1 minuto.',
      initial: reportDraft.inicio_fuerza_piernas,
      current: reportDraft.fuerza_piernas,
      decimals: 0,
      lowerIsBetter: false,
      step: '1',
    },
    {
      key: 'fuerza_brazos' as const,
      title: 'Fuerza de brazos',
      desc: 'Brazos, pecho y hombros. Prueba: flexiones de pecho seguidas, sin límite de tiempo.',
      initial: reportDraft.inicio_fuerza_brazos,
      current: reportDraft.fuerza_brazos,
      decimals: 0,
      lowerIsBetter: false,
      step: '1',
    },
    {
      key: 'peso_actual_kg' as const,
      title: 'Peso',
      desc: 'En kilos, con tu registro semanal.',
      initial: reportDraft.inicio_peso_kg,
      current: reportDraft.peso_actual_kg,
      decimals: 1,
      lowerIsBetter: true,
      step: '0.1',
    },
    {
      key: 'cintura_cm' as const,
      title: 'Cintura',
      desc: 'En centímetros. Mide la grasa del abdomen.',
      initial: reportDraft.inicio_cintura_cm,
      current: reportDraft.cintura_cm,
      decimals: 1,
      lowerIsBetter: true,
      step: '0.1',
    },
  ];

  const waistMarkerPct =
    reportDraft.cintura_cm > 0
      ? Math.min(96, Math.max(4, ((reportDraft.cintura_cm - 65) / 55) * 100))
      : null;

  return (
    <div className="space-y-5 text-left">
      {/* Toolbar (screen only) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 bg-surface-card border border-surface-border rounded-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={goToPrevWeek}
            disabled={!canGoPrev}
            className={cn(!canGoPrev && 'opacity-30 cursor-not-allowed')}
          >
            <ChevronLeft size={16} />
          </Button>
          <div className="min-w-[130px] text-center">
            <div className="text-xs font-bold text-white uppercase tracking-wider">
              SEMANA {selectedWeek}
            </div>
            <div className="text-[10px] text-surface-muted">{formattedDateRange}</div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={goToNextWeek}
            disabled={!canGoNext}
            className={cn(!canGoNext && 'opacity-30 cursor-not-allowed')}
          >
            <ChevronRight size={16} />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5 border border-surface-border text-surface-muted hover:text-white"
          >
            <Printer size={14} /> Imprimir / PDF
          </Button>

          {!readOnly && (
            <>
              {isEditing ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                    className="gap-1.5 border border-surface-border text-surface-muted"
                  >
                    <X size={14} /> Cancelar
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="bg-brand-orange hover:bg-brand-orange/90 gap-1.5 text-white font-semibold"
                  >
                    <Save size={14} /> {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="bg-brand-orange hover:bg-brand-orange/90 gap-1.5 text-white font-semibold"
                >
                  <Edit2 size={14} /> Editar Informe
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* ================= PAGE 1 ================= */}
      <div className="max-w-[920px] mx-auto bg-white text-[#18181B] rounded-lg shadow-xl overflow-hidden border border-[#E4E4E7] print:shadow-none print:border-0 print:break-after-page">
        <ReportPageHeader
          subtitleLeft={`Informe de evaluación · ${reportDraft.fecha_reporte}`}
          titleRight={reportDraft.paciente_nombre}
          subtitleRight={patientMetaLine}
        />

        <div className="p-6 space-y-5">
          {/* TU OBJETIVO */}
          <section className="bg-[#141414] text-white rounded-xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#E8622A]">
                  TU OBJETIVO
                </div>
                <h2 className="text-2xl font-extrabold mt-0.5 leading-tight">
                  {reportDraft.objetivo_titulo}
                </h2>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  {reportDraft.fecha_objetivo} · plan de {reportDraft.total_semanas} semanas
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-3xl font-extrabold text-[#E8622A] leading-none">
                  {reportDraft.semanas_restantes}
                </div>
                <div className="text-[11px] text-[#A1A1AA] mt-1">semanas para tu objetivo</div>
              </div>
            </div>

            <div className="mt-4">
              <div className="grid grid-cols-3 text-[10px] text-[#D4D4D8] text-center mb-1.5 font-medium">
                <span>Base de fuerza</span>
                <span>Preparación</span>
                <span>Afinar</span>
              </div>
              <div className="h-2.5 w-full bg-[#27272A] rounded-full overflow-hidden flex gap-1 p-0.5">
                <div
                  className="h-full bg-[#E8622A] rounded-full transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-[#A1A1AA] mt-1.5 px-4">
                <span className="text-[#E8622A] font-semibold">▲ Hoy</span>
                <span>▲ Próxima evaluación</span>
              </div>
            </div>

            <p className="text-[11px] text-[#D4D4D8] mt-3 leading-relaxed">
              Vas en la semana {reportDraft.semana_actual} de {reportDraft.total_semanas}. Todo este
              informe mide si vas bien encaminado hacia tu objetivo: el verde indica que vas bien,
              el amarillo pide atención y el rojo, revisar.
            </p>
          </section>

          {/* TU OBJETIVO DE SALUD · SIEMPRE ACTIVO */}
          <section className="border border-[#E4E4E7] border-t-[3px] border-t-[#10B981] rounded-xl p-5 bg-white">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-7">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                  TU OBJETIVO DE SALUD · SIEMPRE ACTIVO
                </div>
                <h3 className="text-lg font-extrabold text-[#18181B] mt-0.5">
                  Llegar a tu peso saludable
                </h3>
                <p className="text-[11.5px] text-[#52525B] mt-1 leading-relaxed">
                  Un peso dentro del rango saludable reduce la carga sobre rodillas, tobillos y
                  espalda en cada paso, y con ello el riesgo de lesión. Por eso lo seguimos para
                  todos, sea cual sea tu objetivo.
                </p>
                <div className="text-[11px] font-bold text-[#18181B] mt-3">
                  Tu peso según tu estatura ({formatCommaNumber(reportDraft.estatura_m, 2)} m)
                </div>
                <WeightSpectrumBar
                  estaturaM={reportDraft.estatura_m}
                  pesoActual={reportDraft.peso_actual_kg}
                />
              </div>

              {/* Editable 2x2 health cards */}
              <div className="md:col-span-5 grid grid-cols-2 gap-2.5">
                <div className="bg-[#F4F4F5] rounded-lg p-3">
                  <div className="text-[10px] text-[#71717A]">Hoy estás en</div>
                  <div className={cn('text-sm font-extrabold mt-0.5', TONE_TEXT[bmiInfo.tone])}>
                    {bmiInfo.label}
                  </div>
                  <div className="text-[10px] text-[#52525B] mt-1 flex items-center gap-1 flex-wrap">
                    <span>índice de masa corporal</span>
                    <NumericField
                      value={reportDraft.imc}
                      isEditing={isEditing}
                      onChange={(v) => updateField('imc', v)}
                      decimals={1}
                      inputClassName="w-14 text-[11px]"
                      className="font-semibold text-[#18181B]"
                    />
                  </div>
                </div>

                <div className="bg-[#F4F4F5] rounded-lg p-3">
                  <div className="text-[10px] text-[#71717A]">Te faltan</div>
                  <div className="text-sm font-extrabold text-[#18181B] mt-0.5 flex items-center gap-1">
                    <NumericField
                      value={reportDraft.kg_faltantes}
                      isEditing={isEditing}
                      onChange={(v) => updateField('kg_faltantes', v)}
                      decimals={1}
                      inputClassName="w-14 text-xs"
                    />
                    <span>kg</span>
                  </div>
                  <div className="text-[10px] text-[#52525B] mt-1">
                    para llegar a {formatCommaNumber(metaSaludable, 1)} kg, el límite saludable
                  </div>
                </div>

                <div className="bg-[#F4F4F5] rounded-lg p-3">
                  <div className="text-[10px] text-[#71717A]">A tu ritmo actual</div>
                  <div className="text-sm font-extrabold text-[#18181B] mt-0.5 flex items-center gap-1">
                    <NumericField
                      value={reportDraft.ritmo_actual_kg_sem}
                      isEditing={isEditing}
                      onChange={(v) => updateField('ritmo_actual_kg_sem', v)}
                      decimals={1}
                      zeroAsDash
                      inputClassName="w-14 text-xs"
                    />
                    {(isEditing || reportDraft.ritmo_actual_kg_sem > 0) && (
                      <span className="text-[10px] font-semibold">kg/sem</span>
                    )}
                  </div>
                  <div className="text-[10px] text-[#52525B] mt-1 flex items-center gap-1 flex-wrap">
                    {isEditing ? (
                      <>
                        <span>Semanas:</span>
                        <NumericField
                          value={reportDraft.ritmo_actual_semanas}
                          isEditing={isEditing}
                          onChange={(v) => updateField('ritmo_actual_semanas', v)}
                          step="1"
                          decimals={0}
                          inputClassName="w-12 text-[11px]"
                        />
                      </>
                    ) : reportDraft.ritmo_actual_semanas > 0 ? (
                      <span>en {reportDraft.ritmo_actual_semanas} semanas</span>
                    ) : (
                      <span>sin cambio semanal aún</span>
                    )}
                  </div>
                </div>

                <div className="bg-[#F4F4F5] rounded-lg p-3">
                  <div className="text-[10px] text-[#71717A]">Ritmo seguro</div>
                  <div className="text-sm font-extrabold text-[#18181B] mt-0.5 flex items-center gap-1 flex-wrap">
                    <NumericField
                      value={reportDraft.ritmo_seguro_min_kg}
                      isEditing={isEditing}
                      onChange={(v) => updateField('ritmo_seguro_min_kg', v)}
                      decimals={1}
                      inputClassName="w-12 text-xs"
                    />
                    <span>–</span>
                    <NumericField
                      value={reportDraft.ritmo_seguro_max_kg}
                      isEditing={isEditing}
                      onChange={(v) => updateField('ritmo_seguro_max_kg', v)}
                      decimals={1}
                      inputClassName="w-12 text-xs"
                    />
                    <span>kg</span>
                  </div>
                  <div className="text-[10px] text-[#52525B] mt-1">
                    por semana, sin perder músculo
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* CÓMO ESTÁS */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-[15px] font-extrabold text-[#18181B]">Cómo estás</h3>
              <div className="flex items-center gap-3 text-[10px] text-[#52525B]">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Vas bien
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> Atención
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#EF4444]" /> Revisar
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {/* Resistencia */}
              <div className={cn('bg-[#FAFAFA] border border-[#E4E4E7] border-t-[3px] rounded-lg p-2.5', TONE_TOP_BORDER.gray)}>
                <div className="text-[9px] font-bold uppercase text-[#71717A]">
                  {reportDraft.resistencia_vo2 > 0 ? 'INICIO' : 'SIN DATO'}
                </div>
                <div className="text-[11px] font-semibold text-[#18181B]">Resistencia</div>
                <div className="text-base font-extrabold text-[#18181B] mt-1">
                  <NumericField
                    value={reportDraft.resistencia_vo2}
                    isEditing={isEditing}
                    onChange={(v) => updateField('resistencia_vo2', v)}
                    decimals={1}
                    zeroAsDash
                    inputClassName="w-16 text-sm"
                  />
                </div>
                <div className="text-[9.5px] text-[#71717A]">VO₂ máx</div>
              </div>

              {/* Fuerza de piernas */}
              <div className={cn('bg-[#FAFAFA] border border-[#E4E4E7] border-t-[3px] rounded-lg p-2.5', TONE_TOP_BORDER.gray)}>
                <div className="text-[9px] font-bold uppercase text-[#71717A]">
                  {reportDraft.fuerza_piernas > 0 ? 'INICIO' : 'SIN DATO'}
                </div>
                <div className="text-[11px] font-semibold text-[#18181B]">Fuerza de piernas</div>
                <div className="text-base font-extrabold text-[#18181B] mt-1">
                  <NumericField
                    value={reportDraft.fuerza_piernas}
                    isEditing={isEditing}
                    onChange={(v) => updateField('fuerza_piernas', v)}
                    step="1"
                    decimals={0}
                    zeroAsDash
                    inputClassName="w-16 text-sm"
                  />
                </div>
                <div className="text-[9.5px] text-[#71717A]">veces</div>
              </div>

              {/* Fuerza de brazos */}
              <div className={cn('bg-[#FAFAFA] border border-[#E4E4E7] border-t-[3px] rounded-lg p-2.5', TONE_TOP_BORDER.gray)}>
                <div className="text-[9px] font-bold uppercase text-[#71717A]">
                  {reportDraft.fuerza_brazos > 0 ? 'INICIO' : 'SIN DATO'}
                </div>
                <div className="text-[11px] font-semibold text-[#18181B]">Fuerza de brazos</div>
                <div className="text-base font-extrabold text-[#18181B] mt-1">
                  <NumericField
                    value={reportDraft.fuerza_brazos}
                    isEditing={isEditing}
                    onChange={(v) => updateField('fuerza_brazos', v)}
                    step="1"
                    decimals={0}
                    zeroAsDash
                    inputClassName="w-16 text-sm"
                  />
                </div>
                <div className="text-[9.5px] text-[#71717A]">flexiones</div>
              </div>

              {/* Peso */}
              <div className={cn('bg-[#FAFAFA] border border-[#E4E4E7] border-t-[3px] rounded-lg p-2.5', TONE_TOP_BORDER[bmiInfo.tone])}>
                <div className={cn('text-[9px] font-bold uppercase', TONE_TEXT[bmiInfo.tone])}>
                  {TONE_BADGE_LABEL[bmiInfo.tone]}
                </div>
                <div className="text-[11px] font-semibold text-[#18181B]">Peso</div>
                <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-0.5">
                  <NumericField
                    value={reportDraft.peso_actual_kg}
                    isEditing={isEditing}
                    onChange={(v) => updateField('peso_actual_kg', v)}
                    decimals={1}
                    inputClassName="w-14 text-sm"
                  />
                  <span className="text-xs">kg</span>
                </div>
                <div className="text-[9.5px] text-[#71717A]">
                  IMC {formatCommaNumber(reportDraft.imc, 1)}
                </div>
              </div>

              {/* Cintura */}
              <div className={cn('bg-[#FAFAFA] border border-[#E4E4E7] border-t-[3px] rounded-lg p-2.5', TONE_TOP_BORDER[waistStatus])}>
                <div className={cn('text-[9px] font-bold uppercase', TONE_TEXT[waistStatus])}>
                  {TONE_BADGE_LABEL[waistStatus]}
                </div>
                <div className="text-[11px] font-semibold text-[#18181B]">Cintura</div>
                <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-0.5">
                  <NumericField
                    value={reportDraft.cintura_cm}
                    isEditing={isEditing}
                    onChange={(v) => updateField('cintura_cm', v)}
                    decimals={1}
                    zeroAsDash
                    inputClassName="w-14 text-sm"
                  />
                  {(isEditing || reportDraft.cintura_cm > 0) && <span className="text-xs">cm</span>}
                </div>
                <div className="text-[9.5px] text-[#71717A]">
                  {reportDraft.cintura_cm > 0 ? 'abdomen' : 'sin dato'}
                </div>
              </div>

              {/* Constancia */}
              <div className={cn('bg-[#FAFAFA] border border-[#E4E4E7] border-t-[3px] rounded-lg p-2.5', TONE_TOP_BORDER[consistencyTone])}>
                <div className={cn('text-[9px] font-bold uppercase', TONE_TEXT[consistencyTone])}>
                  {TONE_BADGE_LABEL[consistencyTone]}
                </div>
                <div className="text-[11px] font-semibold text-[#18181B]">Constancia</div>
                <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-0.5">
                  <NumericField
                    value={reportDraft.constancia_pct}
                    isEditing={isEditing}
                    onChange={(v) => updateField('constancia_pct', v)}
                    step="1"
                    decimals={0}
                    inputClassName="w-14 text-sm"
                  />
                  <span className="text-xs">%</span>
                </div>
                <div className="text-[9.5px] text-[#71717A]">sesiones hechas</div>
              </div>

              {/* Molestias */}
              <div className={cn('bg-[#FAFAFA] border border-[#E4E4E7] border-t-[3px] rounded-lg p-2.5', TONE_TOP_BORDER[painTone])}>
                <div className={cn('text-[9px] font-bold uppercase', TONE_TEXT[painTone])}>
                  {TONE_BADGE_LABEL[painTone]}
                </div>
                <div className="text-[11px] font-semibold text-[#18181B]">Molestias</div>
                <div className="text-base font-extrabold text-[#18181B] mt-1">
                  {isEditing ? (
                    <NumericField
                      value={reportDraft.molestias_max_eva}
                      isEditing={isEditing}
                      onChange={(v) => updateField('molestias_max_eva', v)}
                      step="1"
                      decimals={0}
                      inputClassName="w-14 text-sm"
                    />
                  ) : reportDraft.molestias_max_eva <= 0 ? (
                    'Ninguna'
                  ) : (
                    `EVA ${reportDraft.molestias_max_eva}`
                  )}
                </div>
                <div className="text-[9.5px] text-[#71717A]">máximo del periodo</div>
              </div>
            </div>
          </section>

          {/* TU PROGRESO */}
          <section>
            <div className="flex items-baseline justify-between mb-2">
              <h3 className="text-[15px] font-extrabold text-[#18181B]">Tu progreso</h3>
              <span className="text-[11px] text-[#71717A]">
                Comparado contigo mismo, desde tu primera evaluación
              </span>
            </div>

            <div className="border-y border-[#E4E4E7]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] text-[9.5px] font-bold uppercase tracking-wider text-[#71717A]">
                    <th className="py-2 pr-3">QUÉ MEDIMOS</th>
                    <th className="py-2 px-3 text-center">
                      <div>INICIO</div>
                      <div className="font-normal normal-case text-[#A1A1AA]">
                        {reportDraft.fecha_inicio}
                      </div>
                    </th>
                    <th className="py-2 px-3 text-center">
                      <div>SEMANA {reportDraft.semana_actual}</div>
                      <div className="font-normal normal-case text-[#A1A1AA]">
                        {reportDraft.fecha_evaluacion_actual}
                      </div>
                    </th>
                    <th className="py-2 pl-3 text-right">CAMBIO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F4F5] text-xs">
                  {progressRows.map((row) => {
                    const change = getMetricChange(row.current, row.initial, row.lowerIsBetter);
                    return (
                      <tr key={row.key}>
                        <td className="py-2.5 pr-3">
                          <div className="font-bold text-[#18181B]">{row.title}</div>
                          <div className="text-[10px] text-[#71717A] leading-snug mt-0.5">
                            {row.desc}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#52525B]">
                          {row.initial !== null && row.initial > 0
                            ? formatCommaNumber(row.initial, row.decimals)
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#18181B]">
                          <NumericField
                            value={row.current}
                            isEditing={isEditing}
                            onChange={(v) => updateField(row.key, v)}
                            step={row.step}
                            decimals={row.decimals}
                            zeroAsDash
                            inputClassName="w-16 text-xs"
                          />
                        </td>
                        <td className={cn('py-2.5 pl-3 text-right font-bold', TONE_TEXT[change.tone])}>
                          {change.text}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-[10px] text-[#71717A] mt-2 leading-relaxed">
              Un guion (—) significa que esa prueba no tocaba en esa fecha. En las pruebas, verde:
              mejoraste más de 5% · amarillo: cambio menor a 5% (variación normal) · rojo: bajaste
              más de 5%. En peso y cintura, verde si te acercas a tu meta.
            </p>
          </section>

          {/* TU ALIMENTACIÓN PARA ESTE OBJETIVO */}
          <section>
            <div className="flex items-baseline justify-between mb-2">
              <h3 className="text-[15px] font-extrabold text-[#18181B]">
                Tu alimentación para este objetivo
              </h3>
              <span className="text-[11px] text-[#71717A]">
                Calculada con tu peso y tu plan actual
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Energía */}
              <div className="bg-[#F4F4F5] rounded-lg p-3">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717A]">
                  ENERGÍA AL DÍA
                </div>
                <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-1">
                  <NumericField
                    value={reportDraft.energia_kcal}
                    isEditing={isEditing}
                    onChange={(v) => updateField('energia_kcal', v)}
                    step="10"
                    decimals={0}
                    zeroAsDash
                    inputClassName="w-16 text-sm"
                  />
                  {(isEditing || reportDraft.energia_kcal > 0) && (
                    <span className="text-xs font-bold">kcal</span>
                  )}
                </div>
                <div className="text-[10px] text-[#52525B] mt-1 leading-snug">
                  {isEditing ? (
                    <span className="flex items-center gap-1">
                      Mín:
                      <NumericField
                        value={reportDraft.energia_min_kcal}
                        isEditing={isEditing}
                        onChange={(v) => updateField('energia_min_kcal', v)}
                        step="10"
                        decimals={0}
                        inputClassName="w-16 text-[11px]"
                      />
                      kcal
                    </span>
                  ) : reportDraft.energia_kcal > 0 ? (
                    `Mínimo recomendado: ${reportDraft.energia_min_kcal} kcal al día.`
                  ) : (
                    'Completa tu peso y estatura para calcularla.'
                  )}
                </div>
              </div>

              {/* Proteína */}
              <div className="bg-[#F4F4F5] rounded-lg p-3">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717A]">
                  PROTEÍNA AL DÍA
                </div>
                <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-1 flex-wrap">
                  <NumericField
                    value={reportDraft.proteina_min_g}
                    isEditing={isEditing}
                    onChange={(v) => updateField('proteina_min_g', v)}
                    step="1"
                    decimals={0}
                    inputClassName="w-14 text-xs"
                  />
                  <span>–</span>
                  <NumericField
                    value={reportDraft.proteina_max_g}
                    isEditing={isEditing}
                    onChange={(v) => updateField('proteina_max_g', v)}
                    step="1"
                    decimals={0}
                    inputClassName="w-14 text-xs"
                  />
                  <span className="text-xs">g</span>
                </div>
                <p className="text-[10px] text-[#52525B] mt-1 leading-snug">
                  Repara y construye músculo. Repártela en tus comidas y suma 20–40 g después de
                  entrenar.
                </p>
              </div>

              {/* Carbohidratos */}
              <div className="bg-[#F4F4F5] rounded-lg p-3">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717A]">
                  CARBOHIDRATOS AL DÍA
                </div>
                <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-1 flex-wrap">
                  <NumericField
                    value={reportDraft.carbohidratos_min_g}
                    isEditing={isEditing}
                    onChange={(v) => updateField('carbohidratos_min_g', v)}
                    step="1"
                    decimals={0}
                    inputClassName="w-14 text-xs"
                  />
                  <span>–</span>
                  <NumericField
                    value={reportDraft.carbohidratos_max_g}
                    isEditing={isEditing}
                    onChange={(v) => updateField('carbohidratos_max_g', v)}
                    step="1"
                    decimals={0}
                    inputClassName="w-14 text-xs"
                  />
                  <span className="text-xs">g</span>
                </div>
                <p className="text-[10px] text-[#52525B] mt-1 leading-snug">
                  Tu combustible para entrenar. Más en días largos; nunca menos de{' '}
                  {reportDraft.carbohidratos_min_g} g en días de descanso.
                </p>
              </div>

              {/* Agua */}
              <div className="bg-[#F4F4F5] rounded-lg p-3">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717A]">
                  AGUA AL DÍA
                </div>
                <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-1">
                  <NumericField
                    value={reportDraft.agua_litros}
                    isEditing={isEditing}
                    onChange={(v) => updateField('agua_litros', v)}
                    step="0.1"
                    decimals={1}
                    inputClassName="w-14 text-xs"
                  />
                  <span className="text-xs">L</span>
                </div>
                <p className="text-[10px] text-[#52525B] mt-1 leading-snug">
                  Entre bebidas y comida. Después de entrenar, repón 1,5 veces el peso que
                  perdiste.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ================= PAGE 2 ================= */}
      <div className="max-w-[920px] mx-auto bg-white text-[#18181B] rounded-lg shadow-xl overflow-hidden border border-[#E4E4E7] print:shadow-none print:border-0">
        <ReportPageHeader
          compact
          subtitleLeft={`Informe de evaluación · ${reportDraft.fecha_reporte}`}
          titleRight={reportDraft.paciente_nombre}
          subtitleRight=""
        />

        <div className="p-6 space-y-5">
          {/* CUERPO */}
          <section>
            <div className="flex items-baseline justify-between border-b border-[#E4E4E7] pb-1.5 mb-3">
              <h3 className="text-base font-extrabold text-[#18181B]">Cuerpo</h3>
              <span className="text-[11px] text-[#71717A]">Peso: registro semanal</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-6">
                <div className="text-xs font-bold text-[#18181B] mb-2">
                  Tu peso semana a semana
                </div>
                <WeeklyWeightChart
                  points={reportDraft.peso_semanal}
                  metaSaludable={metaSaludable}
                />
              </div>

              <div className="md:col-span-6 space-y-3">
                {/* Cintura / Estatura */}
                <div className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#71717A]">
                    <span>
                      CINTURA ÷ ESTATURA ·{' '}
                      {reportDraft.cintura_cm > 0
                        ? `${formatCommaNumber(reportDraft.cintura_cm, 1)} cm`
                        : 'SIN DATO'}
                    </span>
                  </div>
                  <div className="mt-2 relative">
                    {waistMarkerPct !== null && (
                      <div
                        className="absolute -top-2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#18181B] border-2 border-white shadow"
                        style={{ left: `${waistMarkerPct}%` }}
                      />
                    )}
                    <div className="h-2.5 w-full rounded-full overflow-hidden flex">
                      <div className="h-full bg-[#86EFAC]" style={{ width: '40%' }} />
                      <div className="h-full bg-[#FDE68A]" style={{ width: '32%' }} />
                      <div className="h-full bg-[#FCA5A5]" style={{ width: '28%' }} />
                    </div>
                    <div className="grid grid-cols-3 text-[10px] font-semibold text-[#3F3F46] mt-1 text-center">
                      <div>
                        Riesgo bajo <span className="text-[#71717A] font-normal">85</span>
                      </div>
                      <div>
                        Aumentado <span className="text-[#71717A] font-normal">102</span>
                      </div>
                      <div>Alto</div>
                    </div>
                  </div>
                  <p className="text-[10px] text-[#52525B] mt-2 leading-snug">
                    Mide la grasa del abdomen, la que más afecta al corazón. Con tu estatura, el
                    riesgo es bajo con menos de 85 cm.
                  </p>
                </div>

                {/* Grasa Corporal (Editable) */}
                <div className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#71717A]">
                    GRASA CORPORAL
                  </div>
                  <div className="text-xl font-extrabold text-[#18181B] mt-1 flex items-center gap-1">
                    <NumericField
                      value={reportDraft.grasa_corporal_pct}
                      isEditing={isEditing}
                      onChange={(v) => updateField('grasa_corporal_pct', v)}
                      decimals={1}
                      inputClassName="w-16 text-base"
                    />
                    <span>%</span>
                  </div>
                  <div className="text-[10px] text-[#52525B] mt-1 leading-snug">
                    Qué parte de tu peso es grasa. Sale de tu informe de bioimpedancia
                    {isEditing ? (
                      <span className="inline-flex items-center gap-1 ml-1">
                        (equipo:
                        <input
                          type="text"
                          value={reportDraft.equipo_bioimpedancia}
                          onChange={(e) => updateField('equipo_bioimpedancia', e.target.value)}
                          className="bg-sky-50 border border-sky-400 rounded px-1.5 py-0.5 text-[10px] text-[#18181B] w-28"
                        />
                        )
                      </span>
                    ) : reportDraft.equipo_bioimpedancia ? (
                      ` (${reportDraft.equipo_bioimpedancia})`
                    ) : (
                      ''
                    )}
                    ; el rango de referencia es el que indica ese equipo.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SALUD Y SEGURIDAD + CONSTANCIA */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Salud y seguridad (Editable) */}
            <section className="md:col-span-6 space-y-3">
              <div className="flex items-baseline justify-between border-b border-[#E4E4E7] pb-1">
                <h3 className="text-[15px] font-extrabold text-[#18181B]">Salud y seguridad</h3>
                <span className="text-[10.5px] text-[#71717A]">En este periodo</span>
              </div>

              <div>
                <div className="grid grid-cols-12 text-[9px] font-bold uppercase text-[#71717A] border-b border-[#E4E4E7] pb-1">
                  <div className="col-span-5">MOLESTIAS</div>
                  <div className="col-span-2 text-center">VECES</div>
                  <div className="col-span-2 text-center">MÁX.</div>
                  <div className="col-span-3 text-right">TIPO / PLAN</div>
                </div>

                {reportDraft.molestias_lista.length === 0 ? (
                  <div className="py-2 text-[11px] text-[#52525B] border-b border-[#F4F4F5]">
                    Ninguna molestia registrada en este periodo.
                  </div>
                ) : (
                  <div className="divide-y divide-[#F4F4F5]">
                    {reportDraft.molestias_lista.map((m, idx) => (
                      <div key={idx} className="py-1.5 grid grid-cols-12 gap-1 items-center text-[11px]">
                        {isEditing ? (
                          <>
                            <input
                              type="text"
                              value={m.zona}
                              placeholder="Zona"
                              onChange={(e) => {
                                const next = [...reportDraft.molestias_lista];
                                next[idx] = { ...next[idx], zona: e.target.value };
                                updateField('molestias_lista', next);
                              }}
                              className="col-span-5 bg-sky-50 border border-sky-400 rounded px-1.5 py-0.5 text-[11px]"
                            />
                            <input
                              type="number"
                              value={m.veces}
                              onChange={(e) => {
                                const next = [...reportDraft.molestias_lista];
                                next[idx] = { ...next[idx], veces: Number(e.target.value) || 0 };
                                updateField('molestias_lista', next);
                              }}
                              className="col-span-2 bg-sky-50 border border-sky-400 rounded px-1 py-0.5 text-[11px] text-center"
                            />
                            <input
                              type="number"
                              value={m.max_eva}
                              onChange={(e) => {
                                const next = [...reportDraft.molestias_lista];
                                next[idx] = { ...next[idx], max_eva: Number(e.target.value) || 0 };
                                updateField('molestias_lista', next);
                              }}
                              className="col-span-2 bg-sky-50 border border-sky-400 rounded px-1 py-0.5 text-[11px] text-center"
                            />
                            <div className="col-span-3 flex items-center gap-1">
                              <input
                                type="text"
                                value={m.tipo}
                                placeholder="Tipo"
                                onChange={(e) => {
                                  const next = [...reportDraft.molestias_lista];
                                  next[idx] = { ...next[idx], tipo: e.target.value };
                                  updateField('molestias_lista', next);
                                }}
                                className="w-full bg-sky-50 border border-sky-400 rounded px-1 py-0.5 text-[10px]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  updateField(
                                    'molestias_lista',
                                    reportDraft.molestias_lista.filter((_, i) => i !== idx)
                                  );
                                }}
                                className="text-red-500 hover:text-red-700"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="col-span-5 font-semibold text-[#18181B]">{m.zona}</div>
                            <div className="col-span-2 text-center">{m.veces}</div>
                            <div className="col-span-2 text-center font-bold">{m.max_eva}/10</div>
                            <div className="col-span-3 text-right text-[#52525B]">{m.tipo}</div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {isEditing && (
                  <button
                    type="button"
                    onClick={() =>
                      updateField('molestias_lista', [
                        ...reportDraft.molestias_lista,
                        { zona: '', tipo: 'articulación', veces: 1, max_eva: 2 },
                      ])
                    }
                    className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-semibold text-sky-700 hover:text-sky-900"
                  >
                    <Plus size={12} /> Agregar molestia
                  </button>
                )}

                <div className="mt-2.5 space-y-2 text-[11px] border-t border-[#E4E4E7] pt-2">
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-5 text-[#52525B]">Cuestionario de salud</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={reportDraft.cuestionario_salud_msg}
                        onChange={(e) => updateField('cuestionario_salud_msg', e.target.value)}
                        className="col-span-7 bg-sky-50 border border-sky-400 rounded px-2 py-1 text-[11px]"
                      />
                    ) : (
                      <span className="col-span-7 font-semibold text-[#18181B]">
                        {reportDraft.cuestionario_salud_msg}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-5 text-[#52525B]">Señales de alarma</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={reportDraft.senales_alarma_msg}
                        onChange={(e) => updateField('senales_alarma_msg', e.target.value)}
                        className="col-span-7 bg-sky-50 border border-sky-400 rounded px-2 py-1 text-[11px]"
                      />
                    ) : (
                      <span className="col-span-7 font-semibold text-[#18181B]">
                        {reportDraft.senales_alarma_msg}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 text-[10.5px] text-[#78350F] leading-relaxed">
                <div className="font-bold text-[#92400E] mb-1">Cuándo consultar a un especialista</div>
                <ul className="space-y-1">
                  <li>• <strong>Dolor de 5 o 6 de 10:</strong> suspendemos el impacto; si dura más de 3 días, consulta.</li>
                  <li>• <strong>Dolor de 7 o más, hinchazón o dolor del hueso al presionar:</strong> deja de entrenar y consulta.</li>
                  <li>• <strong>Dolor de pecho, desmayo, palpitaciones o falta de aire en reposo:</strong> detén el ejercicio y llama al 911.</li>
                </ul>
              </div>
            </section>

            {/* Constancia (Editable) */}
            <section className="md:col-span-6 space-y-3">
              <div className="flex items-baseline justify-between border-b border-[#E4E4E7] pb-1">
                <h3 className="text-[15px] font-extrabold text-[#18181B]">Constancia</h3>
                <span className="text-[10.5px] text-[#71717A]">Desde {reportDraft.fecha_inicio}</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-[#F4F4F5] rounded-lg p-3">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717A]">
                    SESIONES HECHAS
                  </div>
                  <div className="text-base font-extrabold text-[#18181B] mt-1 flex items-center gap-1 flex-wrap">
                    <NumericField
                      value={reportDraft.sesiones_hechas}
                      isEditing={isEditing}
                      onChange={(v) => updateField('sesiones_hechas', v)}
                      step="1"
                      decimals={0}
                      inputClassName="w-12 text-xs"
                    />
                    <span>de</span>
                    <NumericField
                      value={reportDraft.sesiones_programadas}
                      isEditing={isEditing}
                      onChange={(v) => updateField('sesiones_programadas', v)}
                      step="1"
                      decimals={0}
                      inputClassName="w-12 text-xs"
                    />
                    <span className={cn('text-xs font-bold ml-1', TONE_TEXT[consistencyTone])}>
                      {reportDraft.constancia_pct}%
                    </span>
                  </div>
                </div>

                <div className="bg-[#F4F4F5] rounded-lg p-3">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717A]">
                    TIEMPO ENTRENADO
                  </div>
                  <div className="text-base font-extrabold text-[#18181B] mt-1">
                    {isEditing ? (
                      <span className="inline-flex items-center gap-1 text-xs">
                        <NumericField
                          value={reportDraft.tiempo_entrenado_min}
                          isEditing={isEditing}
                          onChange={(v) => updateField('tiempo_entrenado_min', v)}
                          step="1"
                          decimals={0}
                          inputClassName="w-16 text-xs"
                        />
                        <span>min</span>
                      </span>
                    ) : (
                      formatMinutesToHours(reportDraft.tiempo_entrenado_min)
                    )}
                  </div>
                </div>
              </div>

              <ConsistencyBarChart bars={reportDraft.constancia_semanal} />

              <p className="text-[10.5px] text-[#52525B]">
                Con 75% o más de sesiones hechas, el plan puede seguir subiendo.
              </p>
            </section>
          </div>

          {/* TUS SIGUIENTES PASOS */}
          <section>
            <div className="flex items-baseline justify-between border-b border-[#E4E4E7] pb-1.5 mb-3">
              <h3 className="text-[15px] font-extrabold text-[#18181B]">Tus siguientes pasos</h3>
              <span className="text-[10.5px] text-[#71717A]">
                Repetir las pruebas es lo que nos permite medir tu avance
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Editable siguientes_pasos */}
              <div className="md:col-span-6 space-y-2.5">
                {reportDraft.siguientes_pasos.map((paso, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 border-b border-[#F4F4F5] pb-2 items-start"
                  >
                    {isEditing ? (
                      <>
                        <input
                          type="text"
                          value={paso.fecha}
                          placeholder="YYYY-MM-DD"
                          onChange={(e) => {
                            const next = [...reportDraft.siguientes_pasos];
                            next[idx] = { ...next[idx], fecha: e.target.value };
                            updateField('siguientes_pasos', next);
                          }}
                          className="col-span-3 bg-sky-50 border border-sky-400 rounded px-1.5 py-1 text-[11px] font-semibold"
                        />
                        <div className="col-span-8 space-y-1">
                          <input
                            type="text"
                            value={paso.titulo}
                            placeholder="Título"
                            onChange={(e) => {
                              const next = [...reportDraft.siguientes_pasos];
                              next[idx] = { ...next[idx], titulo: e.target.value };
                              updateField('siguientes_pasos', next);
                            }}
                            className="w-full bg-sky-50 border border-sky-400 rounded px-1.5 py-1 text-[11px] font-bold"
                          />
                          <input
                            type="text"
                            value={paso.descripcion}
                            placeholder="Descripción"
                            onChange={(e) => {
                              const next = [...reportDraft.siguientes_pasos];
                              next[idx] = { ...next[idx], descripcion: e.target.value };
                              updateField('siguientes_pasos', next);
                            }}
                            className="w-full bg-sky-50 border border-sky-400 rounded px-1.5 py-1 text-[10.5px]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'siguientes_pasos',
                              reportDraft.siguientes_pasos.filter((_, i) => i !== idx)
                            )
                          }
                          className="col-span-1 text-red-500 hover:text-red-700 pt-1"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="col-span-3 text-[11px] font-bold text-[#E8622A]">
                          {formatShortDateEs(paso.fecha)}
                        </div>
                        <div className="col-span-9">
                          <div className="text-[11.5px] font-bold text-[#18181B]">{paso.titulo}</div>
                          <div className="text-[10.5px] text-[#52525B] leading-snug">
                            {paso.descripcion}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}

                {isEditing && (
                  <button
                    type="button"
                    onClick={() =>
                      updateField('siguientes_pasos', [
                        ...reportDraft.siguientes_pasos,
                        { fecha: '2026-12-24', titulo: '', descripcion: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900"
                  >
                    <Plus size={12} /> Agregar siguiente paso
                  </button>
                )}
              </div>

              {/* Static measurement guide */}
              <div className="md:col-span-6 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-3.5 text-[10.5px] text-[#52525B] space-y-2.5 leading-snug">
                <div>
                  <div className="font-bold text-[#18181B] mb-1">
                    Cómo pesarte para que el dato sirva
                  </div>
                  <ol className="space-y-0.5 list-decimal list-inside">
                    <li>Una vez por semana, siempre el mismo día.</li>
                    <li>En la mañana: al despertar, después de ir al baño y antes de comer o beber.</li>
                    <li>Sin zapatos y con la menor ropa posible.</li>
                    <li>Siempre en la misma balanza, sobre piso firme y plano, sin alfombra.</li>
                    <li>Nunca justo después de entrenar: perdiste agua y el número engaña.</li>
                    <li>Fíjate en la tendencia de varias semanas, no en un solo día.</li>
                  </ol>
                </div>
                <div>
                  <div className="font-bold text-[#18181B] mb-0.5">Cómo medir tu cintura</div>
                  <p>
                    De pie y relajado, con el abdomen descubierto. Pasa la cinta a medio camino entre
                    la última costilla y el borde de la cadera (cerca del ombligo), sin apretar, al
                    final de una exhalación normal.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* COMENTARIOS DEL ESPECIALISTA */}
          <section className="border border-[#E4E4E7] rounded-lg p-4 bg-white">
            <div className="text-xs font-extrabold text-[#18181B] mb-2">
              Comentarios del especialista
            </div>

            {isEditing ? (
              <textarea
                rows={3}
                value={reportDraft.observaciones_especialista}
                onChange={(e) => updateField('observaciones_especialista', e.target.value)}
                placeholder="Escribe las observaciones clínicas del especialista..."
                className="w-full bg-sky-50 border border-sky-400 rounded p-2 text-xs text-[#18181B] outline-none focus:ring-2 focus:ring-sky-500"
              />
            ) : (
              <p className="text-xs text-[#27272A] min-h-[42px] whitespace-pre-wrap leading-relaxed">
                {reportDraft.observaciones_especialista || 'Sin comentarios registrados.'}
              </p>
            )}

            <div className="mt-4 pt-2 border-t border-[#F4F4F5] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px] text-[#52525B]">
              <div className="flex items-center gap-2">
                <span>Nombre y especialidad:</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={reportDraft.nombre_especialista_firma}
                    onChange={(e) => updateField('nombre_especialista_firma', e.target.value)}
                    placeholder="Dr. Nombre · Especialidad"
                    className="flex-1 bg-sky-50 border border-sky-400 rounded px-2 py-0.5 text-[11px] text-[#18181B]"
                  />
                ) : (
                  <span className="font-semibold text-[#18181B] border-b border-[#D4D4D8] flex-1 pb-0.5">
                    {reportDraft.nombre_especialista_firma || '\u00A0'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span>Fecha y firma:</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={reportDraft.fecha_firma}
                    onChange={(e) => updateField('fecha_firma', e.target.value)}
                    placeholder="10 dic 2026"
                    className="flex-1 bg-sky-50 border border-sky-400 rounded px-2 py-0.5 text-[11px] text-[#18181B]"
                  />
                ) : (
                  <span className="font-semibold text-[#18181B] border-b border-[#D4D4D8] flex-1 pb-0.5">
                    {reportDraft.fecha_firma || '\u00A0'}
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* FOOTER */}
          <footer className="text-[9.5px] text-[#71717A] leading-relaxed border-t border-[#E4E4E7] pt-3">
            <strong>De dónde salen estos datos:</strong> tu objetivo y tu plan, tus evaluaciones en
            la app, las sesiones que registraste, tu peso y cintura, y el informe de bioimpedancia que
            cargaste. Tu progreso se compara con tus propios resultados; los rangos de peso, índice
            de masa corporal y cintura son los de la Organización Mundial de la Salud y estudios
            publicados. Este informe no reemplaza una consulta médica. Se comparte con tu
            especialista con tu permiso (LOPDP); puedes retirarlo desde tu perfil.
          </footer>
        </div>
      </div>
    </div>
  );
};
