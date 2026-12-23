import {
  DEMO_CUSTOMER,
  DEMO_DEALER,
  openEvent,
  type DemoState,
  type DealerRequest,
  type RequestStatus,
  type Role,
  type WorkOrder,
  type OrderKind,
  type EventType,
  type FleetEvent,
} from './model';
import {
  orderChecks,
  requestHistory,
  requestTransitions,
  validateParts,
  validateRequestDetails,
} from './afterSales';
export function machinesFor(s: DemoState, role: Role) {
  if (role === 'customer' || role === 'dealer')
    return s.machines.filter((m) => m.customer === DEMO_CUSTOMER);
  return s.machines;
}
export function requestsFor(s: DemoState, role: Role) {
  return role === 'admin'
    ? s.requests
    : role === 'dealer'
      ? s.requests.filter((r) => r.dealer === DEMO_DEALER)
      : [];
}
export function ordersFor(s: DemoState, role: Role) {
  return role === 'admin' || role === 'technician' ? s.orders : [];
}
export function eventsFor(s: DemoState, role: Role) {
  const ids = new Set(machinesFor(s, role).map((m) => m.id));
  return s.events.filter((e) => ids.has(e.machineId));
}
export function addRequest(
  s: DemoState,
  role: Role,
  input: Omit<DealerRequest, 'id' | 'created' | 'status' | 'dealer'>,
): DemoState {
  if (!['admin', 'dealer'].includes(role)) throw new Error('Bu rol talep oluşturamaz.');
  if (
    !input.subject.trim() ||
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 999
  )
    throw new Error('Konu ve 1–999 arasında adet girin.');
  if (input.kind === 'Garanti talebi' && !input.machineId)
    throw new Error('Garanti için makine seçin.');
  if (input.machineId && !machinesFor(s, role).some((m) => m.id === input.machineId))
    throw new Error('Makine seçimi geçersiz.');
  validateRequestDetails(input);
  const created = new Date().toISOString();
  return {
    ...s,
    sequence: s.sequence + 1,
    requests: [
      {
        ...input,
        subject: input.subject.trim(),
        id: 'BY-' + (s.sequence + 1),
        created,
        status: 'Yeni',
        history: [{ status: 'Yeni', at: created, note: 'Talep oluşturuldu.' }],
        dealer: DEMO_DEALER,
      },
      ...s.requests,
    ],
  };
}
export function setRequestStatus(
  s: DemoState,
  role: Role,
  id: string,
  status: RequestStatus,
  note = '',
): DemoState {
  if (role !== 'admin') throw new Error('Sadece yönetim durum değiştirebilir.');
  const r = s.requests.find((r) => r.id === id);
  if (!r) throw new Error('Talep bulunamadı.');
  if (r.status === status) return s;
  if (!requestTransitions[r.status]?.includes(status))
    throw new Error('Bu durum geçişi yapılamaz.');
  if (note.length > 500 || (status === 'Reddedildi' && !note.trim()))
    throw new Error('Reddetme gerekçesi zorunludur; not en fazla 500 karakter olabilir.');
  if (
    status === 'Tamamlandı' &&
    r.kind === 'Garanti talebi' &&
    !s.orders.some(
      (o) =>
        o.requestId === id &&
        o.status === 'Tamamlandı' &&
        o.sync === 'demo-synced' &&
        !s.queue.includes(o.id),
    )
  )
    throw new Error(
      'Garanti talebini kapatmak için bağlı servis iş emrini tamamlayın ve bekleyen demo kaydını eşitleyin.',
    );
  return {
    ...s,
    requests: s.requests.map((item) =>
      item.id === id
        ? {
            ...item,
            status,
            history: [
              ...requestHistory(item),
              { status, at: new Date().toISOString(), note: note.trim() },
            ],
          }
        : item,
    ),
  };
}

