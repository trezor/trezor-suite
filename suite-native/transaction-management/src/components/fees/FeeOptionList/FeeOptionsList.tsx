import { D, pipe } from '@mobily/ts-belt';

import { getNetworkType } from '@suite-common/wallet-config';
import { VStack } from '@suite-native/atoms';
import { type GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { FeeOption } from './FeeOption';
import { getReferenceFeeLevel } from '../../../hooks/fees/referenceFeeLevel';
import { type NativeSupportedPredefinedFeeLevel } from '../../../types';

export type FeeOptionsListProps = {
    feeLevels: GeneralPrecomposedLevels;
    symbol: NetworkSymbol;
    estimatedFeeLimit?: string;
    isLoading?: boolean;
    onSelectedFeeLevel?: (feeKey: NativeSupportedPredefinedFeeLevel) => void;
};

export const FeeOptionsList = ({
    feeLevels,
    symbol,
    estimatedFeeLimit,
    isLoading,
    onSelectedFeeLevel,
}: FeeOptionsListProps) => {
    const isBtcNetworkType = getNetworkType(symbol) === 'bitcoin';

    const predefinedFeeLevels = pipe(
        feeLevels,
        D.filterWithKey(key => key !== 'custom' && (isBtcNetworkType ? key !== 'low' : true)),
    );
    const referenceFeeLevel = getReferenceFeeLevel(feeLevels);
    const isMultipleOptionsDisplayed = Object.keys(predefinedFeeLevels).length > 1;

    return (
        <VStack spacing="sp12">
            {Object.entries(predefinedFeeLevels).map(([feeKey, feeLevel]) => (
                <FeeOption
                    key={feeKey}
                    feeKey={feeKey as NativeSupportedPredefinedFeeLevel}
                    feeLevel={feeLevel}
                    referenceFeeLevel={referenceFeeLevel}
                    estimatedFeeLimit={estimatedFeeLimit}
                    symbol={symbol}
                    isInteractive={isMultipleOptionsDisplayed}
                    isLoading={isLoading}
                    onSelectedFeeLevel={onSelectedFeeLevel}
                />
            ))}
        </VStack>
    );
};
