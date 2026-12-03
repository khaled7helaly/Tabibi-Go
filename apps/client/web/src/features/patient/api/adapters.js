/**
 * Turns Client API responses into the shapes the UI uses. Tolerant on purpose (populated or raw ids,
 * `data.items` or `data`), so small backend differences do not break screens. Adapt here, not in components.
 */
export function unwrap(json) {
  return json?.data ?? json ?? null;
}

const isObject = (value) => Boolean(value) && typeof value === 'object';
const idOf = (value) => (isObject(value) ? (value._id ?? value.id ?? null) : (value ?? null));

function listFrom(data, ...keys) {
  if (Array.isArray(data)) return data;
  for (const key of keys) if (Array.isArray(data?.[key])) return data[key];
  return [];
}

export function adaptRequest(raw) {
  return {
    id: idOf(raw),
    status: raw?.status ?? '',
    offersCount: Number(raw?.offersCount ?? 0) || 0,
    createdAt: raw?.createdAt ?? null,
  };
}

export const adaptRequests = (json) => listFrom(unwrap(json), 'items', 'requests').map(adaptRequest);

export function adaptBooking(raw) {
  // providerId / serviceId come populated (objects) from the API; accept plain ids too.
  const provider = isObject(raw?.providerId) ? raw.providerId : (raw?.provider ?? null);
  const service = isObject(raw?.serviceId) ? raw.serviceId : (raw?.service ?? null);
  return {
    id: idOf(raw),
    status: raw?.status ?? '',
    scheduledAt: raw?.scheduledAt ?? null,
    price: raw?.priceSnapshot ?? service?.price ?? null,
    provider: provider ? { id: idOf(provider), fullName: provider.fullName ?? '', photoUrl: provider.photoUrl ?? null } : null,
    service: { id: idOf(service ?? raw?.serviceId), title: service?.title ?? '' },
  };
}

export const adaptBookings = (json) => listFrom(unwrap(json), 'items', 'bookings').map(adaptBooking);

export function adaptNotification(raw) {
  return {
    id: idOf(raw),
    type: raw?.type ?? '',
    title: raw?.title ?? '',
    body: raw?.body ?? '',
    referenceType: raw?.referenceType ?? '',
    referenceId: raw?.referenceId ?? null,
    isRead: Boolean(raw?.isRead),
    createdAt: raw?.createdAt ?? null,
  };
}

/** { items, unreadCount }: unreadCount sits next to `data` in the API response. */
export function adaptNotifications(json) {
  return {
    items: listFrom(unwrap(json), 'items', 'notifications').map(adaptNotification),
    unreadCount: Number(json?.unreadCount ?? 0) || 0,
  };
}

export function adaptService(raw) {
  const provider = isObject(raw?.providerId) ? raw.providerId : null;
  return {
    id: idOf(raw),
    title: raw?.title ?? '',
    price: raw?.price ?? null,
    currency: raw?.currency ?? 'EGP',
    ratingAvg: raw?.ratingAvg ?? provider?.ratingAvg ?? null,
  };
}

export const adaptServices = (json) => listFrom(unwrap(json), 'items', 'services').map(adaptService);

/** The unread-messages count, whatever name the future endpoint gives it. */
export function adaptUnreadMessages(json) {
  const data = unwrap(json);
  const count = Number(data?.unreadCount ?? data?.count ?? json?.unreadCount ?? 0);
  return Number.isFinite(count) ? count : 0;
}
