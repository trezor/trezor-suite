import { EVM_SPENDER_LABELS } from '@suite-common/suite-constants';

export const EVERSTAKE_PROTOCOL_NAME = 'Everstake';

// The four contracts EVM_SPENDER_LABELS names "Lido". They are listed here again because that list
// only names contracts: it needs a "staking protocol" flag before it can replace this set, since
// not every contract in it is a staking one.
export const LIQUID_STAKING_CONTRACTS: ReadonlySet<string> = new Set([
    '0x889edc2edab5f40e902b864ad4d7ade8e412f9b1',
    '0xae7ab96520de3a18e5e111b5eaab095312d7fe84',
    '0xa88f0329c2c4ce51ba3fc619bbf44efe7120dd0d',
    '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0',
]);

export const getKnownEvmContractName = (address: string | undefined) =>
    address === undefined ? undefined : EVM_SPENDER_LABELS[address.toLowerCase()];
