import { useEffect, useState } from 'react';
import { useFormState } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { BaseCurrencyValue } from '@suite/amount';
import { DebugOnlyBadge, selectIsDebugModeActive } from '@suite/debug';
import { Translation, useDateFnsLocale } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { formatDurationStrict } from '@suite-common/suite-utils';
import { type FeesRootState, selectAreFeesLoading } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { getFeeUnits } from '@suite-common/wallet-utils';
import { Grid, Row, Text } from '@trezor/components';
import { isEip1559 } from '@trezor/network-ethereum-suite-common';

import { FeeCard, type FeeCardAppearance } from './FeeCard';
import { FeeCardsWrapper } from './StandardFee.styles';
import { feeLevelTranslationMap } from './constants';
import { FeeRate } from '../../FeeRate';
import { type FeeOptionType } from './hooks/useNetworkFeeOptions';
import { useFeesContext } from '../../context/FeesContext';

type EthereumFeeCardsProps = {
    feeOptions: FeeOptionType[];
    feeCardAppearance?: FeeCardAppearance;
};

export const EthereumFeeCards = ({ feeOptions, feeCardAppearance }: EthereumFeeCardsProps) => {
    const { isDirty } = useFormState<FormState>();
    const {
        feeInfo,
        networkType,
        networkSymbol: symbol,
        changeFeeLevel,
        selectedFeeLevel,
        composedLevels,
        isComposing,
    } = useFeesContext();
    const locale = useDateFnsLocale(useSelector(selectLanguage));
    const isDebug = useSelector(selectIsDebugModeActive);
    const areFeesLoading = useSelector((state: FeesRootState) =>
        selectAreFeesLoading(state, symbol),
    );

    const [cachedGasLimit, setCachedGasLimit] = useState<string | undefined>(undefined);
    const transactionInfo = selectedFeeLevel ? composedLevels?.[selectedFeeLevel.label] : null;

    useEffect(() => {
        if (transactionInfo && transactionInfo.type !== 'error' && transactionInfo.feeLimit) {
            setCachedGasLimit(transactionInfo.feeLimit);
        } else if (!isDirty) {
            setCachedGasLimit(undefined);
        }
    }, [transactionInfo, isDirty]);

    const getTimeEstimate = (fee: FeeOptionType) => {
        if (fee.blocks && fee.blocks > 0 && feeInfo.blockTime) {
            return `~${formatDurationStrict(fee.blocks * feeInfo.blockTime, locale)}`;
        }

        return undefined;
    };

    if (!selectedFeeLevel) {
        return null;
    }

    const units = getFeeUnits(networkType);

    return (
        <>
            <FeeCardsWrapper data-testid="@wallet/fee-details">
                {feeOptions.map(fee => (
                    <FeeCard
                        {...feeCardAppearance}
                        data-testid={`@fee-card/${fee.value}-card`}
                        value={fee.value}
                        key={fee.value}
                        isSelected={selectedFeeLevel.label === fee.value}
                        changeFeeLevel={changeFeeLevel}
                        isLoading={areFeesLoading || isComposing}
                        topLeftChild={
                            <span data-testid={`@fee-card/${fee.value}`}>
                                <Translation id={feeLevelTranslationMap[fee.value]} />
                            </span>
                        }
                        topRightChild={getTimeEstimate(fee)}
                        bottomLeftChild={
                            <span data-testid={`@fee-card/${fee.value}-fiat-amount`}>
                                <BaseCurrencyValue
                                    disableHiddenPlaceholder
                                    amount={fee.networkAmount || ''}
                                    symbol={symbol}
                                    showApproximationIndicator
                                />
                            </span>
                        }
                        bottomRightChild={
                            <span data-testid={`@fee-card/${fee.value}-rate`}>
                                <FeeRate
                                    feeRate={isEip1559(fee) ? fee.maxFeePerGas : fee.feePerUnit}
                                    networkType={networkType}
                                />
                            </span>
                        }
                        tooltipContent={
                            isDebug && isEip1559(fee) ? (
                                <>
                                    <DebugOnlyBadge />
                                    <Grid columns={2} gap={8} margin={{ top: 8 }}>
                                        <Translation id="TR_MAX_FEE_PER_GAS" />
                                        <Text isMonospaced>
                                            {fee.maxFeePerGas} {units}
                                        </Text>
                                        <Translation id="TR_MAX_PRIORITY_FEE_PER_GAS" />
                                        <Text isMonospaced>
                                            {fee.maxPriorityFeePerGas} {units}
                                        </Text>
                                        <Translation id="TR_BASE_FEE" />
                                        <Text isMonospaced>
                                            {fee.baseFeePerGas} {units}
                                        </Text>
                                    </Grid>
                                </>
                            ) : undefined
                        }
                    />
                ))}
            </FeeCardsWrapper>

            {isDebug && cachedGasLimit && (
                <Row alignItems="baseline" justifyContent="space-between">
                    <Row gap={4}>
                        <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                            <Translation id="TR_GAS_LIMIT" />:
                        </Text>
                        <DebugOnlyBadge />
                    </Row>
                    <Text intent="neutral" typographyStyle="body-sm">
                        {cachedGasLimit}
                    </Text>
                </Row>
            )}
        </>
    );
};
