import { Group, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../i18n/useLanguage';
import { colorTokens } from '../../theme';
import { daysBetween, formatDate } from '../../utils/dates';
import type { SeriesPoint } from '../../utils/evaluations';

const WIDTH = 640;
const HEIGHT = 240;
const PAD = { left: 56, right: 16, top: 16, bottom: 32 };
const LINE = `var(--mantine-color-${colorTokens.primary}-6)`;
const RECORD = `var(--mantine-color-${colorTokens.accent}-6)`;

interface EvaluationChartProps {
  title: string;
  unit: string;
  points: SeriesPoint[];
}

// Gráfica de línea con fecha en X (proporcional al tiempo) y valor en Y.
// La tabla de la pestaña es el equivalente accesible, con todas las marcas.
export function EvaluationChart({ title, unit, points }: EvaluationChartProps) {
  const { t } = useTranslation();
  const language = useLanguage();

  if (points.length === 0) {
    return <Text c="dimmed">{t('evaluations.chartEmpty')}</Text>;
  }

  if (points.length === 1) {
    const [only] = points;
    return (
      <Text fw={600} size="lg">
        {t('evaluations.singlePoint', { value: only.value, unit, date: formatDate(only.date, language) })}
      </Text>
    );
  }

  const values = points.map((p) => p.value);
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const flat = maxV === minV;
  const range = flat ? 1 : maxV - minV;
  const days = points.map((p) => daysBetween(points[0].date, p.date));
  const spanDays = Math.max(...days, 1);

  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (days[i] / spanDays) * innerW;
  // Valores iguales: la línea va al centro, no pegada al eje.
  const y = (v: number) => (flat ? PAD.top + innerH / 2 : PAD.top + (1 - (v - minV) / range) * innerH);

  const coords = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const summary = t('evaluations.chartSummary', {
    count: points.length,
    min: minV,
    max: maxV,
    last: values[values.length - 1],
    unit,
  });

  return (
    <Stack gap="xs">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${title}. ${summary}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
      >
        <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={HEIGHT - PAD.bottom} stroke="currentColor" opacity={0.3} />
        <line x1={PAD.left} y1={HEIGHT - PAD.bottom} x2={WIDTH - PAD.right} y2={HEIGHT - PAD.bottom} stroke="currentColor" opacity={0.3} />
        {!flat && (
          <text x={PAD.left - 8} y={PAD.top + 4} textAnchor="end" fontSize={12} fill="currentColor">
            {maxV} {unit}
          </text>
        )}
        <text x={PAD.left - 8} y={HEIGHT - PAD.bottom} textAnchor="end" fontSize={12} fill="currentColor">
          {minV} {unit}
        </text>
        <text x={PAD.left} y={HEIGHT - 8} fontSize={12} fill="currentColor">
          {formatDate(points[0].date, language)}
        </text>
        <text x={WIDTH - PAD.right} y={HEIGHT - 8} textAnchor="end" fontSize={12} fill="currentColor">
          {formatDate(points[points.length - 1].date, language)}
        </text>

        <polyline points={coords} fill="none" stroke={LINE} strokeWidth={2} />
        {points.map((p, i) => (
          <circle
            key={p.id}
            cx={x(i)}
            cy={y(p.value)}
            r={p.record ? 7 : 5}
            fill={p.record ? RECORD : LINE}
            stroke="var(--mantine-color-body)"
            strokeWidth={2}
          >
            <title>{`${formatDate(p.date, language)}: ${p.value} ${unit}${p.record ? ` · ${t('evaluations.record')}` : ''}`}</title>
          </circle>
        ))}
      </svg>

      <Group gap="md">
        <Text size="sm" c={colorTokens.primary}>
          ● {t('evaluations.legendMark')}
        </Text>
        <Text size="sm" c={colorTokens.accent}>
          ▲ {t('evaluations.legendRecord')}
        </Text>
      </Group>
    </Stack>
  );
}
