import type { ZodType } from "zod";

export interface PersistenceSpec<T> {
  key: string;
  version: number;
  schema: ZodType<T>;
  migrate?: (data: unknown, fromVersion: number) => unknown;
}

interface Envelope {
  version: number;
  data: unknown;
}

function isEnvelope(value: unknown): value is Envelope {
  return (
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    "data" in value &&
    typeof (value as Envelope).version === "number"
  );
}

/**
 * Reads versioned, validated data from localStorage.
 * Any malformed, corrupted, or future-versioned payload is ignored so the
 * application can boot with defaults instead of crashing.
 */
export function loadPersisted<T>(spec: PersistenceSpec<T>): T | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(spec.key);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isEnvelope(parsed)) {
      console.warn(`[GLITCH] Ignoring malformed save for "${spec.key}".`);
      return null;
    }

    let data = parsed.data;

    if (parsed.version > spec.version) {
      console.warn(
        `[GLITCH] Save "${spec.key}" was written by a newer version (${parsed.version}). Starting fresh.`,
      );
      return null;
    }

    if (parsed.version !== spec.version && spec.migrate) {
      data = spec.migrate(data, parsed.version);
    }

    const result = spec.schema.safeParse(data);
    if (!result.success) {
      console.warn(`[GLITCH] Save "${spec.key}" failed validation. Starting fresh.`, result.error.issues);
      return null;
    }

    return result.data;
  } catch (error) {
    console.warn(`[GLITCH] Could not read save "${spec.key}". Starting fresh.`, error);
    return null;
  }
}

export function savePersisted<T>(spec: Pick<PersistenceSpec<T>, "key" | "version">, data: T): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const envelope: Envelope = { version: spec.version, data };
    window.localStorage.setItem(spec.key, JSON.stringify(envelope));
  } catch (error) {
    console.warn(`[GLITCH] Could not write save "${spec.key}".`, error);
  }
}

export function removePersisted(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.warn(`[GLITCH] Could not remove save "${key}".`, error);
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
