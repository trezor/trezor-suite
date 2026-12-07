export const addressType = {
    ADDRESS: 'address',
    P2PKH: 'p2pkh',
    P2WPKH: 'p2wpkh',
    P2WSH: 'p2wsh',
    P2SH: 'p2sh',
    P2TR: 'p2tr',
    WITNESS_UNKNOWN: 'p2w-unknown',
} as const;

export type AddressType = (typeof addressType)[keyof typeof addressType];

// TODO: Hack: this shared union lists the corrections of every network family, against ADR-003.
// Each family should declare its own correction types and the messages for them, once it owns its
// Send form: https://github.com/trezor/trezor-suite/issues/36040
export type AddressCorrectionType = 'lowercase' | 'bchPrefix' | 'hexPrefix';

export type AppliedAddressCorrection = { address: string; type: AddressCorrectionType };

export type AddressCorrection = AppliedAddressCorrection | { address: string; type: 'unchanged' };

export type AddressValidator<TNetworkSymbol extends string> = {
    isAddressValid: (networkSymbol: TNetworkSymbol, address: string) => boolean;

    getAddressType: (networkSymbol: TNetworkSymbol, address: string) => AddressType | undefined;

    /** Only for networks that accept an address in a form Trezor does not. */
    autocorrectAddress?: (networkSymbol: TNetworkSymbol, address: string) => AddressCorrection;
};

/** A network module's validator, with the default `autocorrectAddress` filled in. */
export type ResolvedAddressValidator<TNetworkSymbol extends string> =
    AddressValidator<TNetworkSymbol> & {
        autocorrectAddress: (networkSymbol: TNetworkSymbol, address: string) => AddressCorrection;
    };
