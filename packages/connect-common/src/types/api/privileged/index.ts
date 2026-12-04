import type { describeTransaction } from '../bitcoin/describeTransaction';
import type { ethereumDescribeTransaction } from '../ethereum/ethereumDescribeTransaction';
import type { TrezorConnectEvolu } from '../evolu';
import type { TrezorConnectManagement } from '../management';
import type { solanaDescribeTransaction } from '../solana/solanaDescribeTransaction';

// Methods only Trezor Suite may call, kept out of the public API (`Omit<Callable, keyof Privileged>`).
// Evolu identity operations export secret key material, and the transaction operations serve only
// Suite's own transactions.
export type TrezorConnectPrivilegedMethods = TrezorConnectManagement &
    TrezorConnectEvolu & {
        describeTransaction: typeof describeTransaction;
        solanaDescribeTransaction: typeof solanaDescribeTransaction;
        ethereumDescribeTransaction: typeof ethereumDescribeTransaction;
    };
