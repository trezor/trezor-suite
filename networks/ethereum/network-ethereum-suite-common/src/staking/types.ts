import { type StakeFormState, type StakeType } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type EthNetwork = 'hoodi' | 'mainnet';

export type StakeTxBaseArgs = {
    from: string;
    symbol: NetworkSymbol;
    identity?: string;
};

export interface GetStakeFormsDefaultValuesParams {
    address: string;
    stakeType: StakeFormState['stakeType'];
    amount?: string;
}

export type VerifyEthereumStakingLiveStateParams = {
    stakeType: StakeType;
    from: string;
    symbol: NetworkSymbol;
    identity?: string;
    amount?: string;
};
