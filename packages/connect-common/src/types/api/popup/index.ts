import type { getAccountInfo } from '../account/getAccountInfo';
import type { sendTransaction } from '../bitcoin/sendTransaction';
import type { pushTransaction } from '../blockchain/pushTransaction';

// Methods Trezor Suite serves to hosts by itself, with its accounts and backends (see
// @trezor/blockchain-core), instead of calling them in Connect core.
export type TrezorConnectPopupMethods = {
    pushTransaction: typeof pushTransaction;
    getAccountInfo: typeof getAccountInfo;
    sendTransaction: typeof sendTransaction;
};
