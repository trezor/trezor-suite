import type { discoverAccounts } from '../account/discoverAccounts';
import type { authorizeCoinjoin } from '../bitcoin/authorizeCoinjoin';
import type { cancelCoinjoinAuthorization } from '../bitcoin/cancelCoinjoinAuthorization';
import type { describeTransaction } from '../bitcoin/describeTransaction';
import type { TrezorConnectContacts } from '../contacts';
import type { firmwareUpdate } from '../device/firmwareUpdate';
import type { ethereumDescribeTransaction } from '../ethereum/ethereumDescribeTransaction';
import type { TrezorConnectEvolu } from '../evolu';
import type { TrezorConnectManagement } from '../management';
import type { solanaDescribeTransaction } from '../solana/solanaDescribeTransaction';

// Methods only Trezor Suite may call, kept out of the public API. Evolu identity operations export
// secret key material, the transaction operations serve only Suite's own transactions, and the
// firmware update, discovery, coinjoin authorization and contacts are Suite's own.
export type TrezorConnectPrivileged = TrezorConnectManagement &
    TrezorConnectEvolu &
    TrezorConnectContacts & {
        firmwareUpdate: typeof firmwareUpdate;
        discoverAccounts: typeof discoverAccounts;
        authorizeCoinjoin: typeof authorizeCoinjoin;
        cancelCoinjoinAuthorization: typeof cancelCoinjoinAuthorization;
        describeTransaction: typeof describeTransaction;
        solanaDescribeTransaction: typeof solanaDescribeTransaction;
        ethereumDescribeTransaction: typeof ethereumDescribeTransaction;
    };
