import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type AllowanceStepToken = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress;
};
