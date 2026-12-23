import { catalog } from './catalog';
import type { DealerRequest, OrderKind, PartUsage, RequestStatus, WorkOrder } from './model';

// Illustrative entries for the local prototype only. Not manufacturer SKUs, stock,
// prices, compatibility statements, or maintenance instructions.
export const DEMO_PARTS = [
  { code: 'DEMO-P-001', name: 'Hidrolik filtre seti', group: 'Hidrolik' },
  { code: 'DEMO-P-002', name: 'Tekerlek / rulo seti', group: 'Yürüyüş' },
  { code: 'DEMO-P-003', name: 'Akü bağlantı soketi', group: 'Elektrik' },
  { code: 'DEMO-P-004', name: 'Motor kontrol ünitesi', group: 'Elektrik' },
  { code: 'DEMO-P-005', name: 'Sızdırmazlık seti', group: 'Hidrolik' },
] as const;
export const WARRANTY_COMPONENTS = [
  'Motor / kontrol',
  'Akü / şarj',
  'Hidrolik',
  'Yürüyüş',
  'Diğer',
] as const;
export const demoPart = (code: string) => DEMO_PARTS.find((p) => p.code === code);

export const requestTransitions: Record<RequestStatus, readonly RequestStatus[]> = {
  Yeni: ['İnceleniyor', 'Onaylandı', 'Reddedildi'],
  İnceleniyor: ['Onaylandı', 'Reddedildi'],
  Onaylandı: ['Tamamlandı'],
  Tamamlandı: [],
  Reddedildi: [],
};

export function requestHistory(r: DealerRequest) {
  if (r.history?.length) return r.history;
  // Never invent dates of transitions for data created in the earlier version.
  return [
    { status: 'Yeni' as const, at: r.created, note: 'Talep oluşturuldu.' },
    ...(r.status === 'Yeni' ? [] : [{ status: r.status, at: null, note: 'Önceki durum' }]),
  ];
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function validateRequestDetails(
  input: Omit<DealerRequest, 'id' | 'created' | 'status' | 'dealer'>,
) {
  const d = input.details;
  if (!d || d.kind !== input.kind) throw new Error('Talep türüne uygun bilgileri doldurun.');
  if (input.note.length > 1000) throw new Error('Açıklama en fazla 1000 karakter olabilir.');
  if (d.kind === 'Makine siparişi') {
    if (!catalog.some((m) => m.name === d.model) || input.subject !== d.model || input.machineId)
      throw new Error('Katalogdan bir makine modeli seçin.');
    if (!d.deliverySite.trim() || d.deliverySite.length > 100)
      throw new Error('Teslimat noktasını girin.');
    if (d.requestedDate && !validDate(d.requestedDate))
      throw new Error('İstenen teslim tarihi YYYY-AA-GG biçiminde geçerli bir tarih olmalıdır.');
  } else if (d.kind === 'Yedek parça') {
    const p = demoPart(d.partCode);
    if (!p || input.subject !== p.name)
      throw new Error('Örnek parça kataloğundan bir parça seçin.');
  } else {
    if (!WARRANTY_COMPONENTS.some((c) => c === d.component) || input.subject !== d.component)
      throw new Error('Garanti konusu seçin.');
    if (input.quantity !== 1 || !input.machineId || !input.note.trim())
      throw new Error('Garanti talebinde bir makine ve arıza açıklaması zorunludur.');
  }
}

const common = [
  { id: 'machine', label: 'Makine ve seri numarası kayıtta doğrulandı' },
  { id: 'result', label: 'İnceleme sonucu kayıt altına alındı' },
];
export function orderChecks(kind: OrderKind): { id: string; label: string }[] {
  return [
    common[0],
    {
      id: 'scope',
      label:
        kind === 'Periyodik bakım'
          ? 'Bakım kapsamı kayda işlendi'
          : kind === 'Garanti'
            ? 'Garanti konusu kayda işlendi'
            : 'Arıza bildirimi kayda işlendi',
    },
    { id: 'observation', label: 'Gözlemler ve yapılan işlem not edildi' },
    common[1],
  ];
}
export const checkCount = (order: WorkOrder) =>
  orderChecks(order.kind).filter((item) => order.checks?.includes(item.id)).length;
export function validateParts(parts: PartUsage[]) {
  if (!Array.isArray(parts) || parts.length > DEMO_PARTS.length)
    throw new Error('Parça listesi geçersiz.');
  const seen = new Set<string>();
  for (const part of parts) {
    if (
      !demoPart(part.code) ||
      seen.has(part.code) ||
      !Number.isInteger(part.quantity) ||
      part.quantity < 1 ||
      part.quantity > 999
    )
      throw new Error('Parça kodu ve adedi geçersiz.');
    seen.add(part.code);
  }
}
