export interface PosDevice {
  id: string;
  secret: string;
  name: string;
  floor: 2 | 4;
  confirmed: boolean;
}
export const POS_DEVICE_STORAGE_KEY: string;
export function readPosDevice(storage: Storage): PosDevice | null;
export function requirePosDevice(storage: Storage, expectedFloor?: number | null): PosDevice;
export function createPosDevice(cryptoApi: Crypto, name: string, floor: 2 | 4): PosDevice;
export function savePosDevice(storage: Storage, device: PosDevice): PosDevice;
