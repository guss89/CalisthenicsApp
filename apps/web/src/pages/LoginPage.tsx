import { Alert, Anchor, Button, Container, PasswordInput, Paper, Stack, TextInput, Title } from '@mantine/core';
import type { Role } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { login } from '../api/auth';
import { ApiError } from '../api/http';
import { useAuth } from '../auth/useAuth';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { CursesLogo } from '../components/common/CursesLogo';
import { colorTokens } from '../theme';

export function LoginPage() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const state = location.state as { from?: string; registered?: boolean } | null;
  const from = state?.from ?? '/';
  // Llega desde el registro: la cuenta se creó y todavía no hay sesión.
  const registered = state?.registered === true;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await login({ email, password });
      signIn({
        token: response.token,
        role: response.role as Role,
        userId: response.userId,
      });
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError && (err.status === 401 || err.status === 403)
          ? t('auth.invalidCredentials')
          : t('auth.loginError'),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container size="xs" py="xl">
      <Stack align="flex-end" mb="sm">
        <LanguageSwitcher />
      </Stack>
      <Stack align="center" mb="md">
        <CursesLogo size={96} withWordmark={false} className="curses-logo-float" />
      </Stack>
      <Paper withBorder shadow="md" p="xl" radius="md">
        <form onSubmit={handleSubmit}>
          <Stack>
            <Title order={2}>{t('auth.loginTitle')}</Title>

            {registered && <Alert color={colorTokens.success}>{t('auth.registered')}</Alert>}

            {error && (
              <Alert color={colorTokens.danger} role="alert">
                {error}
              </Alert>
            )}

            <TextInput
              label={t('auth.email')}
              type="email"
              autoComplete="email"
              required
              disabled={submitting}
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
            />

            <PasswordInput
              label={t('auth.password')}
              autoComplete="current-password"
              required
              minLength={8}
              disabled={submitting}
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
            />

            <Button type="submit" loading={submitting} fullWidth>
              {t('auth.loginSubmit')}
            </Button>

            <Anchor component={Link} to="/register" size="sm" ta="center">
              {t('auth.noAccount')}
            </Anchor>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
}
