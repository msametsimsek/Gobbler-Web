/** Local demonstration types. Never use these as generated GobblerService DTOs. */
export type Role = 'admin' | 'dealer' | 'technician' | 'customer';
export type MachineStatus = 'active' | 'service' | 'stock' | 'passive';
export type Telemetry = {
  timestamp: number;
  operatingHours: number;
  batteryPercent: number;
  speedKmh: number;
  motorTemperatureC: number;
  direction: 'F' | 'N' | 'R';
  loadKg: number | null;
  liftHeightM: number | null;
  tiltAngleDeg: number | null;
  seatOccupied: boolean;
  seatBeltFastened: boolean;
  parkBrake: boolean;
  faultCode: string | null;
  rssi: number;
};
export type Sample = {
  timestamp: number;
  battery: number;
  temperature: number;
  load: number | null;
};
export type Machine = {
  id: string;
  serial: string;
  model: string;
  customer: string;
  site: string;
  status: MachineStatus;
  online: boolean;
  capacity: number;
  maintenanceAt: number;
  warranty: string;
  telemetry: Telemetry;
  history: Sample[];
};
export type EventType =
  | 'overload'
  | 'motor_overheat'
  | 'low_battery'
  | 'fault'
  | 'seatbelt_unfastened'
  | 'operator_absent'
  | 'overspeed'
  | 'impact'
  | 'maintenance_due'
  | 'device_offline';
export type FleetEvent = {
  id: string;
  machineId: string;
  eventType: EventType;
  severity: 'critical' | 'warning' | 'info';
  created: string;
  closedAt: string | null;
  description: string;
  acknowledged: boolean;
};
export type RequestKind = 'Makine siparişi' | 'Yedek parça' | 'Garanti talebi';
export type RequestStatus = 'Yeni' | 'İnceleniyor' | 'Onaylandı' | 'Tamamlandı' | 'Reddedildi';
export type RequestDetails =
  | { kind: 'Makine siparişi'; model: string; deliverySite: string; requestedDate: string }
  | { kind: 'Yedek parça'; partCode: string }
  | { kind: 'Garanti talebi'; component: string };
export type RequestHistory = { status: RequestStatus; at: string | null; note: string };
export type PartUsage = { code: string; quantity: number };
export type DealerRequest = {
  id: string;
  kind: RequestKind;
  dealer: string;
  subject: string;
  machineId: string;
  quantity: number;
  note: string;
  created: string;
  status: RequestStatus;
  details?: RequestDetails;
  history?: RequestHistory[];
};
export type OrderKind = 'Arıza' | 'Periyodik bakım' | 'Garanti';
export type OrderStatus = 'Atandı' | 'İşlemde' | 'Tamamlandı';
export type WorkOrder = {
  id: string;
  machineId: string;
  title: string;
  kind: OrderKind;
  assigned: string;
  created: string;
  status: OrderStatus;
  notes: string;
  parts: string;
  hours: number | null;
  sync: 'local' | 'demo-synced';
  checks?: string[];
  usedParts?: PartUsage[];
  requestId?: string;
  eventId?: string;
  sourceNote?: string;
  updatedAt?: string;
  completedAt?: string;
};
export type DemoState = {
  version: 1;
  machines: Machine[];
  events: FleetEvent[];
  requests: DealerRequest[];
  orders: WorkOrder[];
  queue: string[];
  forcedOffline: boolean;
  sequence: number;
};
export const roleLabels: Record<Role, string> = {
  admin: 'Göbbler yönetimi',
  dealer: 'Bayi temsilcisi',
  technician: 'Saha teknisyeni',
  customer: 'Filo müşterisi',
};
export const eventLabels: Record<EventType, string> = {
  overload: 'Aşırı yük',
  motor_overheat: 'Motor sıcaklığı',
  low_battery: 'Düşük akü',
  fault: 'Arıza kodu',
  seatbelt_unfastened: 'Emniyet kemeri',
  operator_absent: 'Operatör yok',
  overspeed: 'Hız sınırı',
  impact: 'Darbe / çarpma',
  maintenance_due: 'Bakım zamanı',
  device_offline: 'Cihaz çevrimdışı',
};
export const machineLabels: Record<MachineStatus, string> = {
  active: 'Aktif',
  service: 'Serviste',
  stock: 'Stokta',
  passive: 'Pasif',
};
export const REQUEST_KINDS: RequestKind[] = ['Makine siparişi', 'Yedek parça', 'Garanti talebi'];
export const REQUEST_STATUSES: RequestStatus[] = [
  'Yeni',
  'İnceleniyor',
  'Onaylandı',
  'Tamamlandı',
  'Reddedildi',
];
export const ORDER_KINDS: OrderKind[] = ['Arıza', 'Periyodik bakım', 'Garanti'];
export const ORDER_STATUSES: OrderStatus[] = ['Atandı', 'İşlemde', 'Tamamlandı'];
export const DEMO_CUSTOMER = 'Demo Lojistik A.Ş.';
export const DEMO_DEALER = 'Demo Bölge Bayisi';
export const dateText = (iso: string) =>
  new Date(iso).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
export const num = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
export const openEvent = (event: FleetEvent) => event.closedAt === null;
