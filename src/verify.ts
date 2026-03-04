
import { ethers } from 'ethers';
import type {
  LocationStamp,
  StampVerificationResult,
} from '@decentralized-geo/astral-sdk/plugins';
import { canonicalize } from './canonicalize';

/**
 * Verify a geoclue stamp's internal validity.
 *
 * Checks:
 * 1. Structure: lpVersion, plugin name, required fields
 * 2. Signatures: ECDSA recovery matches declared signer
 * 3. Signals: coordinate bounds, accuracy bounds, Linux platform
 */
export async function verifyGeoclueStamp(
  stamp: LocationStamp
): Promise<StampVerificationResult> {
  const details: Record<string, unknown> = {};
  let signaturesValid = true;
  let structureValid = true;
  let signalsConsistent = true;

  // --- Structure checks ---
  if (stamp.lpVersion !== '0.2') {
    structureValid = false;
    details.lpVersionError = `Expected '0.2', got '${stamp.lpVersion}'`;
  }
  if (!stamp.location || !stamp.temporalFootprint) {
    structureValid = false;
    details.missingFields = true;
  }
  if (stamp.plugin !== 'geoclue') {
    structureValid = false;
    details.pluginMismatch = `Expected 'geoclue', got '${stamp.plugin}'`;
  }

  // --- Signature verification ---
  if (!stamp.signatures || stamp.signatures.length === 0) {
    signaturesValid = false;
    details.noSignatures = true;
  } else {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { signatures: _, ...unsigned } = stamp;
    const message = canonicalize(unsigned);

    for (const sig of stamp.signatures) {
      try {
        const recovered = ethers.verifyMessage(message, sig.value);
        if (recovered.toLowerCase() !== sig.signer.value.toLowerCase()) {
          signaturesValid = false;
          details.signatureMismatch = {
            expected: sig.signer.value,
            recovered,
          };
        }
      } catch (e) {
        signaturesValid = false;
        details.signatureError = e instanceof Error ? e.message : String(e);
      }
    }
  }

  // --- Signal checks (GeoClue2-specific) ---
  const loc = stamp.location as { coordinates?: number[] } | undefined;
  if (loc?.coordinates) {
    const [lon, lat] = loc.coordinates;
    if (lat < -90 || lat > 90) {
      signalsConsistent = false;
      details.invalidLatitude = lat;
    }
    if (lon < -180 || lon > 180) {
      signalsConsistent = false;
      details.invalidLongitude = lon;
    }
  }
  if (stamp.signals) {
    const accuracy = stamp.signals.accuracyMeters as number | undefined;
    const platform = stamp.signals.platform as string | undefined;
    if (accuracy !== undefined && accuracy <= 0) {
      signalsConsistent = false;
      details.invalidAccuracy = accuracy;
    }
    if (platform !== undefined && platform !== 'linux') {
      signalsConsistent = false;
      details.invalidPlatform = platform;
    }
  }

  return {
    valid: signaturesValid && structureValid && signalsConsistent,
    signaturesValid,
    structureValid,
    signalsConsistent,
    details,
  };
}
