import { type AddressValidator } from '@suite-common/networks';
import { getNetworkType } from '@suite-common/wallet-config';
import { isAddressBasedNetwork } from '@suite-common/wallet-utils';
import { yup } from '@suite-native/forms';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isNotNullOrUndefined } from '@trezor/utils';

export type XpubFormContext = {
    addressValidator: AddressValidator;
    symbol?: NetworkSymbol;
};

export const xpubFormValidationSchema = yup.object({
    xpubAddress: yup
        .string()
        .required()
        .test('is-invalid-address', 'Address is not valid', (value, { options }) => {
            const context = options.context as XpubFormContext | undefined;
            const symbol = context?.symbol;

            if (!symbol || !context?.addressValidator) return false;

            const networkType = getNetworkType(symbol);
            if (!isAddressBasedNetwork(networkType)) return true;

            return (
                isNotNullOrUndefined(value) &&
                isNotNullOrUndefined(symbol) &&
                context.addressValidator.isAddressValid(symbol, value)
            );
        }),
});
export type XpubFormValues = yup.InferType<typeof xpubFormValidationSchema>;
