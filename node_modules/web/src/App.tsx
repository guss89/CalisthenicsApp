import { Button, Stack, Title } from '@mantine/core';
import type { Role } from '@calisthenics/shared';

const roleInicial: Role = 'CLIENT';

export default function App() {
  return (
    <Stack p="xl">
      <Title order={1}>Calisthenics</Title>
      <Button>Rol inicial: {roleInicial}</Button>
    </Stack>
  );
}