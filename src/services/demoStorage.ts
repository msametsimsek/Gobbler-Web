const AsyncStorage = {
  getItem: async (key: string) => window.localStorage.getItem(key),
  setItem: async (key: string, value: string) => window.localStorage.setItem(key, value),
  removeItem: async (key: string) => window.localStorage.removeItem(key),
};
import type { DemoState, Role } from '../domain/model';
import { decodeDemoState } from './demoStateCodec';
const KEY = '@megriva/gobbler/demo-v1';
const SESSION = '@megriva/gobbler/demo-session-v1';
const roles: Role[] = ['admin', 'dealer', 'technician', 'customer'];
export async function hydrate(): Promise<{ state: DemoState; role: Role | null }> {
  const [raw, session] = await Promise.all([
    AsyncStorage.getItem(KEY),
    AsyncStorage.getItem(SESSION),
  ]);
  const state = decodeDemoState(raw);
  return { state, role: roles.includes(session as Role) ? (session as Role) : null };
}
export const persistDemo = (state: DemoState) => AsyncStorage.setItem(KEY, JSON.stringify(state));
export const storeRole = (role: Role | null) =>
  role ? AsyncStorage.setItem(SESSION, role) : AsyncStorage.removeItem(SESSION);
