import type { LoggedDto, GobblerUserDto } from '../generated/models';
export type LiveRole = 'admin' | 'staff' | 'customer';
export type Session = {
  user: GobblerUserDto & { id: number; role: LiveRole };
  token: string;
  refreshToken: string;
  expiration: string | null;
};
export function parseLogin(dto: LoggedDto): Session {
  const { user, accessToken, refreshToken } = dto;
  if (
    !user ||
    typeof user.id !== 'number' ||
    !['admin', 'staff', 'customer'].includes(user.role || '') ||
    !accessToken?.token ||
    !refreshToken
  )
    throw new Error('Servis geçerli oturum bilgisi döndürmedi.');
  if (user.status === false) throw new Error('Hesap pasif.');
  return {
    user: user as Session['user'],
    token: accessToken.token,
    refreshToken,
    expiration: accessToken.expiration ?? null,
  };
}
// Browser JWT and refresh token remain in memory only; no browser storage.
export async function readSession(): Promise<Session | null> { return null; }
export async function writeSession(_session: Session | null): Promise<void> {}
