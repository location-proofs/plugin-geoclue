
/**
 * GeoClue2 reading from the D-Bus location daemon.
 */
export interface GeoclueReading {
  source: 'geoclue2';
  lat: number;
  lon: number;
  accuracyMeters: number;
  altitudeMeters?: number;
  timestamp: number;
}

export interface GeocluePluginOptions {
  /** Per-step timeout in milliseconds (default: 8000) */
  timeoutMs?: number;
  /** Deterministic private key for signing. If omitted, generates a random wallet. */
  privateKey?: string;
  /** Duration of temporal footprint in seconds (default: 60) */
  durationSeconds?: number;
}
