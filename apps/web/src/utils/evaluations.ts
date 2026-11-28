import type { Evaluation, Exercise } from '@calisthenics/shared';
import { addDays } from './dates';

// Ejercicio con peso: la métrica es el peso máximo; si no, las repeticiones (docs 06 §6.1).
export type Metric = 'weight' | 'reps';

export function metricOf(exercise: Exercise | undefined): Metric {
  return exercise?.isWeighted ? 'weight' : 'reps';
}

export function valueOf(evaluation: Evaluation, metric: Metric): number | null {
  return metric === 'weight' ? evaluation.maxWeight : evaluation.maxReps;
}

export interface SeriesPoint {
  id: number;
  date: string;
  value: number;
  // Cálculo en cliente: supera a todas las marcas anteriores de la serie. La primera nunca es récord.
  record: boolean;
  notes: string | null;
}

// Serie cronológica de un ejercicio. Ignora evaluaciones sin el valor de la métrica.
export function seriesFor(evaluations: Evaluation[], exerciseId: number, metric: Metric): SeriesPoint[] {
  const rows = evaluations
    .flatMap((e) => {
      const value = valueOf(e, metric);
      return e.exerciseId === exerciseId && value !== null ? [{ e, value }] : [];
    })
    .sort((a, b) => a.e.registerDate.localeCompare(b.e.registerDate) || a.e.id - b.e.id);
  let best: number | null = null;
  return rows.map(({ e, value }) => {
    const record = best !== null && value > best;
    best = best === null ? value : Math.max(best, value);
    return { id: e.id, date: e.registerDate, value, record, notes: e.notes };
  });
}

export interface RecordHighlight {
  exerciseId: number;
  metric: Metric;
  date: string;
  value: number;
}

export interface GrowthHighlight {
  exerciseId: number;
  metric: Metric;
  percent: number;
}

export interface ProgressSummary {
  lastRecord: RecordHighlight | null;
  mostEvolved: GrowthHighlight | null;
  recentCount: number;
}

// Resumen de "Mi progreso". recentDays: ventana para contar evaluaciones recientes.
export function progressSummary(
  evaluations: Evaluation[],
  exercises: Exercise[],
  today: string,
  recentDays = 30,
): ProgressSummary {
  let lastRecord: RecordHighlight | null = null;
  let mostEvolved: GrowthHighlight | null = null;

  const exerciseIds = [...new Set(evaluations.map((e) => e.exerciseId))];
  for (const exerciseId of exerciseIds) {
    const exercise = exercises.find((e) => e.id === exerciseId);
    const metric = metricOf(exercise);
    const series = seriesFor(evaluations, exerciseId, metric);
    if (series.length === 0) {
      continue;
    }
    for (const point of series) {
      if (point.record && (lastRecord === null || point.date >= lastRecord.date)) {
        lastRecord = { exerciseId, metric, date: point.date, value: point.value };
      }
    }
    const first = series[0].value;
    const last = series[series.length - 1].value;
    // Solo mejoras: un ejercicio que empeora no se presenta como "más evolucionado".
    if (series.length >= 2 && first > 0) {
      const percent = ((last - first) / first) * 100;
      if (percent > 0 && (mostEvolved === null || percent > mostEvolved.percent)) {
        mostEvolved = { exerciseId, metric, percent };
      }
    }
  }

  // Ventana inclusiva: hoy cuenta como día 1.
  const since = addDays(today, -(recentDays - 1));
  const recentCount = evaluations.filter((e) => e.registerDate >= since && e.registerDate <= today).length;
  return { lastRecord, mostEvolved, recentCount };
}

// Resumen de inicio de coach (docs 06 §6.3). Ventana de 14 días.
export function coachReview(
  userIds: number[],
  evaluations: Evaluation[],
  today: string,
  recentDays = 14,
): { recent: number[]; stale: number[] } {
  const since = addDays(today, -(recentDays - 1));
  const recent: number[] = [];
  const stale: number[] = [];
  for (const userId of userIds) {
    const hasRecent = evaluations.some((e) => e.userId === userId && e.registerDate >= since && e.registerDate <= today);
    (hasRecent ? recent : stale).push(userId);
  }
  return { recent, stale };
}
