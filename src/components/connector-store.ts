import { CONNECTORS, TOOLS, type Connector, type Tool } from './tool-data';

// ─── Connector enablement store ─────────────────────────────────────────────
//
// Shared, framework-free state describing which connectors are currently
// enabled. The Connections tab WRITES to it (toggles); the ToolPicker READS
// from it so only tools belonging to enabled connectors are selectable.
//
// It lives in the component module (next to the picker's data layer) so the
// component stays the single source of truth — the Persona pages import the
// same store rather than holding their own copy.

type Listener = () => void;

// Seed: every connector enabled by default.
const enabled = new Set<string>(CONNECTORS.map(c => c.id));
const listeners = new Set<Listener>();

function emit(): void {
  listeners.forEach(fn => fn());
}

export function isConnectorEnabled(id: string): boolean {
  return enabled.has(id);
}

export function setConnectorEnabled(id: string, on: boolean): void {
  const changed = on ? !enabled.has(id) : enabled.has(id);
  if (!changed) return;
  if (on) enabled.add(id);
  else enabled.delete(id);
  emit();
}

export function toggleConnector(id: string): boolean {
  const next = !enabled.has(id);
  setConnectorEnabled(id, next);
  return next;
}

/** Connectors that are currently enabled, in catalog order. */
export function enabledConnectors(): Connector[] {
  return CONNECTORS.filter(c => enabled.has(c.id));
}

/** Tools whose parent connector is currently enabled, in catalog order. */
export function enabledTools(): Tool[] {
  return TOOLS.filter(t => enabled.has(t.connectorId));
}

/** Subscribe to enablement changes. Returns an unsubscribe function. */
export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
