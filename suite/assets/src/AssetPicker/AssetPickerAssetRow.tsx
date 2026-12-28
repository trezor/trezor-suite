import { TOOLTIP_DELAY_NORMAL, Tooltip } from '@trezor/components';

import { type AssetPickerRow } from './assetPickerTypes';
import { AssetItem } from '../AssetItem/AssetItem';

type AssetPickerAssetRowProps<TValue> = {
    row: AssetPickerRow<TValue>;
    onSelect: (value: TValue) => void;
    isInsideGroup?: boolean;
};

export function AssetPickerAssetRow<TValue>({
    row,
    onSelect,
    isInsideGroup,
}: AssetPickerAssetRowProps<TValue>) {
    const asset = (
        <AssetItem
            networkSymbol={row.networkSymbol}
            contractAddress={row.contractAddress}
            balance={row.balance}
            badge={row.badge}
            isDisabled={row.isDisabled}
            data-testid={row['data-testid']}
            borderRadius={isInsideGroup ? 0 : undefined}
            padding={isInsideGroup ? { vertical: 12, horizontal: 16 } : undefined}
            onClick={() => {
                if (!row.isDisabled) onSelect(row.value);
            }}
        />
    );

    if (!row.isDisabled || !row.disabledTooltip) return asset;

    return (
        <Tooltip
            content={row.disabledTooltip}
            placement="right"
            cursor="not-allowed"
            delayShow={TOOLTIP_DELAY_NORMAL}
            width="100%"
            offset={-200}
        >
            {asset}
        </Tooltip>
    );
}
