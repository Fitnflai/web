import type {
  InformeEvaluacionMolestia,
  InformeEvaluacionSiguientePaso,
  UpdateInformeEvaluacionPayload,
} from '@/services/endpoints/users';

export type StatusTone = 'green' | 'amber' | 'red' | 'gray';

export interface WeeklyWeightPoint {
  label: string;
  peso: number;
}

export interface WeeklyConsistencyBar {
  label: string;
  hechas: number;
  programadas: number;
  pct: number;
}

export interface EvaluationReportData extends UpdateInformeEvaluacionPayload {
  id_reporte: string | null;
  fecha_reporte: string;
  paciente_nombre: string;
  genero: string;
  edad: number | null;
  estatura_m: number;
  ciudad: string;
  altitud_m: number;

  objetivo_titulo: string;
  fecha_objetivo: string;
  total_semanas: number;
  semana_actual: number;
  semanas_restantes: number;

  fecha_inicio: string;
  fecha_evaluacion_actual: string;
  inicio_resistencia_vo2: number | null;
  inicio_fuerza_piernas: number | null;
  inicio_fuerza_brazos: number | null;
  inicio_peso_kg: number | null;
  inicio_cintura_cm: number | null;

  peso_semanal: WeeklyWeightPoint[];
  constancia_semanal: WeeklyConsistencyBar[];
}

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export const formatCommaNumber = (value: number | null | undefined, decimals = 1): string => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const fixed = Number(value).toFixed(decimals);
  return fixed.replace('.', ',');
};

export const formatMinutesToHours = (totalMinutes: number | null | undefined): string => {
  if (!totalMinutes || totalMinutes <= 0) return '0 h 00';
  const mins = Math.round(totalMinutes);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} h ${String(m).padStart(2, '0')}`;
};

export const formatShortDateEs = (raw: string | null | undefined): string => {
  if (!raw) return '—';
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const monthIdx = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${day} ${MONTHS_ES[monthIdx]}`;
    }
  }
  return trimmed;
};

