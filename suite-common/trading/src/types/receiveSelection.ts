import { type AccountKey } from '@suite-common/wallet-types';

export type ReceiveSelection =
    | { type: 'account'; accountKey: AccountKey; address?: string }
    | { type: 'external'; address: string; extraField?: string };

export type ExternalReceiveChange = Omit<Extract<ReceiveSelection, { type: 'external' }>, 'type'>;
