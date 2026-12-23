import { useSelector } from 'react-redux';

import { getNetworkType } from '@suite-common/wallet-config';
import {
    type FeesRootState,
    selectConvertedNetworkFeeInfo,
    selectIsEip1559Fee,
} from '@suite-common/wallet-core';
import { getFeeUnits } from '@suite-common/wallet-utils';
import { Box, HStack, Hint, Text, VStack } from '@suite-native/atoms';
import { useFormContext } from '@suite-native/forms';
import { Icon } from '@suite-native/icons';
import { Translation, useTranslate } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isNotNullOrUndefined } from '@trezor/utils';

import { type FeesFormValues } from '../../../feesFormSchema';
import {
    FEE_LIMIT_FIELD_NAME,
    FEE_PER_UNIT_FIELD_NAME,
    MAX_FEE_PER_GAS_FIELD_NAME,
    MAX_PRIORITY_FEE_PER_GAS_FIELD_NAME,
} from '../../../presets';
import { CustomFeeInput } from '../CustomFeeInput';

export type CustomFeeInputsProps = {
    symbol: NetworkSymbol;
};

export const CustomFeeInputs = ({ symbol }: CustomFeeInputsProps) => {
    const { translate } = useTranslate();
    const feeInfo = useSelector((state: FeesRootState) =>
        selectConvertedNetworkFeeInfo(state, symbol),
    );

    const isEip1559Fee = useSelector((state: FeesRootState) => selectIsEip1559Fee(state, symbol));
    const {
        formState: { errors },
    } = useFormContext<FeesFormValues>();
    const feeLevel = feeInfo?.levels?.[0];
    const baseFee = feeLevel?.baseFeePerGas;
    const hasFeePerByteError = isNotNullOrUndefined(errors[FEE_PER_UNIT_FIELD_NAME]);

    const networkType = getNetworkType(symbol);
    const feeUnits = getFeeUnits(networkType);
    const formattedFeePerUnit = `${feeInfo?.minFee} ${feeUnits}`;

    return (
        <VStack spacing="sp8">
            {networkType === 'ethereum' && (
                <CustomFeeInput
                    label={translate(
                        'transactionManagement.fees.custom.bottomSheet.label.gasLimit',
                    )}
                    name={FEE_LIMIT_FIELD_NAME}
                />
            )}
            {isEip1559Fee && feeLevel ? (
                <>
                    <CustomFeeInput
                        label={translate(
                            'transactionManagement.fees.custom.bottomSheet.label.maxFeePerGas',
                        )}
                        name={MAX_FEE_PER_GAS_FIELD_NAME}
                        unit={feeUnits}
                    />
                    {baseFee && (
                        <HStack
                            paddingLeft="sp12"
                            alignItems="center"
                            spacing="sp4"
                            paddingBottom="sp8"
                        >
                            <Icon name="gasPump" size="medium" color="contentSecondary" />
                            <Box flex={1}>
                                <Text variant="body-xs" color="contentSecondary">
                                    <Translation
                                        id="transactionManagement.fees.custom.bottomSheet.currentBaseFeeEthereum"
                                        values={{
                                            baseFee: `${Number(baseFee).toFixed(4)} ${feeUnits}`,
                                        }}
                                    />
                                </Text>
                            </Box>
                        </HStack>
                    )}
                    <CustomFeeInput
                        label={translate(
                            'transactionManagement.fees.custom.bottomSheet.label.maxPriorityFeePerGas',
                        )}
                        name={MAX_PRIORITY_FEE_PER_GAS_FIELD_NAME}
                        unit={feeUnits}
                    />
                </>
            ) : (
                <CustomFeeInput
                    label={translate(
                        networkType === 'ethereum'
                            ? 'transactionManagement.fees.custom.bottomSheet.label.gasPrice'
                            : 'transactionManagement.fees.custom.bottomSheet.label.feeRate',
                    )}
                    name={FEE_PER_UNIT_FIELD_NAME}
                    unit={feeUnits}
                    keyboardType={networkType === 'bitcoin' ? 'decimal-pad' : 'number-pad'}
                />
            )}
            {networkType !== 'ethereum' && !hasFeePerByteError && (
                <Hint variant="info">
                    <Translation
                        id="transactionManagement.fees.custom.bottomSheet.minimumLabel"
                        values={{ feePerUnit: formattedFeePerUnit }}
                    />
                </Hint>
            )}
        </VStack>
    );
};
