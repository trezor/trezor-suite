import { useSelector } from 'react-redux';

import { cryptoIdToNetworkAndContractAddress, selectBuyFormCryptoId } from '@suite-common/trading';
import { useStellarInactiveToken } from '@trezor/network-stellar-suite';

import { selectBuyFormReceiveAccount } from '../state/buyFormReceiveSelectors';

export const useBuyFormTokenActivation = (isEnabled: boolean) => {
    const receiveAccount = useSelector(selectBuyFormReceiveAccount);
    const cryptoId = useSelector(selectBuyFormCryptoId);
    const { contractAddress } = cryptoIdToNetworkAndContractAddress(cryptoId);

    return useStellarInactiveToken(isEnabled ? receiveAccount : undefined, contractAddress);
};
