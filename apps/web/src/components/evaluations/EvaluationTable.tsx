import { Badge, Group, Text } from '@mantine/core';
import type { Evaluation } from '@calisthenics/shared';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../i18n/useLanguage';
import { colorTokens } from '../../theme';
import { formatDate } from '../../utils/dates';
import { ResponsiveList } from '../common/ResponsiveList';

interface EvaluationTableProps {
  // Todas las marcas del ejercicio, ya ordenadas (más reciente primero).
  rows: Evaluation[];
  // Marcas que son récord en la métrica de la gráfica.
  recordIds: Set<number>;
}

// Historial completo del ejercicio: reps y peso en columnas separadas, así ninguna marca queda oculta.
export function EvaluationTable({ rows, recordIds }: EvaluationTableProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const dash = '—';

  const dateCell = (e: Evaluation) => (
    <Group gap="xs" wrap="nowrap">
      <Text size="sm">{formatDate(e.registerDate, language)}</Text>
      {recordIds.has(e.id) && (
        <Badge color={colorTokens.accent} variant="light">
          ▲ {t('evaluations.record')}
        </Badge>
      )}
    </Group>
  );

  return (
    <ResponsiveList
      items={rows}
      getKey={(e) => e.id}
      columns={[
        { key: 'date', header: t('evaluations.colDate'), cell: dateCell },
        { key: 'reps', header: t('evaluations.colReps'), align: 'right', cell: (e) => (e.maxReps ?? dash) },
        { key: 'weight', header: t('evaluations.colWeight'), align: 'right', cell: (e) => (e.maxWeight ?? dash) },
        { key: 'notes', header: t('evaluations.colNotes'), cell: (e) => e.notes ?? dash },
      ]}
      card={(e) => (
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <div>
            {dateCell(e)}
            {e.notes && <Text size="sm">{e.notes}</Text>}
          </div>
          <Text size="sm" fw={500} ta="right">
            {e.maxReps ?? dash} {t('evaluations.unitReps')} · {e.maxWeight ?? dash} {t('evaluations.unitWeight')}
          </Text>
        </Group>
      )}
    />
  );
}
