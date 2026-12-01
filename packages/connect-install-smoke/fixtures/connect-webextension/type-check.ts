import TrezorConnectWebext, {
    DEVICE_EVENT,
    ERRORS,
    type Manifest,
} from '@trezor/connect-webextension';

type InitParams = Parameters<typeof TrezorConnectWebext.init>[0];

const _connectWebext: typeof TrezorConnectWebext = TrezorConnectWebext;
const _deviceEvent: typeof DEVICE_EVENT = DEVICE_EVENT;
const _errors: typeof ERRORS = ERRORS;

export type { InitParams, Manifest };
export { _connectWebext, _deviceEvent, _errors };
