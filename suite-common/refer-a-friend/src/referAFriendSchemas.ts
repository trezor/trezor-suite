import {
    FiniteNumberFromString,
    NonNegativeNumber,
    Null,
    String,
    type TypeError,
    Unknown,
    array,
    brand,
    err,
    literal,
    nonNegative,
    nullOr,
    object,
    ok,
    record,
    union,
} from '@evolu/common';

import { isFiatBaseCurrencyCode } from '@trezor/blockchain-link-types';
import { isWhitelistedHost } from '@trezor/utils';

const REFER_A_FRIEND_ALLOWED_HOSTS = ['localhost', 'trezor.io', 'sldev.cz'];

// The API sends uppercase ISO codes, while the supported base currencies are keyed in lowercase.
const isSupportedFiatCurrency = (fiatCurrency: string) =>
    isFiatBaseCurrencyCode(fiatCurrency.toLowerCase());

const isTrezorTermsUrl = (termsUrl: string) => {
    try {
        const { protocol, hostname } = new URL(termsUrl);

        return protocol === 'https:' && isWhitelistedHost(hostname, REFER_A_FRIEND_ALLOWED_HOSTS);
    } catch {
        return false;
    }
};

export type ReferralFiatCurrencyError = TypeError<'ReferralFiatCurrency'>;

const ReferralFiatCurrency = brand(
    'ReferralFiatCurrency',
    String,
    value =>
        isSupportedFiatCurrency(value)
            ? ok()
            : err<ReferralFiatCurrencyError>({ type: 'ReferralFiatCurrency' }),
    () => 'The currency is not supported.',
);

export type ReferralTermsUrlError = TypeError<'ReferralTermsUrl'>;

const ReferralTermsUrl = brand(
    'ReferralTermsUrl',
    String,
    value =>
        isTrezorTermsUrl(value) ? ok() : err<ReferralTermsUrlError>({ type: 'ReferralTermsUrl' }),
    () => 'The value is not a Trezor terms URL.',
);

export const ReferralProgram = object(
    {
        fiatCurrency: ReferralFiatCurrency,
        rewardAmount: NonNegativeNumber,
        friendDiscountPercentage: NonNegativeNumber,
        minimumOrderAmount: NonNegativeNumber,
        redemptionLimit: NonNegativeNumber,
        termsUrl: ReferralTermsUrl,
    },
    record(String, Unknown),
);

export type ReferralProgram = typeof ReferralProgram.Output;

const InactiveReferralAccount = object(
    {
        status: union('none', 'left', 'suspended'),
        joinedAt: nullOr(String),
        code: Null,
        shareUrl: Null,
        redemptionCount: nullOr(NonNegativeNumber),
        redemptionPeriodResetsAt: Null,
    },
    record(String, Unknown),
);

const ActiveReferralAccount = object(
    {
        status: literal('active'),
        joinedAt: String,
        code: String,
        shareUrl: String,
        redemptionCount: NonNegativeNumber,
        // Expected to be defined only when the user is at their redemptions limit.
        redemptionPeriodResetsAt: nullOr(String),
    },
    record(String, Unknown),
);

export const ReferralAccount = union(InactiveReferralAccount, ActiveReferralAccount);

export type ActiveReferralAccount = typeof ActiveReferralAccount.Output;
export type ReferralAccount = typeof ReferralAccount.Output;
export type ReferralAccountStatus = ReferralAccount['status'];

const referralVoucherBaseProps = {
    // The API sends the amount as a decimal string, e.g. "20.00".
    // It is parsed to number during validation, so that the type is simple in suite code.
    amount: union(NonNegativeNumber, nonNegative(FiniteNumberFromString)),
    fiatCurrency: String,
    orderPaidAt: String,
    availableAt: String,
};

const PendingReferralVoucher = object(
    {
        ...referralVoucherBaseProps,
        status: literal('pending'),
        code: Null,
        expiresAt: Null,
        usedAt: Null,
    },
    record(String, Unknown),
);

const UnusedReferralVoucher = object(
    {
        ...referralVoucherBaseProps,
        status: union('available', 'expired', 'canceled'),
        code: String,
        expiresAt: String,
        usedAt: Null,
    },
    record(String, Unknown),
);

const UsedReferralVoucher = object(
    {
        ...referralVoucherBaseProps,
        status: literal('used'),
        code: String,
        expiresAt: String,
        usedAt: String,
    },
    record(String, Unknown),
);

export const ReferralVoucher = union(PendingReferralVoucher, UnusedReferralVoucher, UsedReferralVoucher);

export type ReferralVoucher = typeof ReferralVoucher.Output;
export type ReferralVoucherStatus = ReferralVoucher['status'];

export const ReferralVouchersResponse = object(
    { vouchers: array(ReferralVoucher) },
    record(String, Unknown),
);
