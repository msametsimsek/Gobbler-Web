import axios, { AxiosHeaders, type AxiosRequestConfig, type RawAxiosHeaders } from 'axios';
// The browser never contacts the gateway directly. Vite/Nginx forwards the
// original generated /gobbler/... paths. Node/SSR has no live API fallback.
export const API_BASE = typeof window === 'undefined' ? '' : window.location.origin;
const instance = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { Accept: 'application/json' },
});
let getToken = () => '';
let refresh: () => Promise<boolean> = async () => false;
let inFlight: Promise<boolean> | null = null;
export function configureAuth(token: () => string, renew: () => Promise<boolean>) {
  getToken = token;
  refresh = renew;
}
const noAuth = (url?: string) => /\/Auth\/(Login|RefreshToken)$/i.test(url || '');
export function errorText(e: unknown): string {
  if (axios.isAxiosError(e)) {
    if (e.code === 'ERR_CANCELED') return 'İstek iptal edildi.';
    if (!e.response) return 'Servise ulaşılamadı. Bağlantıyı ve gateway adresini kontrol edin.';
    const status = e.response.status;
    if (status === 401) return 'Oturum doğrulanamadı. Tekrar giriş yapın.';
    if (status === 403) return 'Bu işlem için yetkiniz bulunmuyor.';
    if (status === 400) return 'Servis isteği kabul etmedi. Girilen bilgileri kontrol edin.';
    return 'Servis hatası (HTTP ' + status + ').';
  }
  return e instanceof Error ? e.message : 'İşlem tamamlanamadı.';
}
/** Orval custom mutator, always returns the declared JSON response body. */
export async function gobblerHttp<T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> {
  const merged = {
    ...config,
    ...options,
    baseURL: API_BASE,
    headers: AxiosHeaders.concat(
      config.headers as RawAxiosHeaders | undefined,
      options?.headers as RawAxiosHeaders | undefined,
    ),
  };
  const isPublic = noAuth(merged.url);
  const token = getToken();
  if (!isPublic && token) merged.headers.set('Authorization', 'Bearer ' + token);
  try {
    return (await instance.request<T>(merged)).data;
  } catch (e) {
    if (
      isPublic ||
      merged.signal?.aborted ||
      !axios.isAxiosError(e) ||
      e.response?.status !== 401 ||
      !token
    )
      throw e;
    if (getToken() !== token && getToken()) {
      merged.headers.set('Authorization', 'Bearer ' + getToken());
      return (await instance.request<T>(merged)).data;
    }
    if (!inFlight)
      inFlight = refresh().finally(() => {
        inFlight = null;
      });
    if (!(await inFlight) || !getToken() || merged.signal?.aborted) throw e;
    merged.headers.set('Authorization', 'Bearer ' + getToken());
    return (await instance.request<T>(merged)).data;
  }
}
