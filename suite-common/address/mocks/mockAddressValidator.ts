import { type AddressValidator } from '@suite-common/networks';

export const mockAddressValidator = (
    overrides: Partial<AddressValidator> = {},
): AddressValidator => ({
    isAddressValid: () => false,
    getAddressType: () => undefined,
    autocorrectAddress: (_symbol, address) => ({ address, type: 'unchanged' }),
    ...overrides,
});
