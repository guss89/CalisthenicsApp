import { Alert, Anchor, Button, Container, PasswordInput, Paper, Progress, Stack, Text, TextInput, Title } from '@mantine/core';
import type { RegisterRequest } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { register } from '../api/auth';
import { ApiError } from '../api/http';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { colorTokens } from '../theme';

// Longitud mínima de contraseña que exige la API (@Size(min = 8)).
const MIN_PASSWORD_LENGTH = 8;

const emptyForm: RegisterRequest = {
  name: '',
  lastName: '',
  username: '',
  email: '',
  phone: '',
  password: '',
  // El rol no se elige en el registro público: siempre es CLIENT.
  role: 'CLIENT',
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
      navigate('/login', { replace: true, state: { registered: true } });
    } catch (err) {
      // La API devuelve texto plano para correos o usuarios duplicados.
      setError(err instanceof ApiError && err.status < 500 ? err.message : t('auth.registerError'));
    } finally {
      setSubmitting(false);
    }
  }

  const passwordLength = form.password.length;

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
              <Alert color={colorTokens.danger} role="alert">
                {error}
              </Alert>
            )}

            <TextInput
              label={t('auth.name')}
              required
              disabled={submitting}
              value={form.name}
              onChange={(e) => updateField('name', e.currentTarget.value)}
            />
            <TextInput
              label={t('auth.lastName')}
              required
              disabled={submitting}
              value={form.lastName}
              onChange={(e) => updateField('lastName', e.currentTarget.value)}
            />
            <TextInput
              label={t('auth.username')}
              description={t('auth.usernameDescription')}
              required
              minLength={4}
              maxLength={20}
              disabled={submitting}
              value={form.username}
              onChange={(e) => updateField('username', e.currentTarget.value)}
            />
            <TextInput
              label={t('auth.email')}
              type="email"
              autoComplete="email"
              required
              disabled={submitting}
              value={form.email}
              onChange={(e) => updateField('email', e.currentTarget.value)}
            />
            <TextInput
              label={t('auth.phone')}
              type="tel"
              required
              disabled={submitting}
              value={form.phone}
              onChange={(e) => updateField('phone', e.currentTarget.value)}
            />
            <PasswordInput
              label={t('auth.password')}
              description={t('auth.passwordNewDescription')}
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              disabled={submitting}
              value={form.password}
              onChange={(e) => updateField('password', e.currentTarget.value)}
            />
            {/* Indicador simple basado solo en la longitud, la única regla de la API. */}
            <Stack gap={4}>
              <Progress
                value={Math.min(passwordLength / MIN_PASSWORD_LENGTH, 1) * 100}
                color={passwordLength >= MIN_PASSWORD_LENGTH ? colorTokens.success : colorTokens.neutral}
                size="xs"
                aria-hidden
              />
              <Text size="xs" c="dimmed">
                {t('auth.passwordLength', { current: passwordLength, min: MIN_PASSWORD_LENGTH })}
              </Text>
            </Stack>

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
