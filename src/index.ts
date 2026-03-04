
/**
 * GeoClue2 Location Proof Plugin
 *
 * Collects location from the GeoClue2 D-Bus daemon on Linux.
 * GeoClue2 aggregates WiFi, cell, and IP signals.
 * Requires: geoclue-2.0 package, D-Bus system bus access.
 *
 * Usage:
 * ```typescript
 * import { GeocluePlugin } from '@location-proofs/plugin-geoclue';
 *
 * const plugin = new GeocluePlugin();
 * const sdk = new AstralSDK({ chainId: 11155111 });
 * sdk.plugins.register(plugin);
 * ```
 */

import { ethers } from 'ethers';
import type {
  LocationProofPlugin,
  Runtime,
  RawSignals,
  UnsignedLocationStamp,
  LocationStamp,
  StampSigner,
  StampVerificationResult,
  CollectOptions,
} from '@decentralized-geo/astral-sdk/plugins';
import type { GeocluePluginOptions } from './types';
import { collectGeoclue } from './collect';
import { createStampFromSignals } from './create';
import { signStamp } from './sign';
import { verifyGeoclueStamp } from './verify';

export class GeocluePlugin implements LocationProofPlugin {
  readonly name = 'geoclue';
  readonly version = '0.1.0';
  readonly runtimes: Runtime[] = ['node'];
  readonly requiredCapabilities: string[] = [];
  readonly description =
    'GeoClue2 plugin — queries the Linux GeoClue2 D-Bus daemon for location. ' +
    'Linux only. Requires geoclue-2.0 and D-Bus system bus access.';

  private readonly timeoutMs: number;
  private readonly durationSeconds: number;
  private readonly wallet: ethers.Wallet | ethers.HDNodeWallet;

  constructor(options: GeocluePluginOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 8000;
    this.durationSeconds = options.durationSeconds ?? 60;
    this.wallet = options.privateKey
      ? new ethers.Wallet(options.privateKey)
      : ethers.Wallet.createRandom();
  }

  async collect(_options?: CollectOptions): Promise<RawSignals> {
    return collectGeoclue(this.timeoutMs);
  }

  async create(signals: RawSignals): Promise<UnsignedLocationStamp> {
    return createStampFromSignals(signals, this.version, this.durationSeconds);
  }

  async sign(stamp: UnsignedLocationStamp, signer?: StampSigner): Promise<LocationStamp> {
    return signStamp(stamp, this.wallet, signer);
  }

  async verify(stamp: LocationStamp): Promise<StampVerificationResult> {
    return verifyGeoclueStamp(stamp);
  }
}

export type { GeoclueReading, GeocluePluginOptions } from './types';
export { collectGeoclue, readGeoclue } from './collect';
export { createStampFromSignals } from './create';
export { signStamp } from './sign';
export { verifyGeoclueStamp } from './verify';
export { canonicalize } from './canonicalize';
