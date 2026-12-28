import { type TronResourceType } from '@suite-common/wallet-types';
import { type TronAccountExtraData } from '@trezor/blockchain-link-types';
import { getTronAccountResources, getTronResourceGain } from '@trezor/network-tron-suite-common';

export const getResourceGain = (
    amount: string,
    resourceType: TronResourceType,
    resources: TronAccountExtraData | undefined,
): number | null =>
    resources === undefined
        ? null
        : getTronResourceGain({
              amountTrx: amount,
              resource: resourceType,
              resources: getTronAccountResources({
                  networkType: 'tron',
                  misc: { tronResources: resources },
              }),
          });
