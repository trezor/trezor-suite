import { unique } from '@trezor/utils';
import {
    type Network,
    address as btcAddress,
    deriveAddresses as deriveNewAddresses,
} from '@trezor/utxo-lib';

import type { FetchIdentityIndex, PrederivedAddress, VinVout } from '../types/backend';

// Block and transaction fetches are spread over four Tor identities, each an isolated circuit.
export const getBlockIdentityIndex = (height: number) => (height & 0x3) as FetchIdentityIndex;

export const getTxIdentityIndex = (txid: string) =>
    (txid.charCodeAt(txid.length - 1) & 0x3) as FetchIdentityIndex;

export const isTxConfirmed = ({ blockHeight = -1 }: { blockHeight?: number }) => blockHeight > 0;

type VinVoutAddressTx = { vin: Pick<VinVout, 'addresses'>[]; vout: Pick<VinVout, 'addresses'>[] };

export const getAllTxAddresses = ({ vin, vout }: VinVoutAddressTx) =>
    unique(vin.concat(vout).flatMap(({ addresses = [] }) => addresses));

const doesAnyAddressFulfill = (
    { vin, vout }: VinVoutAddressTx,
    condition: (address: string) => boolean,
) => getAllTxAddresses({ vin, vout }).some(condition);

export const isTaprootAddress = (address: string, network: Network) =>
    btcAddress.getAddressType(address, network) === 'p2tr';

export const doesTxContainAddress = (address: string) => (tx: VinVoutAddressTx) =>
    doesAnyAddressFulfill(tx, addr => addr === address);

export const isDoublespend = (
    { vin: vinA }: { vin: VinVout[] },
    { vin: vinB }: { vin: VinVout[] },
) =>
    vinA.some(({ txid: txidA, vout: voutA = 0 }) =>
        vinB.some(({ txid: txidB, vout: voutB = 0 }) => txidA === txidB && voutA === voutB),
    );

export const deriveAddresses = (
    prederived: PrederivedAddress[] = [],
    ...[descriptor, type, from, count, network]: Parameters<typeof deriveNewAddresses>
) => {
    const fromPrederived = Math.min(from, prederived.length);
    const countPrederived = Math.min(prederived.length - fromPrederived, count);
    const fromNew = Math.max(from, prederived.length);
    const countNew = Math.max(count - countPrederived, 0);

    const derived = countNew
        ? deriveNewAddresses(descriptor, type, fromNew, countNew, network)
        : [];

    return prederived.slice(fromPrederived, fromPrederived + countPrederived).concat(derived);
};

export const identifyWsError = (error: Error) => {
    switch (error?.message) {
        // https://github.com/websockets/ws/blob/0b235e0f9b650b1bdcbdb974cbeaaaa6a0797855/lib/websocket.js#L891
        case 'Unexpected server response: 403':
            return 'ERROR_FORBIDDEN';
        // Connection timeout: file://./../../../websocket-client/src/client.ts
        // Request timeout: file://./../../../blockchain-link-types/src/constants/errors.ts
        case 'websocket_timeout':
        case 'Websocket timeout':
            return 'ERROR_TIMEOUT';
        case 'Block not found':
            return 'ERROR_BLOCK_NOT_FOUND';
        case 'Unsupported script filter taproot-noordinals':
            return 'ERROR_UNSUPPORTED_NOORDINALS';
        default:
            return 'ERROR_OTHER';
    }
};
