import { useSelector } from 'react-redux';

import {
    AssetItem,
    AssetItemBalanceLayout,
    AssetItemIdentity,
    AssetItemLayout,
    AssetValue,
} from '@suite/assets';
import { Translation } from '@suite/intl';
import { toTokenAddress } from '@suite-common/tokens';
import { asAmountUnit } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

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

    if (isDisabled && item.type === 'token' && balance?.fiatAmount === null) {
        return (
            <AssetItemLayout onClick={onClick} {...frame} data-testid={dataTestId} isDisabled>
                <AssetItemIdentity
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    isDisabled
                />
                <AssetItemBalanceLayout
                    isDisabled
                    maxWidth="50%"
                    primaryContent={<Translation id="TR_HIDDEN_TOKEN_WITHOUT_FIAT" />}
                    secondaryContent={
                        <AssetValue
                            amount={asAmountUnit(new BigNumber(balance.cryptoAmount))}
                            networkSymbol={networkSymbol}
                            contractAddress={contractAddress}
                            isCompact
                        />
                    }
                />
            </AssetItemLayout>
        );
    }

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
