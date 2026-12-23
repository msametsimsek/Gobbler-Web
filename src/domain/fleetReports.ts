import type {
  DashboardSummaryDto,
  GetGobblerDashboardGetSummaryParams,
  GetGobblerForkliftGetListParams,
  GetGobblerForkliftEventGetListParams,
} from '../services/generated/models';

export const fleetFilters = [
  'Tümü',
  'Çevrimiçi',
  'Çevrimdışı',
  'Cihaz yok',
  'Serviste',
  'Bakım zamanı',
  'Açık olay',
] as const;
export type FleetFilter = (typeof fleetFilters)[number];
export const eventFilters = ['Açık', 'Tümü', 'Kritik', 'Görülmedi'] as const;
export type EventFilter = (typeof eventFilters)[number];

export function fleetFilterParams(filter: FleetFilter): GetGobblerForkliftGetListParams {
  switch (filter) {
    case 'Çevrimiçi':
      return { ConnectionStatus: 'online' };
    case 'Çevrimdışı':
      return { ConnectionStatus: 'offline' };
    case 'Cihaz yok':
      return { ConnectionStatus: 'no_device' };
    case 'Serviste':
      return { Status: 'service' };
    case 'Bakım zamanı':
      return { MaintenanceDue: true };
    case 'Açık olay':
      return { HasOpenEvents: true };
    default:
      return {};
  }
}
export function eventFilterParams(filter: EventFilter): GetGobblerForkliftEventGetListParams {
  switch (filter) {
    case 'Açık':
      return { OnlyOpen: true };
    case 'Kritik':
      return { OnlyOpen: true, Severity: 'critical' };
    case 'Görülmedi':
      return { IsAcknowledged: false };
    default:
      return {};
  }
}

export const reportRanges = ['24 saat', '7 gün', '30 gün'] as const;
export type ReportRange = (typeof reportRanges)[number];
const days: Record<ReportRange, number> = { '24 saat': 1, '7 gün': 7, '30 gün': 30 };
export function validId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
export function reportParams(
  range: ReportRange,
  end: number,
  customerId?: number,
): GetGobblerDashboardGetSummaryParams {
  return {
    StartDate: new Date(end - days[range] * 86400000).toISOString(),
    EndDate: new Date(end).toISOString(),
    ...(validId(customerId) ? { CustomerId: customerId } : {}),
  };
}
export function validCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
export function countText(value: unknown) {
  return validCount(value) ? value.toLocaleString('tr-TR') : '—';
}
export function connectionSummary(d: DashboardSummaryDto) {
  const rows = [
    { label: 'Çevrimiçi', count: d.onlineCount, filter: 'Çevrimiçi', tone: 'green' },
    { label: 'Çevrimdışı', count: d.offlineCount, filter: 'Çevrimdışı', tone: 'amber' },
    { label: 'Cihaz yok', count: d.noDeviceCount, filter: 'Cihaz yok', tone: 'neutral' },
  ] as const;
  const total = d.totalForklifts;
  const complete =
    validCount(total) &&
    rows.every((r) => validCount(r.count)) &&
    rows.reduce((sum, r) => sum + r.count!, 0) === total;
  const percent = complete && total > 0 ? (d.onlineCount! / total) * 100 : undefined;
  return { rows, total: validCount(total) ? total : undefined, complete, percent };
}
export const machineStatusLabel = (key: string) =>
  (
    ({ active: 'Aktif', service: 'Serviste', passive: 'Pasif', stock: 'Stokta' }) as Record<
      string,
      string
    >
  )[key] ?? key;

export function statusRows(d: DashboardSummaryDto) {
  const status = d.forkliftsByStatus;
  if (!status || typeof status !== 'object' || Array.isArray(status)) return undefined;
  return Object.entries(status)
    .map(([key, count]) => ({
      key,
      label: machineStatusLabel(key),
      count: validCount(count) ? count : undefined,
    }))
    .sort((a, b) => (b.count ?? -1) - (a.count ?? -1));
}

