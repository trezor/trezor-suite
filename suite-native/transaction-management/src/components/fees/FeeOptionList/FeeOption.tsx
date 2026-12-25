import { useContext } from 'react';
import { Pressable } from 'react-native';
import {
    interpolateColor,
    useAnimatedStyle,
    useDerivedValue,
    withTiming,
} from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { type NetworkType, getNetworkType } from '@suite-common/wallet-config';
import {
    EVM_FEE_RATE_DECIMALS,
    type FeesRootState,
    selectConvertedNetworkFeeLevelTimeEstimate,
    selectNetworkFeeLevel,
} from '@suite-common/wallet-core';
import { getFeeUnits } from '@suite-common/wallet-utils';
import { AnimatedView, Box, HStack, Radio, Text, VStack } from '@suite-native/atoms';
import {
    CryptoToFiatAmountFormatter,
    EmptyAmountSkeleton,
    ExactCryptoAmountFormatter,
} from '@suite-native/formatters';
import { FormContext, useWatch } from '@suite-native/forms';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { isEip1559 } from '@trezor/network-ethereum-suite-common';
import { isFinalPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import type {
    GeneralPrecomposedTransaction,
    GeneralPrecomposedTransactionFinal,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type Color } from '@trezor/theme';
import { BigNumber } from '@trezor/utils';

import { FeeOptionErrorMessage } from './FeeOptionErrorMessage';
import { estimateFee } from '../../../hooks/fees/feeEstimate';
import {
    isPrecomposedTransactionError,
    usePrecomposedTransactionError,
} from '../../../hooks/usePrecomposedTransactionError';
import { type NativeSupportedPredefinedFeeLevel } from '../../../types';
import { feeAmountStyle, feeRowStyle } from '../FeeRow.styles';

export type FeeOptionProps = {
    feeKey: NativeSupportedPredefinedFeeLevel;
    feeLevel: GeneralPrecomposedTransaction;
    referenceFeeLevel?: GeneralPrecomposedTransactionFinal;
    estimatedFeeLimit?: string;
    symbol: NetworkSymbol;
    isInteractive?: boolean;
    isLoading?: boolean;
    onSelectedFeeLevel?: (feeKey: NativeSupportedPredefinedFeeLevel) => void;
};

const feeLabelsMap = {
    low: 'transactionManagement.fees.levels.low',
    economy: 'transactionManagement.fees.levels.low',
    normal: 'transactionManagement.fees.levels.normal',
    high: 'transactionManagement.fees.levels.high',
} as const satisfies Record<NativeSupportedPredefinedFeeLevel, TxKeyPath>;

const wrapperStyle = prepareNativeStyle(utils => ({
    overflow: 'hidden',
    borderRadius: utils.borders.radii.r16,
    borderWidth: utils.borders.widths.large,
    backgroundColor: utils.colors.surfaceFillRaised,
    borderColor: utils.colors.surfaceFillPage,
}));

const getFeePerUnit = ({
    networkType,
    feeLevel,
}: {
    networkType: NetworkType;
    feeLevel: GeneralPrecomposedTransactionFinal;
}): string => {
    if (networkType === 'ethereum') {
        const value = Number(isEip1559(feeLevel) ? feeLevel.maxFeePerGas : feeLevel.feePerByte);

        return value.toFixed(EVM_FEE_RATE_DECIMALS);
    }

    if (networkType === 'bitcoin' && 'bytes' in feeLevel && feeLevel.bytes) {
        const transactionBytes = feeLevel.bytes;
        const feePerVb = Number(feeLevel.fee) / transactionBytes;

        return Number.isInteger(feePerVb) ? String(feePerVb) : Number(feePerVb).toFixed(2);
    }

    return feeLevel.feePerByte;
};

export const FeeOption = ({
    feeKey,
    feeLevel,
    referenceFeeLevel,
    estimatedFeeLimit,
    symbol,
    isInteractive = true,
    isLoading = false,
    onSelectedFeeLevel,
}: FeeOptionProps) => {
    const { utils, applyStyle } = useNativeStyles();
    const { control, setValue } = useContext(FormContext);

    const feeTimeEstimate = useSelector((state: FeesRootState) =>
        selectConvertedNetworkFeeLevelTimeEstimate(state, symbol, feeKey),
    );

    const networkFeeLevel = useSelector((state: FeesRootState) =>
        selectNetworkFeeLevel(state, symbol, feeKey),
    );

    const areFeeValuesComplete = isFinalPrecomposedTransaction(feeLevel);
    const feeError = usePrecomposedTransactionError({
        error: feeLevel.type === 'error' ? feeLevel.error : undefined,
        networkSymbol: symbol,
    });

    const selectedLevel = useWatch({ control, name: 'feeLevel' });
    const isChecked = selectedLevel === feeKey;

    const highlightColor: Color = areFeeValuesComplete
        ? 'elementFillFieldSelected'
        : 'elementFillCriticalBold';

    const borderAnimationValue = useDerivedValue(() => (isChecked ? withTiming(1) : withTiming(0)));

    const animatedCardStyle = useAnimatedStyle(() => ({
        borderColor: interpolateColor(
            isInteractive ? borderAnimationValue.value : 0,
            [0, 1],
            [utils.colors.surfaceFillPage, utils.colors[highlightColor]],
        ),
    }));

    const label = feeLabelsMap[feeKey];
    const networkType = getNetworkType(symbol);
    const feeUnits = getFeeUnits(networkType);

    const networkFeePerUnit = networkFeeLevel?.maxFeePerGas ?? networkFeeLevel?.feePerUnit;
    const networkRate = new BigNumber(networkFeePerUnit ?? NaN);
    const estimatedFeePerUnit =
        networkRate.isFinite() && networkRate.gt(0) ? networkRate : undefined;
    const formattedEstimatedFeePerUnit =
        networkType === 'ethereum'
            ? estimatedFeePerUnit?.toFixed(EVM_FEE_RATE_DECIMALS)
            : estimatedFeePerUnit?.toString();
    const feePerUnit = areFeeValuesComplete
        ? getFeePerUnit({ networkType, feeLevel })
        : formattedEstimatedFeePerUnit;
    const estimatedFee =
        feeLevel.type === 'error' && isPrecomposedTransactionError(feeLevel.error)
            ? estimateFee({
                  networkType,
                  feePerUnit: networkFeePerUnit,
                  referenceFeeLevel,
                  feeLimit: referenceFeeLevel?.feeLimit ?? estimatedFeeLimit,
              })
            : null;
    const fee = areFeeValuesComplete ? feeLevel.fee : estimatedFee;
    const isRateVisible = feePerUnit !== undefined || isLoading;
    const isAmountVisible = fee !== null || isLoading;

    const handleSelectFeeLevel = () => {
        if (feeKey === selectedLevel) return;

        setValue('feeLevel', feeKey, { shouldValidate: true, shouldDirty: true });
        onSelectedFeeLevel?.(feeKey);

        if (!areFeeValuesComplete) return;

        // Update custom fee form so user sees current values when switching to Custom tab.
        setValue('customFeePerUnit', feePerUnit, { shouldValidate: true, shouldDirty: true });
        setValue('customMaxFeePerGas', isEip1559(feeLevel) ? feeLevel.maxFeePerGas : undefined, {
            shouldValidate: true,
            shouldDirty: true,
        });
        setValue('customMaxPriorityFeePerGas', feeLevel.maxPriorityFeePerGas, {
            shouldValidate: true,
            shouldDirty: true,
        });
        if (feeLevel.feeLimit !== undefined) {
            setValue('customFeeLimit', feeLevel.feeLimit, {
                shouldValidate: true,
                shouldDirty: true,
            });
        }
    };

    return (
        <Pressable
            onPress={handleSelectFeeLevel}
            disabled={!isInteractive}
            testID={`@transactionManagement/fees-level-container-${feeKey}`}
        >
            <AnimatedView style={[applyStyle(wrapperStyle), animatedCardStyle]}>
                <HStack padding="sp16" spacing="sp12" alignItems="center">
                    <VStack flex={1} spacing="sp4">
                        <Box style={applyStyle(feeRowStyle)}>
                            <Box alignItems="center" flexDirection="row" flexWrap="wrap">
                                <Text variant="body-md-strong">
                                    <Translation id={label} />
                                    {isRateVisible && ' • '}
                                </Text>
                                {isRateVisible && (
                                    <Text variant="body-sm" color="contentSecondary">
                                        {isLoading ? (
                                            <EmptyAmountSkeleton variant="body-sm" />
                                        ) : (
                                            `${feePerUnit} ${feeUnits}`
                                        )}
                                    </Text>
                                )}
                            </Box>
                            {isAmountVisible && (
                                <Box style={applyStyle(feeAmountStyle)}>
                                    <CryptoToFiatAmountFormatter
                                        variant="body-md"
                                        color="contentPrimary"
                                        textAlign="right"
                                        value={fee}
                                        symbol={symbol}
                                        isLoading={isLoading}
                                        discreetMode="disabled"
                                    />
                                </Box>
                            )}
                        </Box>
                        <Box style={applyStyle(feeRowStyle)}>
                            {isLoading && <EmptyAmountSkeleton variant="body-sm" />}
                            {!isLoading && fee === null && (
                                <Text variant="body-sm" color="contentSecondary">
                                    <Translation id="transactionManagement.fees.levelUnavailable" />
                                </Text>
                            )}
                            {!isLoading && fee !== null && feeTimeEstimate !== null && (
                                <Text variant="body-sm" color="contentSecondary">
                                    {`~ ${feeTimeEstimate}`}
                                </Text>
                            )}
                            {isAmountVisible && (
                                <Box style={applyStyle(feeAmountStyle)}>
                                    <ExactCryptoAmountFormatter
                                        variant="body-sm"
                                        color="contentSecondary"
                                        value={fee}
                                        symbol={symbol}
                                        isBalance={false}
                                        textAlign="right"
                                        isLoading={isLoading}
                                        discreetMode="disabled"
                                    />
                                </Box>
                            )}
                        </Box>
                    </VStack>
                    {isInteractive && (
                        <Radio
                            isChecked={isChecked}
                            value={feeKey}
                            onPress={handleSelectFeeLevel}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: isChecked }}
                            testID={`@transactionManagement/fees-level-radio-${feeKey}`}
                        />
                    )}
                </HStack>

                {!areFeeValuesComplete && (
                    <FeeOptionErrorMessage
                        isVisible={isChecked}
                        message={feeError ?? <Translation id="moduleSend.fees.unavailable" />}
                    />
                )}
            </AnimatedView>
        </Pressable>
    );
};
