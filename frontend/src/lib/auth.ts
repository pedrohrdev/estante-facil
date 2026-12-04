import type { UserProfile } from './api';

function isUserProfile(value: unknown): value is UserProfile {
  return (
    value === 'cliente' ||
    value === 'funcionario' ||
    value === 'admin' ||
    value === 'dono'
  );
}

export function profileFromToken(token: string): UserProfile | null {
  const encodedPayload = token.split('.')[1];
  if (!encodedPayload) return null;

  const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
  const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');

  try {
    const payload: unknown = JSON.parse(atob(paddedBase64));
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('perfil' in payload)
    ) {
      return null;
    }

    return isUserProfile(payload.perfil) ? payload.perfil : null;
  } catch (error) {
    if (error instanceof DOMException || error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}
