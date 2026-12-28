import { useWalletStatus } from './useWalletStatus';
import { type DeviceBlock, getDeviceBlock } from './walletStatus';

/**
 * Why a step that needs the Trezor, such as adding a network, cannot go ahead right now, or
 * undefined when it can. Reading and choosing never need it.
 */
export const useDeviceBlock = (): DeviceBlock | undefined => getDeviceBlock(useWalletStatus());