type CreateOrderOptions = { offline?: boolean; eventId?: string };
function createOrderRecord(
  s: DemoState,
  role: Role,
  machineId: string,
  title: string,
  kind: OrderKind,
  options: CreateOrderOptions = {},
  requestId?: string,
): DemoState {
  if (role !== 'admin') throw new Error('Sadece yönetim iş emri oluşturabilir.');
  if (!s.machines.some((m) => m.id === machineId) || !title.trim() || title.length > 100)
    throw new Error('Makine ve iş emri başlığı zorunlu.');
  if (!['Arıza', 'Periyodik bakım', 'Garanti'].includes(kind)) throw new Error('İş türü geçersiz.');
  if (options.eventId) {
    if (!s.events.some((e) => e.id === options.eventId && e.machineId === machineId))
      throw new Error('Olay ve makine eşleşmiyor.');
    if (s.orders.some((o) => o.eventId === options.eventId && o.status !== 'Tamamlandı'))
      throw new Error('Bu olayın açık iş emri zaten var.');
  }
  const sourceNote = requestId
    ? s.requests.find((r) => r.id === requestId)?.note
    : options.eventId
      ? s.events.find((e) => e.id === options.eventId)?.description
      : undefined;
  const id = 'SR-' + (s.sequence + 1);
  const local = !!options.offline || s.forcedOffline;
  return {
    ...s,
    sequence: s.sequence + 1,
    queue: local ? [...new Set([...s.queue, id])] : s.queue,
    orders: [
      {
        id,
        machineId,
        title: title.trim(),
        kind,
        assigned: 'Demo teknisyen',
        created: new Date().toISOString(),
        status: 'Atandı',
        notes: '',
        parts: '',
        hours: null,
        checks: [],
        usedParts: [],
        ...(requestId ? { requestId } : {}),
        ...(sourceNote ? { sourceNote } : {}),
        ...(options.eventId ? { eventId: options.eventId } : {}),
        sync: local ? 'local' : 'demo-synced',
      },
      ...s.orders,
    ],
  };
}
export function createOrder(
  s: DemoState,
  role: Role,
  machineId: string,
  title: string,
  kind: OrderKind,
  options: CreateOrderOptions = {},
): DemoState {
  return createOrderRecord(s, role, machineId, title, kind, options);
}
export function createOrderFromWarranty(
  s: DemoState,
  role: Role,
  requestId: string,
  offline: boolean,
): DemoState {
  if (role !== 'admin') throw new Error('Sadece yönetim iş emri oluşturabilir.');
  const r = s.requests.find((r) => r.id === requestId);
  if (!r || r.kind !== 'Garanti talebi' || r.status !== 'Onaylandı')
    throw new Error('Onaylanmış bir garanti talebi seçin.');
  if (s.orders.some((o) => o.requestId === requestId))
    throw new Error('Bu talebin iş emri zaten var.');
  return createOrderRecord(
    s,
    role,
    r.machineId,
    ('Garanti: ' + r.subject).slice(0, 100),
    'Garanti',
    { offline },
    r.id,
  );
}
export function saveOrder(
  s: DemoState,
  role: Role,
  input: Pick<WorkOrder, 'id' | 'status' | 'notes' | 'parts' | 'hours' | 'checks' | 'usedParts'>,
  offline: boolean,
): DemoState {
  if (role !== 'admin' && role !== 'technician')
    throw new Error('Bu rol servis kaydı düzenleyemez.');
  const old = s.orders.find((w) => w.id === input.id);
  if (!old) throw new Error('İş emri bulunamadı.');
  const statuses = ['Atandı', 'İşlemde', 'Tamamlandı'];
  if (
    !statuses.includes(input.status) ||
    statuses.indexOf(input.status) < statuses.indexOf(old.status)
  )
    throw new Error('İş emri durumunu geri alamazsınız.');
  if (old.status === 'Tamamlandı') {
    // A retried save on an already completed order must not duplicate data or queue entries.
    if (
      input.status === old.status &&
      input.notes === old.notes &&
      input.parts === old.parts &&
      input.hours === old.hours &&
      JSON.stringify(input.checks ?? []) === JSON.stringify(old.checks ?? []) &&
      JSON.stringify(input.usedParts ?? []) === JSON.stringify(old.usedParts ?? [])
    )
      return s;
    throw new Error('Tamamlanmış iş emri değiştirilmez.');
  }
  if (input.hours !== null && (!Number.isFinite(input.hours) || input.hours < 0))
    throw new Error('Geçerli bir çalışma saati girin.');
  if (input.notes.length > 1500 || input.parts.length > 1000)
    throw new Error('Servis notu veya parça açıklaması çok uzun.');
  const required = orderChecks(old.kind);
  const checks = input.checks ?? old.checks ?? [];
  if (
    !Array.isArray(checks) ||
    new Set(checks).size !== checks.length ||
    checks.some((id) => !required.some((c) => c.id === id))
  )
    throw new Error('Kontrol listesi geçersiz.');
  const usedParts = input.usedParts ?? old.usedParts ?? [];
  validateParts(usedParts);
  if (
    input.status === 'Tamamlandı' &&
    (!input.notes.trim() || input.hours === null || checks.length !== required.length)
  )
    throw new Error(
      'Tamamlamak için çalışma saati, servis notu ve tüm kayıt kontrolleri gereklidir.',
    );
  const local = offline || s.forcedOffline || s.queue.includes(input.id);
  const updatedAt = new Date().toISOString();
  return {
    ...s,
    orders: s.orders.map((w) =>
      w.id === input.id
        ? {
            ...w,
            ...input,
            checks,
            usedParts,
            updatedAt,
            ...(input.status === 'Tamamlandı' ? { completedAt: updatedAt } : {}),
            sync: local ? 'local' : 'demo-synced',
          }
        : w,
    ),
    queue: local ? [...new Set([...s.queue, input.id])] : s.queue,
  };
}
export function syncDemo(s: DemoState, connected: boolean): DemoState {
  if (!connected || s.forcedOffline) return s;
  return {
    ...s,
    queue: [],
    orders: s.orders.map((w) => (s.queue.includes(w.id) ? { ...w, sync: 'demo-synced' } : w)),
  };
}
export function acknowledge(s: DemoState, role: Role, eventId: string): DemoState {
  if (role !== 'admin' && role !== 'technician') throw new Error('Bu rol olay güncelleyemez.');
  return {
    ...s,
    events: s.events.map((e) => (e.id === eventId ? { ...e, acknowledged: true } : e)),
  };
}
export function simulate(
  s: DemoState,
  role: Role,
  machineId: string,
  mode: 'normal' | 'overload' | 'overheat' | 'fault',
): DemoState {
  if (role !== 'admin') throw new Error('Sadece yönetim demo simülasyonu çalıştırabilir.');
  const m = s.machines.find((x) => x.id === machineId);
  if (!m) throw new Error('Makine bulunamadı.');
  const timestamp = Math.floor(Date.now() / 1000);
  const t = {
    ...m.telemetry,
    timestamp,
    operatingHours: Math.round((m.telemetry.operatingHours + 0.1) * 10) / 10,
    batteryPercent: Math.max(0, m.telemetry.batteryPercent - 1),
    motorTemperatureC: mode === 'overheat' ? 108 : 54,
    loadKg: mode === 'overload' ? m.capacity + 250 : Math.round(m.capacity * 0.6),
    faultCode: mode === 'fault' ? 'FF4E 0078' : null,
    direction: 'F' as const,
    speedKmh: 5.2,
  };
  const active: Partial<Record<EventType, string>> = {};
  if (mode === 'overload') active.overload = t.loadKg + ' kg / ' + m.capacity + ' kg';
  if (mode === 'overheat') active.motor_overheat = '108 °C / 100 °C';
  if (mode === 'fault') active.fault = 'FF4E 0078';
  if (t.batteryPercent <= 20) active.low_battery = 'Akü %' + t.batteryPercent;
  if (t.operatingHours >= m.maintenanceAt)
    active.maintenance_due = 'Bakım eşiği: ' + m.maintenanceAt + ' saat';
  const controlled: EventType[] = [
    'overload',
    'motor_overheat',
    'fault',
    'low_battery',
    'maintenance_due',
    'device_offline',
  ];
  let events = s.events.map((e) =>
    e.machineId === machineId &&
    openEvent(e) &&
    controlled.includes(e.eventType) &&
    !active[e.eventType]
      ? { ...e, closedAt: new Date().toISOString() }
      : e,
  );
  let sequence = s.sequence;
  Object.entries(active).forEach(([type, description]) => {
    const eventType = type as EventType;
    if (
      !events.some((e) => e.machineId === machineId && e.eventType === eventType && openEvent(e))
    ) {
      const event: FleetEvent = {
        id: 'EV-' + ++sequence,
        machineId,
        eventType,
        severity: ['overload', 'fault', 'motor_overheat'].includes(type) ? 'critical' : 'warning',
        created: new Date().toISOString(),
        closedAt: null,
        description,
        acknowledged: false,
      };
      events = [event, ...events];
    }
  });
  return {
    ...s,
    sequence,
    events,
    machines: s.machines.map((x) =>
      x.id === machineId
        ? {
            ...x,
            online: true,
            telemetry: t,
            history: [
              ...x.history,
              {
                timestamp,
                battery: t.batteryPercent,
                temperature: t.motorTemperatureC,
                load: t.loadKg,
              },
            ].slice(-32),
          }
        : x,
    ),
  };
}
