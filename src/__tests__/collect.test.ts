
const mockExecFile = jest.fn();
jest.mock('child_process', () => ({
  execFile: mockExecFile,
}));
jest.mock('util', () => ({
  promisify: () => mockExecFile,
}));

import { readGeoclue } from '../collect';

// Save original platform
const originalPlatform = process.platform;

function setPlatform(platform: string) {
  Object.defineProperty(process, 'platform', { value: platform });
}

describe('geoclue collector', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatform('linux');
  });

  afterAll(() => {
    setPlatform(originalPlatform);
  });

  it('returns null on non-Linux platforms', async () => {
    setPlatform('darwin');
    const result = await readGeoclue();
    expect(result).toBeNull();
    expect(mockExecFile).not.toHaveBeenCalled();
  });

  it('collects location through the 5-step gdbus chain', async () => {
    // Step 1: GetClient
    mockExecFile.mockResolvedValueOnce({
      stdout: "('/org/freedesktop/GeoClue2/Client/1',)\n",
    });
    // Step 2: Set DesktopId
    mockExecFile.mockResolvedValueOnce({ stdout: '' });
    // Step 3: Start
    mockExecFile.mockResolvedValueOnce({ stdout: '' });
    // Step 4: Get Location path
    mockExecFile.mockResolvedValueOnce({
      stdout: "'/org/freedesktop/GeoClue2/Location/1'\n",
    });
    // Step 5: Get lat, lon, accuracy (parallel)
    mockExecFile.mockResolvedValueOnce({ stdout: '40.7484\n' });
    mockExecFile.mockResolvedValueOnce({ stdout: '-73.9857\n' });
    mockExecFile.mockResolvedValueOnce({ stdout: '50.0\n' });

    const result = await readGeoclue();
    expect(result).not.toBeNull();
    expect(result!.source).toBe('geoclue2');
    expect(result!.lat).toBe(40.7484);
    expect(result!.lon).toBe(-73.9857);
    expect(result!.accuracyMeters).toBe(50);
  });

  it('returns null when GetClient fails', async () => {
    mockExecFile.mockRejectedValueOnce(new Error('gdbus not found'));
    const result = await readGeoclue();
    expect(result).toBeNull();
  });

  it('returns null when client path not parseable', async () => {
    mockExecFile.mockResolvedValueOnce({ stdout: 'garbage output' });
    const result = await readGeoclue();
    expect(result).toBeNull();
  });

  it('defaults accuracy to 1000m when not parseable', async () => {
    mockExecFile.mockResolvedValueOnce({
      stdout: "('/org/freedesktop/GeoClue2/Client/1',)\n",
    });
    mockExecFile.mockResolvedValueOnce({ stdout: '' });
    mockExecFile.mockResolvedValueOnce({ stdout: '' });
    mockExecFile.mockResolvedValueOnce({
      stdout: "'/org/freedesktop/GeoClue2/Location/1'\n",
    });
    mockExecFile.mockResolvedValueOnce({ stdout: '51.5\n' });
    mockExecFile.mockResolvedValueOnce({ stdout: '-0.1\n' });
    mockExecFile.mockResolvedValueOnce({ stdout: 'NaN\n' });

    const result = await readGeoclue();
    expect(result).not.toBeNull();
    expect(result!.accuracyMeters).toBe(1000);
  });
});
