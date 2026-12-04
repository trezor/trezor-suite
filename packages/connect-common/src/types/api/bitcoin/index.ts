import type { composePsbt } from './composePsbt';
import type { composeTransaction } from './composeTransaction';
import type { signTransaction } from './signTransaction';

// Bitcoin-specific operations
export type TrezorConnectBitcoin = {
    signTransaction: typeof signTransaction;
    composePsbt: typeof composePsbt;
    composeTransaction: typeof composeTransaction;
};
