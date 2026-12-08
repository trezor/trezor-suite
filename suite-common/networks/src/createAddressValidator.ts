import type {
    AddressCorrection,
    AddressValidator as NetworkAddressValidator,
} from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { NetworkModuleRepositoryDep } from './NetworkModuleRepository';

export type AddressValidator = Omit<
    NetworkAddressValidator<NetworkSymbol>,
    'autocorrectAddress'
> & {
    autocorrectAddress: (symbol: NetworkSymbol, address: string) => AddressCorrection;
};

export type AddressValidatorDeps = NetworkModuleRepositoryDep;

export type AddressValidatorDep = {
    addressValidator: AddressValidator;
};

export const injectAddressValidator = (services: any): AddressValidatorDep => ({
    addressValidator: services.networks.addressValidator,
});

export const createAddressValidator = (deps: AddressValidatorDeps): AddressValidator => ({
    isAddressValid: (symbol: NetworkSymbol, address: string) =>
        deps.networkModuleRepository.get(symbol).addressValidator.isAddressValid(symbol, address),

    getAddressType: (symbol: NetworkSymbol, address: string) =>
        deps.networkModuleRepository.get(symbol).addressValidator.getAddressType(symbol, address),

    autocorrectAddress: (symbol: NetworkSymbol, address: string) => {
        const { addressValidator } = deps.networkModuleRepository.get(symbol);

        return (
            addressValidator.autocorrectAddress?.(symbol, address) ?? {
                address,
                type: 'unchanged',
            }
        );
    },
});
