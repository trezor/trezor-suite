import { BITCOIN_ONLY_SYMBOLS } from '@suite-common/suite-constants';
import { type Account } from '@suite-common/wallet-types';
import { isArrayMember } from '@trezor/utils';

// m/purpose'/coin'/account'
const ACCOUNT_COIN_TYPE = /^m\/\d+'\/(\d+)'\//;

/**
 * The SLIP-44 coin types of contact addresses: Testnet with Regtest. The firmware has contacts only
 * on Bitcoin testnets: it neither attests a mainnet address nor shows a contact's name for a
 * mainnet output.
 */
export const CONTACTS_SLIP44S: readonly number[] = [1];

type ContactsAccount = Pick<Account, 'symbol' | 'networkType' | 'accountType' | 'path'>;

/**
 * The SLIP-44 coin type of the contact addresses the account pays or shares, or undefined for an
 * account without contact payments. Contacts are on Bitcoin testnets only, and a CoinJoin account
 * has no receive chain the Trezor attests.
 */
export const getContactsSlip44 = ({
    symbol,
    networkType,
    accountType,
    path,
}: ContactsAccount): number | undefined => {
    if (
        networkType !== 'bitcoin' ||
        accountType === 'coinjoin' ||
        !isArrayMember(symbol, BITCOIN_ONLY_SYMBOLS)
    ) {
        return undefined;
    }

    // The Trezor attests an address only on a path whose coin type is its network's SLIP-44.
    const coinType = ACCOUNT_COIN_TYPE.exec(`${path}/`)?.[1];
    const slip44 = coinType === undefined ? undefined : Number(coinType);

    return slip44 !== undefined && CONTACTS_SLIP44S.includes(slip44) ? slip44 : undefined;
};
