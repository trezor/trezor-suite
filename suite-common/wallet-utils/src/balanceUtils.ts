import { type Locale } from '@suite-common/locale';
import { type Account } from '@suite-common/wallet-types';
import { BigNumber, localizeNumber } from '@trezor/utils';

export const isZero = (value: string) => {
    const valueBig = new BigNumber(value);

    return valueBig.isZero();
};

export const isPositiveBalance = (value: string) => new BigNumber(value).isGreaterThan(0);

export const isAccountBelowReserve = (account: Account) =>
    (account.networkType === 'ripple' || account.networkType === 'stellar') &&
    new BigNumber(account.balance).isLessThan(account.misc.reserve);

export const formatCoinBalance = (value: string, locale: Locale = 'en-US') => {
    const MAX_NUMBERS = 9;
    const balanceBig = new BigNumber(value);

    if (balanceBig.isZero() || balanceBig.isNaN()) return '0';

    // instead of splitting on input `value`, do it on "normalized" BN string (it strips leading zeros)
    const parts = balanceBig.abs().toFixed().split('.');
    const hasDecimals = parts.length > 1;

    if (hasDecimals) {
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const integerPart: string = parts[0];
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const fractionalPart: string = parts[1];
        const integerPartLength = integerPart.length || 1;
        const fractionalPartLength = fractionalPart.length;
        const fixCount = Math.max(MAX_NUMBERS - integerPartLength, 0); // don't go lower than 0
        const isTruncated = fractionalPartLength > fixCount;
        // fix to max visible numbers with decimals
        const fixedBalance = balanceBig.toFixed(fixCount, 1);
        const fixedBalanceBig = new BigNumber(fixedBalance);

        // indicate the dust
        const noDecimalsLeft = fixedBalanceBig.isInteger();
        if (noDecimalsLeft) {
            return localizeNumber(fixedBalanceBig, locale, 2);
        }

        const localizedBalance = localizeNumber(fixedBalanceBig, locale);

        return isTruncated ? `${localizedBalance}…` : localizedBalance;
    }

    return localizeNumber(balanceBig, locale);
};
