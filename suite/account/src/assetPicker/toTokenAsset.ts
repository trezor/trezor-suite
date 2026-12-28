import { type TokensWithRates } from '@suite-common/wallet-utils';

import { type AccountAsset } from './accountAssetTypes';

export const toTokenAsset = (token: TokensWithRates): AccountAsset => ({ type: 'token', token });
