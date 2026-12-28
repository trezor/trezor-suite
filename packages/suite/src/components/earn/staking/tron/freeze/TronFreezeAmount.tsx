import { useEffect, useRef, useState } from 'react';
import { useFormState, useWatch } from 'react-hook-form';

import {
    BaseCurrencyValue,
    FormattedCryptoAmount,
    validateDecimals,
    validateMin,
    validateReserveOrBalance,
} from '@suite/amount';
import { AssetSymbol } from '@suite/assets';
import { Translation, useTranslation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { formatStakingAmount } from '@suite-common/earn-staking';
import { type StakingAmount, TRON_STAKE_RESERVE } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { AMOUNT_MAX_LENGTH } from '@suite-common/wallet-core';
import { asAmountSubunit, subunitsToUnits, toFiatCurrency } from '@suite-common/wallet-utils';
import { Banner, Button, Column, Row, Text } from '@trezor/components';
import { NumberInput } from '@trezor/product-components';
import { BigNumber } from '@trezor/utils';

import { EarnAmountInputHeading } from '#src/components/earn/common/EarnAmountInputHeading';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TronCurrencySwitchButton } from '../TronCurrencySwitchButton';
import { useTronStakeContext } from '../TronStakeContext';
import { useRevalidateTronAmount } from '../hooks/useRevalidateTronAmount';

type FiatRounding = typeof BigNumber.ROUND_FLOOR | typeof BigNumber.ROUND_CEIL;