export const formatFullDateEs = (raw: string | null | undefined): string => {
  if (!raw) {
    const now = new Date();
    return `${now.getDate()} ${MONTHS_ES[now.getMonth()]} ${now.getFullYear()}`;
  }
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const year = isoMatch[1];
    const monthIdx = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${day} ${MONTHS_ES[monthIdx]} ${year}`;
    }
  }
  return trimmed;
};

export const getBmiCategory = (imc: number): { label: string; tone: StatusTone } => {
  if (!imc || imc <= 0) return { label: 'Sin dato', tone: 'gray' };
  if (imc < 18.5) return { label: 'Bajo peso', tone: 'amber' };
  if (imc < 25) return { label: 'Saludable', tone: 'green' };
  if (imc < 30) return { label: 'Sobrepeso', tone: 'amber' };
  return { label: 'Obesidad', tone: 'red' };
};

export const getWeightThresholds = (estaturaM: number) => {
  const h = estaturaM > 0 ? estaturaM : 1.7;
  const h2 = h * h;
  return {
    bajoPesoMax: Number((18.5 * h2).toFixed(1)),
    saludableMax: Number((25.0 * h2).toFixed(1)),
    sobrepesoMax: Number((30.0 * h2).toFixed(1)),
    metaSaludable: Number((24.9 * h2).toFixed(1)),
  };
};

export const getMetricChange = (
  current: number | null | undefined,
  initial: number | null | undefined,
  lowerIsBetter = false
): { text: string; tone: StatusTone } => {
  if (
    current === null ||
    current === undefined ||
    initial === null ||
    initial === undefined ||
    initial === 0 ||
    current === 0
  ) {
    return { text: '—', tone: 'gray' };
  }
  const diff = current - initial;
  const pct = (diff / initial) * 100;
  if (Math.abs(pct) < 0.05) return { text: '0%', tone: 'amber' };

  const sign = pct > 0 ? '+' : '';
  const text = `${sign}${pct.toFixed(1).replace('.', ',')}%`;

  if (lowerIsBetter) {
    if (diff < 0) return { text, tone: 'green' };
    if (pct <= 5) return { text, tone: 'amber' };
    return { text, tone: 'red' };
  }

  if (pct > 5) return { text, tone: 'green' };
  if (pct >= -5) return { text, tone: 'amber' };
  return { text, tone: 'red' };
};

const toNum = (val: unknown, fallback = 0): number => {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string') {
    const parsed = parseFloat(val.replace(',', '.').replace(/[^\d.-]/g, ''));
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
};

const normalizeHeightM = (patient: any, apiSource: any): number => {
  const raw = toNum(apiSource?.estatura_m ?? apiSource?.altura ?? patient?.altura, 1.7);
  if (raw > 3) return Number((raw / 100).toFixed(2));
  return raw > 0 ? raw : 1.7;
};

const normalizeGender = (raw: string | undefined): string => {
  if (!raw) return '—';
  const g = raw.trim().toLowerCase();
  if (g === 'f' || g === 'femenino' || g === 'female') return 'Femenino';
  if (g === 'm' || g === 'masculino' || g === 'male') return 'Masculino';
  return raw;
};

export const createFallbackEvaluationReport = (weekNum: number, patient: any): EvaluationReportData => {
  const estaturaM = normalizeHeightM(patient, null);
  const pesoActual = toNum(patient?.peso, 72.6);
  const imc = Number((pesoActual / (estaturaM * estaturaM)).toFixed(1));
  const { metaSaludable } = getWeightThresholds(estaturaM);
  const kgFaltantes = Number(Math.max(0, pesoActual - metaSaludable).toFixed(1));
  const totalSemanas = Math.max(5, weekNum + 3);
  const semanasRestantes = Math.max(0, totalSemanas - weekNum);

  return {
    id_reporte: null,
    fecha_reporte: formatFullDateEs(new Date().toISOString().slice(0, 10)),
    paciente_nombre: patient?.nombre || 'Paciente',
    genero: normalizeGender(patient?.genero),
    edad: patient?.edad ? toNum(patient.edad, 26) : 26,
    estatura_m: estaturaM,
    ciudad: patient?.ciudad || 'Managua',
    altitud_m: toNum(patient?.altitud, 540),

    objetivo_titulo: patient?.objetivo_principal || 'Prepararme para una competencia',
    fecha_objetivo: formatFullDateEs(patient?.fecha_objetivo || '2026-08-13'),
    total_semanas: totalSemanas,
    semana_actual: weekNum,
    semanas_restantes: semanasRestantes,

    fecha_inicio: '10 jul',
    fecha_evaluacion_actual: '24 jul',
    inicio_resistencia_vo2: 42.3,
    inicio_fuerza_piernas: 20,
    inicio_fuerza_brazos: null,
    inicio_peso_kg: pesoActual,
    inicio_cintura_cm: null,

    peso_semanal: [
      { label: 'Sem 1', peso: pesoActual },
    ],
    constancia_semanal: [
      { label: 'Sem 1', hechas: 4, programadas: 5, pct: 80 },
      { label: 'Sem 2', hechas: 0, programadas: 5, pct: 0 },
      { label: 'Sem 3', hechas: 0, programadas: 5, pct: 0 },
      { label: 'Sem 4', hechas: 0, programadas: 5, pct: 0 },
      { label: 'Sem 5', hechas: 0, programadas: 5, pct: 0 },
    ],

    peso_actual_kg: pesoActual,
    imc,
    kg_faltantes: kgFaltantes,
    ritmo_actual_semanas: 0,
    ritmo_actual_kg_sem: 0,
    ritmo_seguro_min_kg: 0.4,
    ritmo_seguro_max_kg: 0.7,

    resistencia_vo2: 42.3,
    fuerza_piernas: 20,
    fuerza_brazos: 0,
    cintura_cm: 0,
    constancia_pct: 17,
    molestias_max_eva: 0,

    energia_kcal: 2400,
    energia_min_kcal: 1920,
    proteina_min_g: 87,
    proteina_max_g: 145,
    carbohidratos_min_g: 218,
    carbohidratos_max_g: 363,
    agua_litros: 2.0,

    grasa_corporal_pct: 15.6,
    equipo_bioimpedancia: 'Technogym',

    molestias_lista: [],
    cuestionario_salud_msg: 'Sin señales que requieran evaluación médica previa (22/10/2026).',
    senales_alarma_msg: 'Ninguna reportada',

    sesiones_hechas: 4,
    sesiones_programadas: 23,
    tiempo_entrenado_min: 254,

    siguientes_pasos: [
      {
        fecha: '2026-07-24',
        titulo: 'Evaluación completa',
        descripcion: 'Resistencia (12 minutos corriendo), fuerza de piernas (silla 1 min) y fuerza de brazos.',
      },
      {
        fecha: '2026-07-24',
        titulo: 'Cintura',
        descripcion: 'Junto con la evaluación completa.',
      },
      {
        fecha: '2026-12-16',
        titulo: 'Peso',
        descripcion: 'Y luego cada semana. Mira cómo hacerlo abajo.',
      },
    ],

    observaciones_especialista: '',
    nombre_especialista_firma: '',
    fecha_firma: '',
  };
};

export const adaptEvaluationReport = (
  apiData: any,
  weekNum: number,
  patient: any
): EvaluationReportData => {
  const fallback = createFallbackEvaluationReport(weekNum, patient);
  if (!apiData || typeof apiData !== 'object') return fallback;

  const src = apiData.informe_evaluacion || apiData.informe || apiData.reporte || apiData;
  const estaturaM = normalizeHeightM(patient, src);
  const ca = apiData.composicion_actividad;

  const pesoActual = toNum(
    src.peso_actual_kg ?? ca?.peso_kg ?? apiData.peso_actual_kg ?? patient?.peso,
    fallback.peso_actual_kg
  );
  const imc = toNum(
    src.imc ?? apiData.imc ?? Number((pesoActual / (estaturaM * estaturaM)).toFixed(1)),
    fallback.imc
  );
  const { metaSaludable } = getWeightThresholds(estaturaM);
  const kgFaltantes = toNum(
    src.kg_faltantes ?? Math.max(0, Number((pesoActual - metaSaludable).toFixed(1))),
    fallback.kg_faltantes
  );

  const rawMolestias: any[] = Array.isArray(src.molestias_lista)
    ? src.molestias_lista
    : Array.isArray(apiData.historial_dolores)
    ? apiData.historial_dolores.map((d: any) => ({
        zona: d.zona || d.detalle || 'Molestia reportada',
        tipo: d.tipo || 'articulación',
        veces: toNum(d.veces, 1),
        max_eva: toNum(d.max_eva ?? d.intensidad, 0),
      }))
    : [];

  const molestiasLista: InformeEvaluacionMolestia[] = rawMolestias.map((m: any) => ({
    zona: String(m.zona || ''),
    tipo: String(m.tipo || ''),
    veces: toNum(m.veces, 1),
    max_eva: toNum(m.max_eva, 0),
  }));

  const rawPasos: any[] = Array.isArray(src.siguientes_pasos)
    ? src.siguientes_pasos
    : fallback.siguientes_pasos;

  const siguientesPasos: InformeEvaluacionSiguientePaso[] = rawPasos.map((p: any) => ({
    fecha: String(p.fecha || ''),
    titulo: String(p.titulo || ''),
    descripcion: String(p.descripcion || ''),
  }));

  const rawCompHistory: any[] = Array.isArray(apiData.historial_semanal_composicion_reporte)
    ? apiData.historial_semanal_composicion_reporte
    : Array.isArray(src.peso_semanal)
    ? src.peso_semanal
    : [];

  const pesoSemanal: WeeklyWeightPoint[] =
    rawCompHistory.length > 0
      ? rawCompHistory.map((item: any, idx: number) => ({
          label: item.semana_label || item.label || `Sem ${item.semana ?? idx + 1}`,
          peso: toNum(item.peso, pesoActual),
        }))
      : [{ label: `Sem ${weekNum}`, peso: pesoActual }];

  const totalSemanas = toNum(src.total_semanas ?? apiData.total_semanas, fallback.total_semanas);
  const semanaActual = toNum(src.semana_actual ?? weekNum, weekNum);

  const constanciaSemanal: WeeklyConsistencyBar[] = Array.isArray(src.constancia_semanal)
    ? src.constancia_semanal.map((b: any, idx: number) => ({
        label: b.label || `Sem ${idx + 1}`,
        hechas: toNum(b.hechas, 0),
        programadas: toNum(b.programadas, 5),
        pct: toNum(b.pct, 0),
      }))
    : Array.from({ length: Math.max(5, totalSemanas) }, (_, i) => {
        const sem = i + 1;
        const hechas = sem === semanaActual ? toNum(src.sesiones_hechas, fallback.sesiones_hechas) : 0;
        const programadas = toNum(src.sesiones_programadas_semana, 5);
        return {
          label: `Sem ${sem}`,
          hechas,
          programadas,
          pct: programadas > 0 ? Math.round((hechas / programadas) * 100) : 0,
        };
      });

  return {
    id_reporte: src.id_reporte || apiData.id_reporte || apiData.id || src.id || null,
    fecha_reporte: formatFullDateEs(src.fecha_reporte || apiData.fecha_reporte),
    paciente_nombre: src.paciente_nombre || patient?.nombre || fallback.paciente_nombre,
    genero: normalizeGender(src.genero || patient?.genero),
    edad: src.edad !== undefined ? toNum(src.edad, 26) : fallback.edad,
    estatura_m: estaturaM,
    ciudad: src.ciudad || patient?.ciudad || fallback.ciudad,
    altitud_m: toNum(src.altitud_m ?? patient?.altitud, fallback.altitud_m),

    objetivo_titulo: src.objetivo_titulo || patient?.objetivo_principal || fallback.objetivo_titulo,
    fecha_objetivo: formatFullDateEs(src.fecha_objetivo || patient?.fecha_objetivo || '2026-08-13'),
    total_semanas: totalSemanas,
    semana_actual: semanaActual,
    semanas_restantes: toNum(src.semanas_restantes, Math.max(0, totalSemanas - semanaActual)),

    fecha_inicio: formatShortDateEs(src.fecha_inicio || '10 jul'),
    fecha_evaluacion_actual: formatShortDateEs(src.fecha_evaluacion_actual || '24 jul'),
    inicio_resistencia_vo2: src.inicio_resistencia_vo2 !== undefined ? toNum(src.inicio_resistencia_vo2) : toNum(src.resistencia_vo2, 42.3),
    inicio_fuerza_piernas: src.inicio_fuerza_piernas !== undefined ? toNum(src.inicio_fuerza_piernas) : toNum(src.fuerza_piernas, 20),
    inicio_fuerza_brazos: src.inicio_fuerza_brazos !== undefined ? toNum(src.inicio_fuerza_brazos) : null,
    inicio_peso_kg: src.inicio_peso_kg !== undefined ? toNum(src.inicio_peso_kg) : pesoActual,
    inicio_cintura_cm: src.inicio_cintura_cm !== undefined ? toNum(src.inicio_cintura_cm) : null,

    peso_semanal: pesoSemanal,
    constancia_semanal: constanciaSemanal,

    peso_actual_kg: pesoActual,
    imc,
    kg_faltantes: kgFaltantes,
    ritmo_actual_semanas: toNum(src.ritmo_actual_semanas, 0),
    ritmo_actual_kg_sem: toNum(src.ritmo_actual_kg_sem, 0),
    ritmo_seguro_min_kg: toNum(src.ritmo_seguro_min_kg, 0.4),
    ritmo_seguro_max_kg: toNum(src.ritmo_seguro_max_kg, 0.7),

    resistencia_vo2: toNum(src.resistencia_vo2, fallback.resistencia_vo2),
    fuerza_piernas: toNum(src.fuerza_piernas, fallback.fuerza_piernas),
    fuerza_brazos: toNum(src.fuerza_brazos, 0),
    cintura_cm: toNum(src.cintura_cm, 0),
    constancia_pct: toNum(src.constancia_pct, fallback.constancia_pct),
    molestias_max_eva: toNum(src.molestias_max_eva, 0),

    energia_kcal: toNum(src.energia_kcal, fallback.energia_kcal),
    energia_min_kcal: toNum(src.energia_min_kcal, fallback.energia_min_kcal),
    proteina_min_g: toNum(src.proteina_min_g, fallback.proteina_min_g),
    proteina_max_g: toNum(src.proteina_max_g, fallback.proteina_max_g),
    carbohidratos_min_g: toNum(src.carbohidratos_min_g, fallback.carbohidratos_min_g),
    carbohidratos_max_g: toNum(src.carbohidratos_max_g, fallback.carbohidratos_max_g),
    agua_litros: toNum(src.agua_litros, fallback.agua_litros),

    grasa_corporal_pct: toNum(src.grasa_corporal_pct ?? ca?.porcentaje_grasa, fallback.grasa_corporal_pct),
    equipo_bioimpedancia: String(src.equipo_bioimpedancia || fallback.equipo_bioimpedancia),

    molestias_lista: molestiasLista,
    cuestionario_salud_msg: String(src.cuestionario_salud_msg || fallback.cuestionario_salud_msg),
    senales_alarma_msg: String(src.senales_alarma_msg || fallback.senales_alarma_msg),

    sesiones_hechas: toNum(src.sesiones_hechas, fallback.sesiones_hechas),
    sesiones_programadas: toNum(src.sesiones_programadas, fallback.sesiones_programadas),
    tiempo_entrenado_min: toNum(src.tiempo_entrenado_min, fallback.tiempo_entrenado_min),

    siguientes_pasos: siguientesPasos,

    observaciones_especialista: String(src.observaciones_especialista ?? apiData.mensaje_ia ?? ''),
    nombre_especialista_firma: String(src.nombre_especialista_firma ?? ''),
    fecha_firma: String(src.fecha_firma ?? ''),
  };
};

export const buildEvaluationPatchPayload = (
  data: EvaluationReportData
): UpdateInformeEvaluacionPayload => ({
  peso_actual_kg: Number(data.peso_actual_kg) || 0,
  imc: Number(data.imc) || 0,
  kg_faltantes: Number(data.kg_faltantes) || 0,
  ritmo_actual_semanas: Number(data.ritmo_actual_semanas) || 0,
  ritmo_actual_kg_sem: Number(data.ritmo_actual_kg_sem) || 0,
  ritmo_seguro_min_kg: Number(data.ritmo_seguro_min_kg) || 0,
  ritmo_seguro_max_kg: Number(data.ritmo_seguro_max_kg) || 0,

  resistencia_vo2: Number(data.resistencia_vo2) || 0,
  fuerza_piernas: Number(data.fuerza_piernas) || 0,
  fuerza_brazos: Number(data.fuerza_brazos) || 0,
  cintura_cm: Number(data.cintura_cm) || 0,
  constancia_pct: Number(data.constancia_pct) || 0,
  molestias_max_eva: Number(data.molestias_max_eva) || 0,

  energia_kcal: Number(data.energia_kcal) || 0,
  energia_min_kcal: Number(data.energia_min_kcal) || 0,
  proteina_min_g: Number(data.proteina_min_g) || 0,
  proteina_max_g: Number(data.proteina_max_g) || 0,
  carbohidratos_min_g: Number(data.carbohidratos_min_g) || 0,
  carbohidratos_max_g: Number(data.carbohidratos_max_g) || 0,
  agua_litros: Number(data.agua_litros) || 0,

  grasa_corporal_pct: Number(data.grasa_corporal_pct) || 0,
  equipo_bioimpedancia: data.equipo_bioimpedancia || '',

  molestias_lista: data.molestias_lista.map((m) => ({
    zona: m.zona,
    tipo: m.tipo,
    veces: Number(m.veces) || 0,
    max_eva: Number(m.max_eva) || 0,
  })),
  cuestionario_salud_msg: data.cuestionario_salud_msg || '',
  senales_alarma_msg: data.senales_alarma_msg || '',

  sesiones_hechas: Number(data.sesiones_hechas) || 0,
  sesiones_programadas: Number(data.sesiones_programadas) || 0,
  tiempo_entrenado_min: Number(data.tiempo_entrenado_min) || 0,

  siguientes_pasos: data.siguientes_pasos.map((p) => ({
    fecha: p.fecha,
    titulo: p.titulo,
    descripcion: p.descripcion,
  })),

  observaciones_especialista: data.observaciones_especialista || '',
  nombre_especialista_firma: data.nombre_especialista_firma || '',
  fecha_firma: data.fecha_firma || '',
});
