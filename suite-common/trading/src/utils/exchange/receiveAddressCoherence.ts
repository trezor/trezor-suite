import { type CryptoId } from 'invity-api';

import { type AddressValidator } from '@suite-common/networks';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { cryptoIdToNetworkSymbol } from '../../utils';

export const isReceiveAddressValid = (
    addressValidator: AddressValidator,
    receiveAddress: string,
    receiveSymbol: NetworkSymbol,
): boolean => {
    try {
        return addressValidator.isAddressValid(receiveSymbol, receiveAddress);
    } catch {
        return false;
    }
};

type IsReceiveAddressCoherentProps = {
    addressValidator: AddressValidator;
    receiveAddress: string | undefined;
    receiveCryptoId: CryptoId | undefined;
    receiveAccountKey?: string;
    receiveAccountSymbol?: NetworkSymbol;
};

export const isReceiveAddressCoherent = ({
    addressValidator,
    receiveAddress,
    receiveCryptoId,
    receiveAccountKey,
    receiveAccountSymbol,
}: IsReceiveAddressCoherentProps): boolean => {
    if (!receiveAddress) {
        return true;
    }

    const receiveSymbol = receiveCryptoId ? cryptoIdToNetworkSymbol(receiveCryptoId) : undefined;
    if (!receiveSymbol) {
        return false;
    }

    if (!isReceiveAddressValid(addressValidator, receiveAddress, receiveSymbol)) {
        return false;
    }

    if (receiveAccountKey) {
        return receiveAccountSymbol === receiveSymbol;
    }

    return true;
};
