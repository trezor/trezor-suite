import { type TranslationKey } from '@suite/intl';

import { type DeviceBlock } from './walletStatus';

/** What to tell the user, and to do, when a step that needs the Trezor cannot go ahead. */
export const DEVICE_BLOCK_MESSAGES: Record<DeviceBlock, TranslationKey> = {
    disconnected: 'TR_NS_RECEIVE_CONNECT_TREZOR',
    unavailable: 'TR_NS_DEVICE_UNAVAILABLE',
    none: 'TR_NS_DEVICE_NONE',
    'discovery-running': 'TR_NS_DEVICE_WAIT_DISCOVERY',
};
