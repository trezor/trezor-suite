import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

export type IODetailsType = WalletAccountTransaction['details']['vin'][number];
