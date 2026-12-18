import { useSelector } from 'react-redux';

import { AssetItem } from '@suite/assets';
import { toTokenAddress } from '@suite-common/tokens';

import { GROUPED_ASSET_ROW_FRAME } from '../../constants';
import {
    type AssetPickerBalanceState,
    getAssetPickerCryptoAmount,
    selectAssetPickerFiatAmount,
} from '../../selectAssetPickerFiatAmount';
import { type AssetRowOption } from '../../types';

type AssetPickerAssetRowProps = {
    item: AssetRowOption;
    onClick: () => void;
    isInsideGroup?: boolean;
    'data-testid'?: string;
};

export const AssetPickerAssetRow = ({
    item,
    onClick,
    isInsideGroup = false,
    'data-testid': dataTestId,
}: AssetPickerAssetRowProps) => {
    const cryptoAmount = getAssetPickerCryptoAmount(item);
    const fiatAmount = useSelector((state: AssetPickerBalanceState) =>
        selectAssetPickerFiatAmount(state, item, cryptoAmount),
    );
    const balance = cryptoAmount ? { cryptoAmount, fiatAmount } : undefined;
    const frame = isInsideGroup ? GROUPED_ASSET_ROW_FRAME : undefined;

    return (
        <AssetItem
            networkSymbol={item.account.symbol}
            contractAddress={
                item.type === 'token' ? toTokenAddress(item.token.contract) : undefined
            }
            balance={balance}
            {...frame}
            data-testid={dataTestId}
            onClick={onClick}
        />
    );
};
