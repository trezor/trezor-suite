import { type TokenInfoBranded } from '@suite-common/tokens';
import { isStellarContractToken } from '@suite-common/wallet-utils';

import { type AccountOverviewFlow } from './types';

/** Contract tokens are not spendable on mobile yet, so the send flow does not list them. */
export const isTokenListedInFlow = (token: TokenInfoBranded, flowType: AccountOverviewFlow) =>
    flowType !== 'send' || !isStellarContractToken(token);
