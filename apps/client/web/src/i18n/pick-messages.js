/**
 * Only the namespaces a segment needs go to the browser (next-intl serializes messages into the page).
 * Nested NextIntlClientProvider replaces, not merges, so each layout passes the full set it needs.
 */
export function pickMessages(messages, namespaces) {
  return Object.fromEntries(namespaces.filter((namespace) => namespace in messages).map((namespace) => [namespace, messages[namespace]]));
}