export const TronFreezeAmount = () => {
    const locale = useSelector(selectLanguage);
    const { translationString } = useTranslation();
    const { CryptoAmountFormatter } = useFormatters();
    const { account, form, actions, amountInput, amountBounds, fees } = useTronStakeContext();
    const { control, getValues, setValue, clearErrors } = form.methods;
    const { errors } = useFormState({ control });
    const amountErrorMessage = errors.amount?.message;
    const fiatAmountErrorMessage = errors.fiatAmount?.message;
    const isDisabled = !!actions.pendingTxid;

    const [isMaxActive, setIsMaxActive] = useState(false);
    const isCryptoAmountSource = useRef(false);

    const {
        currency,
        setCurrency,
        onCryptoAmountChange,
        onFiatAmountChange,
        currentRate,
        baseCurrencyCode,
    } = amountInput;

    const amount = useWatch({ control, name: 'amount' });

    useRevalidateTronAmount({ methods: form.methods, limitsKey: JSON.stringify(amountBounds) });

    const toUnits = (value: StakingAmount) =>
        formatStakingAmount({ amount: value, networkSymbol: account.symbol });

    const availableBalance = subunitsToUnits({
        value: asAmountSubunit(new BigNumber(account.availableBalance)),
        symbol: account.symbol,
    }).toString();
    const minStakingAmount = amountBounds === null ? null : toUnits(amountBounds.min);
    const maxStakingAmount = amountBounds === null ? null : toUnits(amountBounds.max);
    const reserve = toUnits(TRON_STAKE_RESERVE);

    const networkDisplaySymbol = getNetworkDisplaySymbol(account.symbol);

    const formatCryptoAmount = (value: string) =>
        CryptoAmountFormatter.format(value, {
            symbol: account.symbol,
            isBalance: true,
            withSymbol: false,
        });

    const toFiat = (value: string, roundingMode: FiatRounding) =>
        currentRate?.rate
            ? toFiatCurrency({ amount: value, rate: currentRate.rate })?.toFixed(2, roundingMode)
            : undefined;

    // The product keeps the reserve out of what it freezes, so the vote that follows can pay its fee.
    const reserveMessage = translationString('TR_EARN_TRON_RESERVE_RECOMMENDED_FOR_VOTING', {
        amount: formatCryptoAmount(reserve),
        networkDisplaySymbol,
    });

    // A balance under the minimum stake and the reserve fits no amount, so no lower one helps.
    const hasRoomForMinimum =
        amountBounds === null || new BigNumber(amountBounds.max).gte(amountBounds.min);
    const balanceTooLowMessage = translationString('TR_EARN_TRON_STAKE_BALANCE_TOO_LOW', {
        minAmount: formatCryptoAmount(minStakingAmount ?? '0'),
        reserveAmount: formatCryptoAmount(reserve),
        networkDisplaySymbol,
    });
    const aboveMaximumMessage = hasRoomForMinimum ? reserveMessage : balanceTooLowMessage;

    const cryptoInputRules = {
        required: translationString('AMOUNT_IS_NOT_SET'),
        validate: {
            min: validateMin(translationString),
            minStakingAmount: (value: string) => {
                if (
                    value &&
                    minStakingAmount !== null &&
                    new BigNumber(minStakingAmount).gt(value)
                ) {
                    if (!hasRoomForMinimum) return balanceTooLowMessage;

                    return translationString('TR_EARN_STAKING_DASHBOARD_MINIMUM_STAKE', {
                        amount: formatCryptoAmount(minStakingAmount),
                        displaySymbol: networkDisplaySymbol,
                    });
                }
            },
            decimals: validateDecimals(translationString, {
                decimals: getNetwork(account.symbol).decimals,
            }),
            reserveOrBalance: (value: string) => {
                const reserveOrBalanceResult = validateReserveOrBalance(translationString, {
                    account,
                })(value);

                if (reserveOrBalanceResult) {
                    return reserveOrBalanceResult;
                }

                if (maxStakingAmount !== null && new BigNumber(value).gt(maxStakingAmount)) {
                    return aboveMaximumMessage;
                }
            },
        },
    };

    const fiatInputRules = {
        required: translationString('AMOUNT_IS_NOT_SET'),
        validate: {
            min: validateMin(translationString),
            minStakingAmount: (value: string) => {
                if (minStakingAmount === null) return true;

                // TRX entry and Max show a rounded-down fiat equivalent.
                if (
                    isCryptoAmountSource.current &&
                    new BigNumber(minStakingAmount).lte(getValues('amount'))
                ) {
                    return true;
                }

                const minStakingAmountFiat = toFiat(minStakingAmount, BigNumber.ROUND_CEIL);

                if (!minStakingAmountFiat) return true;

                if (value && new BigNumber(minStakingAmountFiat).isGreaterThan(value)) {
                    if (!hasRoomForMinimum) return balanceTooLowMessage;

                    return translationString('TR_EARN_STAKING_DASHBOARD_MINIMUM_STAKE', {
                        amount: minStakingAmountFiat,
                        displaySymbol: baseCurrencyCode.toUpperCase(),
                    });
                }
            },
            decimals: validateDecimals(translationString, { decimals: 2 }),
            balance: (value: string) => {
                const availableBalanceFiat = toFiat(availableBalance, BigNumber.ROUND_FLOOR);

                if (availableBalanceFiat && new BigNumber(value).gt(availableBalanceFiat)) {
                    return translationString('AMOUNT_IS_NOT_ENOUGH');
                }

                const maxStakingAmountFiat =
                    maxStakingAmount === null
                        ? undefined
                        : toFiat(maxStakingAmount, BigNumber.ROUND_FLOOR);

                if (maxStakingAmountFiat && new BigNumber(value).gt(maxStakingAmountFiat)) {
                    return aboveMaximumMessage;
                }
            },
        },
    };

    const handleCryptoAmountChange = (value: string) => {
        isCryptoAmountSource.current = true;
        setIsMaxActive(false);
        onCryptoAmountChange(value);
    };

    const handleFiatAmountChange = (value: string) => {
        isCryptoAmountSource.current = false;
        setIsMaxActive(false);
        onFiatAmountChange(value);
    };

    const fiatRate = currentRate?.rate;

    const handleSetMax = () => {
        clearErrors(['amount', 'fiatAmount']);
        setIsMaxActive(true);

        if (maxStakingAmount === null) return;

        isCryptoAmountSource.current = true;
        setValue('amount', maxStakingAmount, { shouldValidate: true });
        setValue('fiatAmount', toFiat(maxStakingAmount, BigNumber.ROUND_FLOOR) ?? '', {
            shouldDirty: true,
            shouldValidate: true,
        });
    };

    // On Max the amount follows what the fee leaves to freeze, once the fee is priced and not free.
    const maxAfterFee = isMaxActive && fees.maxAmount !== null ? toUnits(fees.maxAmount) : null;

    useEffect(() => {
        if (maxAfterFee === null || maxAfterFee === amount) return;

        isCryptoAmountSource.current = true;
        setValue('amount', maxAfterFee, { shouldValidate: true });
        setValue(
            'fiatAmount',
            toFiatCurrency({ amount: maxAfterFee, rate: fiatRate })?.toFixed(
                2,
                BigNumber.ROUND_FLOOR,
            ) ?? '',
            { shouldDirty: true, shouldValidate: true },
        );
    }, [maxAfterFee, amount, fiatRate, setValue]);

    const level = fees.composedLevels?.normal;
    const levelMessageId: string | undefined =
        level?.type === 'error' ? level.errorMessage?.id : undefined;

    const getLevelErrorMessage = () => {
        if (levelMessageId !== 'TR_EARN_TRON_RESERVE_RECOMMENDED_FOR_VOTING') return undefined;

        if (fees.maxAmount === null) {
            return balanceTooLowMessage;
        }

        if (isMaxActive) {
            return undefined;
        }

        return reserveMessage;
    };

    const errorMessage = amountErrorMessage ?? fiatAmountErrorMessage ?? getLevelErrorMessage();
    const hasError = errorMessage !== undefined;

    // The reserve is left once the freeze is priced at an amount the product accepts.
    const showLeftReserveBanner = isMaxActive && level?.type === 'final' && !hasError;

    return (
        <Column gap={8}>
            <EarnAmountInputHeading
                label={<Translation id="AMOUNT" />}
                gap={8}
                currencySwitch={
                    <TronCurrencySwitchButton
                        rate={currentRate}
                        currency={currency}
                        setCurrency={setCurrency}
                        fiatCurrencySymbol={baseCurrencyCode.toUpperCase()}
                        networkSymbol={account.symbol}
                    />
                }
            />
            <NumberInput
                name={currency === 'crypto' ? 'amount' : 'fiatAmount'}
                locale={locale}
                control={control}
                rules={currency === 'crypto' ? cryptoInputRules : fiatInputRules}
                maxLength={AMOUNT_MAX_LENGTH}
                isDisabled={isDisabled}
                hasError={hasError}
                onChange={currency === 'crypto' ? handleCryptoAmountChange : handleFiatAmountChange}
                rightContent={
                    <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                        {currency === 'crypto' ? (
                            <AssetSymbol networkSymbol={account.symbol} />
                        ) : (
                            baseCurrencyCode.toUpperCase()
                        )}
                    </Text>
                }
                data-testid="@staking/tron-freeze/amount-input"
            />

            <Row justifyContent="space-between" alignItems="center" gap={8}>
                <Row alignItems="center" gap={8}>
                    <Text
                        typographyStyle="body-md"
                        intent="neutral"
                        priority="secondary"
                        data-testid="@staking/tron-freeze/available-balance"
                    >
                        <Translation id="TR_STAKE_AVAILABLE" />
                        {': '}
                        <FormattedCryptoAmount
                            value={availableBalance}
                            networkSymbol={account.symbol}
                        />
                    </Text>
                    <Button
                        type="button"
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        onClick={handleSetMax}
                        isDisabled={isDisabled}
                        data-testid="@staking/tron-freeze/max-button"
                    >
                        <Translation id="TR_FRACTION_BUTTONS_MAX" />
                    </Button>
                </Row>
                <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                    <BaseCurrencyValue
                        amount={availableBalance}
                        symbol={account.symbol}
                        showApproximationIndicator
                    />
                </Text>
            </Row>

            {!!errorMessage && (
                <Banner
                    intent="warning"
                    description={<Text>{errorMessage}</Text>}
                    data-testid="@staking/tron-freeze/amount-error"
                />
            )}

            {showLeftReserveBanner && (
                <Banner
                    intent="info"
                    data-testid="@staking/tron-freeze/reserve-left-banner"
                    description={
                        <Translation
                            id="TR_EARN_TRON_RESERVE_LEFT_FOR_VOTING"
                            values={{
                                amount: formatCryptoAmount(reserve),
                                networkDisplaySymbol: (
                                    <AssetSymbol networkSymbol={account.symbol} />
                                ),
                            }}
                        />
                    }
                />
            )}
        </Column>
    );
};
