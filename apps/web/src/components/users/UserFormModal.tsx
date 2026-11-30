import { Alert, Button, Group, Modal, PasswordInput, Select, Stack, Switch, TextInput } from '@mantine/core';
import type { Role, UserResponse } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { createUser, updateUser, type UserBody } from '../../api/users';
import { errorMessage } from '../../api/http';
import { colorTokens } from '../../theme';

// Reglas de la API (UserRequest / UserUpdateRequest).
const MAX_NAME = 100;
const MAX_PHONE = 20;
const USERNAME_MIN = 4;
const USERNAME_MAX = 50;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;
const ROLES: Role[] = ['ADMIN', 'COACH', 'CLIENT'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormField = 'name' | 'lastName' | 'username' | 'email' | 'phone' | 'password' | 'role';
type FormErrors = Partial<Record<FormField, string>>;

interface UserFormModalProps {
  token: string;
  // null = alta; un usuario = edición.
  user: UserResponse | null;
  onClose: () => void;
  onSaved: () => void;
}

export function UserFormModal({ token, user, onClose, onSaved }: UserFormModalProps) {
  const { t } = useTranslation();
  const isEdit = user !== null;

  const [name, setName] = useState(user?.name ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [role, setRole] = useState<Role>(user?.role ?? 'CLIENT');
  const [active, setActive] = useState(user?.active ?? true);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const roleOptions = ROLES.map((value) => ({ value, label: t(`roles.${value}`) }));

  function validate(): boolean {
    const next: FormErrors = {};
    if (name.trim() === '' || name.trim().length > MAX_NAME) {
      next.name = t('users.nameRange', { max: MAX_NAME });
    }
    if (lastName.trim().length > MAX_NAME) {
      next.lastName = t('users.nameRange', { max: MAX_NAME });
    }
    const trimmedUsername = username.trim();
    if (trimmedUsername.length < USERNAME_MIN || trimmedUsername.length > USERNAME_MAX) {
      next.username = t('users.usernameRange', { min: USERNAME_MIN, max: USERNAME_MAX });
    }
    if (!EMAIL_PATTERN.test(email.trim()) || email.trim().length > 100) {
      next.email = t('users.emailInvalid');
    }
    if (phone.trim().length > MAX_PHONE) {
      next.phone = t('users.phoneRange', { max: MAX_PHONE });
    }
    // En alta la contraseña es obligatoria; en edición, vacía significa "no cambiar".
    if (!isEdit || password !== '') {
      if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX || password.trim() === '') {
        next.password = t('users.passwordRange', { min: PASSWORD_MIN, max: PASSWORD_MAX });
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) {
      return;
    }

    const body: UserBody = {
      name: name.trim(),
      lastName: lastName.trim() || null,
      username: username.trim(),
      email: email.trim(),
      phone: phone.trim() || null,
      role,
      active,
    };
    if (password !== '') {
      body.password = password;
    }

    setSubmitting(true);
    try {
      if (user) {
        await updateUser(token, user.id, body);
      } else {
        await createUser(token, { ...body, password });
      }
      onSaved();
    } catch (error) {
      setSubmitError(errorMessage(error, t('users.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={isEdit ? t('users.titleEdit') : t('users.titleNew')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}

          <TextInput
            label={t('auth.name')}
            required
            maxLength={MAX_NAME}
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            error={errors.name}
          />
          <TextInput
            label={t('auth.lastName')}
            maxLength={MAX_NAME}
            value={lastName}
            onChange={(event) => setLastName(event.currentTarget.value)}
            error={errors.lastName}
          />
          <TextInput
            label={t('auth.username')}
            required
            value={username}
            onChange={(event) => setUsername(event.currentTarget.value)}
            error={errors.username}
          />
          <TextInput
            label={t('users.colEmail')}
            required
            type="email"
            maxLength={100}
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
            error={errors.email}
          />
          <TextInput
            label={t('auth.phone')}
            maxLength={MAX_PHONE}
            value={phone}
            onChange={(event) => setPhone(event.currentTarget.value)}
            error={errors.phone}
          />
          <Select
            label={t('users.colRole')}
            required
            allowDeselect={false}
            data={roleOptions}
            value={role}
            onChange={(value) => value && setRole(value as Role)}
          />
          <PasswordInput
            label={t('auth.password')}
            required={!isEdit}
            description={isEdit ? t('users.passwordEditHint') : undefined}
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            error={errors.password}
          />
          <Switch label={t('users.activeLabel')} checked={active} onChange={(event) => setActive(event.currentTarget.checked)} />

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
