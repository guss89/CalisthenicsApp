import { Box, Paper, Stack, Table } from '@mantine/core';
import type { ReactNode } from 'react';

export interface ListColumn<T> {
  key: string;
  header: ReactNode;
  cell: (item: T) => ReactNode;
  align?: 'left' | 'right';
}

interface ResponsiveListProps<T> {
  items: T[];
  columns: ListColumn<T>[];
  getKey: (item: T) => string | number;
  // Contenido de la tarjeta de cada elemento en móvil.
  card: (item: T) => ReactNode;
}

// Escritorio: tabla. Móvil (por debajo de sm): tarjetas. Mismos datos, dos presentaciones.
export function ResponsiveList<T>({ items, columns, getKey, card }: ResponsiveListProps<T>) {
  return (
    <>
      <Box visibleFrom="sm">
        <Table striped highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              {columns.map((column) => (
                <Table.Th key={column.key} ta={column.align}>
                  {column.header}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((item) => (
              <Table.Tr key={getKey(item)}>
                {columns.map((column) => (
                  <Table.Td key={column.key} ta={column.align}>
                    {column.cell(item)}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Box>

      <Stack hiddenFrom="sm">
        {items.map((item) => (
          <Paper key={getKey(item)} withBorder p="md">
            {card(item)}
          </Paper>
        ))}
      </Stack>
    </>
  );
}
