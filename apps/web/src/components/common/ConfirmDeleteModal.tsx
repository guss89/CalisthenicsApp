import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { colorTokens } from '../../theme';

interface ConfirmDeleteModalProps {
  opened: boolean;
  title: string;
  // Debe incluir el nombre del elemento y avisar de que es irreversible.
  message: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDeleteModal({
  opened,
  title,
  message,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDeleteModalProps) {
  const { t } = useTranslation();

  return (
    // Mientras se borra no se puede cerrar con la X, Escape ni clic fuera.
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      centered
      withCloseButton={!loading}
      closeOnEscape={!loading}
      closeOnClickOutside={!loading}
    >
      <Stack>
        <Text>{message}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button color={colorTokens.danger} onClick={onConfirm} loading={loading}>
            {t('common.delete')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
