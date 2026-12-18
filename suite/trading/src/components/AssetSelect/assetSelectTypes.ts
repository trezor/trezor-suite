import { type ComponentProps } from 'react';

import { type CryptoId } from 'invity-api';

import { type AssetSymbol } from '@suite/assets';
import { type TradeableAssetSearchFields } from '@suite-common/trading';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type AssetSelectOption = {
    id: CryptoId;
    networkSymbol: NetworkSymbol;
    contractAddress: ComponentProps<typeof AssetSymbol>['contractAddress'];
    searchFields: TradeableAssetSearchFields;
};
