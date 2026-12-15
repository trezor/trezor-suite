import { useSelector } from 'react-redux';

import { AssetItem } from '@suite/assets';
import { toTokenAddress } from '@suite-common/tokens';

import { GROUPED_ASSET_ROW_FRAME } from '#src/components/suite/asset-picker/constants';
import {
    type AssetPickerBalanceState,
    getAssetPickerCryptoAmount,
    selectAssetPickerFiatAmount,
} from '#src/components/suite/asset-picker/selectAssetPickerFiatAmount';
import { type AssetRowOption } from '#src/components/suite/asset-picker/types';

type SellAssetRowProps = {
    item: AssetRowOption;
    isDisabled: boolean;
    isInsideGroup: boolean;
    onClick: () => void;
    'data-testid': string;
};

export const SellAssetRow = ({
    item,
    isDisabled,
    isInsideGroup,
    onClick,
    'data-testid': dataTestId,
}: SellAssetRowProps) => {
    const cryptoAmount = getAssetPickerCryptoAmount(item);
    const fiatAmount = useSelector((state: AssetPickerBalanceState) =>
        selectAssetPickerFiatAmount(state, item, cryptoAmount),
    );
    const balance = cryptoAmount ? { cryptoAmount, fiatAmount } : undefined;
    const { symbol: networkSymbol } = item.account;
    const contractAddress = item.type === 'token' ? toTokenAddress(item.token.contract) : undefined;
    const frame = isInsideGroup ? GROUPED_ASSET_ROW_FRAME : undefined;

    return (
        <AssetItem
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            balance={balance}
            {...frame}
            data-testid={dataTestId}
            isDisabled={isDisabled}
            onClick={onClick}
        />
    );
};
