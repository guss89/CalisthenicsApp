import { Alert, Button, Group, Modal, Stack, TextInput } from '@mantine/core';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../api/http';
import { colorTokens } from '../../theme';

interface NameFormModalProps {
  title: string;
  label: string;
  // null = alta; texto = nombre actual de la edición.
  initialName: string | null;
  // Guarda el nombre. Lanza error si la API rechaza la operación.
  save: (name: string) => Promise<void>;
  onClose: () => void;
  onSaved: () => void;
}

// Modal de una sola columna para regiones, categorías y tipos de rutina.
export function NameFormModal({ title, label, initialName, save, onClose, onSaved }: NameFormModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName ?? '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === '') {
      setError(t('catalogs.nameRequired'));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await save(trimmed);
      onSaved();
    } catch (err) {
      setError(errorMessage(err, t('catalogs.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={title} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {error && <Alert color={colorTokens.danger}>{error}</Alert>}
          <TextInput label={label} required value={name} onChange={(event) => setName(event.currentTarget.value)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={submitting}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={submitting}>
              {t('common.save')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
