import { Alert, Anchor, Button, Container, PasswordInput, Paper, Stack, TextInput, Title } from '@mantine/core';
import type { RegisterRequest } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { register } from '../api/auth';
import { ApiError } from '../api/http';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

const emptyForm: RegisterRequest = {
  name: '',
  lastName: '',
  username: '',
  email: '',
  phone: '',
  password: '',
};

export function RegisterPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [form, setForm] = useState<RegisterRequest>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends keyof RegisterRequest>(field: K, value: RegisterRequest[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(form);
      navigate('/login', { replace: true });
    } catch (err) {
      // La API devuelve texto plano para correos o usuarios duplicados.
      setError(err instanceof ApiError && err.status < 500 ? err.message : t('auth.registerError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container size="xs" py="xl">
      <Stack align="flex-end" mb="sm">
        <LanguageSwitcher />
      </Stack>
      <Paper withBorder shadow="md" p="xl" radius="md">
        <form onSubmit={handleSubmit}>
          <Stack>
            <Title order={2}>{t('auth.registerTitle')}</Title>

            {error && (
              <Alert color="red" role="alert">
                {error}
              </Alert>
            )}

            <TextInput label={t('auth.name')} required value={form.name} onChange={(e) => updateField('name', e.currentTarget.value)} />
            <TextInput label={t('auth.lastName')} required value={form.lastName} onChange={(e) => updateField('lastName', e.currentTarget.value)} />
            <TextInput
              label={t('auth.username')}
              description={t('auth.usernameDescription')}
              required
              minLength={4}
              maxLength={20}
              value={form.username}
              onChange={(e) => updateField('username', e.currentTarget.value)}
            />
            <TextInput
              label={t('auth.email')}
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => updateField('email', e.currentTarget.value)}
            />
            <TextInput label={t('auth.phone')} type="tel" required value={form.phone} onChange={(e) => updateField('phone', e.currentTarget.value)} />
            <PasswordInput
              label={t('auth.password')}
              description={t('auth.passwordNewDescription')}
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => updateField('password', e.currentTarget.value)}
            />

            <Button type="submit" loading={submitting} fullWidth>
              {t('auth.registerSubmit')}
            </Button>

            <Anchor component={Link} to="/login" size="sm" ta="center">
              {t('auth.haveAccount')}
            </Anchor>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
}
