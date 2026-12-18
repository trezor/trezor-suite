import { Translation } from '@suite/intl';
import { type FeeInfo } from '@suite-common/wallet-types';
import { getBaseFeePerGasFromLevels } from '@suite-common/wallet-utils';
import { Icon, Row, Text } from '@trezor/components';
import { GasPumpIcon, ReceiptIcon } from '@trezor/icons';
import { isEip1559 } from '@trezor/network-ethereum-suite-common';

import { FeeRate } from '../../FeeRate';
import { useFeesContext } from '../../context/FeesContext';

const getCurrentFeeRate = (feeInfo: FeeInfo) => {
    const { levels } = feeInfo;

    if (isEip1559(levels.at(0))) {
        return getBaseFeePerGasFromLevels(levels);
    }

    const middleIndex = Math.floor((levels.length - 1) / 2);

    return levels.at(middleIndex)?.feePerUnit;
};

const getCurrentFeeRateLabel = (feeInfo: FeeInfo) => {
    if (getBaseFeePerGasFromLevels(feeInfo.levels)) {
        return 'TR_CURRENT_BASE_FEE';
    }

    return 'TR_CURRENT_FEE_CUSTOM_FEES';
};

export const CurrentFee = () => {
    const { feeInfo, networkType } = useFeesContext();
    const currentFeeRate = getCurrentFeeRate(feeInfo);
    const currentFeeRateLabel = getCurrentFeeRateLabel(feeInfo);

    return (
        <Row justifyContent="space-between">
            <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                <Translation id={currentFeeRateLabel} />
            </Text>
            <Text intent="neutral" typographyStyle="body-sm">
                <Row alignItems="center" gap={4}>
                    <Text data-testid="@fee-card/current-rate">
                        <FeeRate feeRate={currentFeeRate} networkType={networkType} />
                    </Text>
                    <Icon as={networkType === 'ethereum' ? GasPumpIcon : ReceiptIcon} size={20} />
                </Row>
            </Text>
        </Row>
    );
};