export function eventBreakdown(d: DashboardSummaryDto) {
  if (
    !Array.isArray(d.eventsByType) ||
    d.eventsByType.some((row) => !row || typeof row !== 'object')
  )
    return undefined;
  const rows = d.eventsByType
    .map((event, i) => ({
      key: (event.eventType || 'event') + ':' + i,
      label: event.label || event.eventType || 'Tür belirtilmemiş',
      count: validCount(event.count) ? event.count : undefined,
      duration: validCount(event.totalDurationSeconds) ? event.totalDurationSeconds : undefined,
    }))
    .sort((a, b) => (b.count ?? -1) - (a.count ?? -1));
  const max = Math.max(0, ...rows.map((r) => r.count ?? 0));
  // Sum only returned groups; no assertion that the groups cover all events.
  const complete = rows.every((row) => row.count !== undefined);
  const sum = rows.reduce((s, row) => s + (row.count ?? 0), 0);
  return { rows, max, sum: complete && validCount(sum) ? sum : undefined };
}
export function topMachines(d: DashboardSummaryDto) {
  if (
    !Array.isArray(d.topForklifts) ||
    d.topForklifts.some((row) => !row || typeof row !== 'object')
  )
    return undefined;
  return [...d.topForklifts].sort(
    (a, b) =>
      (validCount(b.eventCount) ? b.eventCount : -1) -
      (validCount(a.eventCount) ? a.eventCount : -1),
  );
}
export function durationText(seconds: unknown) {
  if (!validCount(seconds)) return '—';
  if (seconds < 60) return seconds + ' sn';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return [
    hours ? countText(hours) + ' sa' : '',
    minutes ? minutes + ' dk' : '',
    rest ? rest + ' sn' : '',
  ]
    .filter(Boolean)
    .join(' ');
}
export function reportDate(value?: string | null) {
  if (!value) return '—';
  const time = new Date(value);
  return Number.isFinite(time.getTime())
    ? time.toLocaleString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
}

export function buildReportText(
  d: DashboardSummaryDto,
  params: GetGobblerDashboardGetSummaryParams,
  scope: string,
  fetchedAt: number,
) {
  const events = eventBreakdown(d);
  const machines = topMachines(d);
  return [
    'Göbbler | Olay analizi',
    'Kapsam: ' + scope,
    'İstenen aralık: ' + reportDate(params.StartDate) + ' – ' + reportDate(params.EndDate),
    'Servisin bildirdiği aralık: ' + reportDate(d.startDate) + ' – ' + reportDate(d.endDate),
    'Servisten alınma: ' + reportDate(new Date(fetchedAt).toISOString()),
    '',
    'Olay türleri · dönen gruplardaki toplam: ' + countText(events?.sum),
    ...(events?.rows.length
      ? events.rows.map(
          (e) => e.label + ': ' + countText(e.count) + ' olay · süre: ' + durationText(e.duration),
        )
      : [events ? 'Olay grubu dönmedi.' : 'Olay dağılımı belirtilmemiş.']),
    '',
    'Servisin döndürdüğü olay yoğunluğu yüksek makineler',
    ...(machines?.length
      ? machines.map(
          (m) =>
            (m.serialNumber || 'Seri no belirtilmemiş') +
            ': ' +
            countText(m.eventCount) +
            ' olay · ' +
            countText(m.criticalEventCount) +
            ' kritik',
        )
      : [machines ? 'Makine dönmedi.' : 'Makine dağılımı belirtilmemiş.']),
    '',
    'Süreler servis tarafından raporlanan olay süreleridir; eşzamanlı olaylar nedeniyle makine duruşu anlamına gelmez.',
    'Bu rapor test kayıtları içerebilir. Bayi/saha servisi yerel demosu dahil değildir.',
  ].join('\n');
}
