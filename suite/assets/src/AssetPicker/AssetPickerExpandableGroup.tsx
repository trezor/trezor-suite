import { useId } from 'react';

import { Box, Collapsible, Row, Text } from '@trezor/components';
import { CaretUpDownIcon, CaretUpDownReverseIcon } from '@trezor/icons';
import { TokenIconSet } from '@trezor/product-components';

import { AssetPickerAssetRow } from './AssetPickerAssetRow';
import {
    GROUP_HEADER_HEIGHT,
    getExpandableGroupContentHeight,
    getExpandableGroupHeight,
} from './assetPickerItemHeights';
import { type AssetPickerGroup } from './assetPickerTypes';

type AssetPickerExpandableGroupProps<TValue> = {
    group: AssetPickerGroup<TValue>;
    isExpanded: boolean;
    onToggle: (key: string) => void;
    onSelect: (value: TValue) => void;
};

export function AssetPickerExpandableGroup<TValue>({
    group,
    isExpanded,
    onToggle,
    onSelect,
}: AssetPickerExpandableGroupProps<TValue>) {
    const { rows, label, 'data-testid': dataTestId } = group;
    const contentId = useId();
    const firstRow = rows[0];
    const contentHeight = isExpanded ? getExpandableGroupContentHeight(rows.length) : 0;

    return (
        <Collapsible isOpen={isExpanded} contentId={contentId} data-testid={dataTestId}>
            <Box
                height={getExpandableGroupHeight(isExpanded, rows.length)}
                transition="height 0.2s ease-in-out"
            >
                <Collapsible.Toggle
                    as="button"
                    onClick={() => onToggle(group.key)}
                    data-testid={dataTestId ? `${dataTestId}/toggle` : undefined}
                >
                    <Row
                        alignItems="center"
                        justifyContent="space-between"
                        gap={12}
                        height={GROUP_HEADER_HEIGHT}
                        padding={{ horizontal: 16 }}
                    >
                        <Text typographyStyle="body-sm">{label}</Text>
                        <Row alignItems="center" gap={12}>
                            {!isExpanded && !!firstRow && (
                                <TokenIconSet
                                    symbol={firstRow.networkSymbol}
                                    tokens={rows.map(row => ({
                                        networkSymbol: row.networkSymbol,
                                        contract: row.contractAddress,
                                        symbol: row.tokenSymbol,
                                    }))}
                                    size={24}
                                    gap={20}
                                    maxVisibleIcons={2}
                                    isCountVisible
                                />
                            )}
                            <Collapsible.ToggleIcon
                                icon={isExpanded ? CaretUpDownReverseIcon : CaretUpDownIcon}
                            />
                        </Row>
                    </Row>
                </Collapsible.Toggle>
                <Box
                    id={contentId}
                    height={contentHeight}
                    overflow="hidden"
                    position={{ type: 'relative' }}
                    transition="opacity 350ms ease-out"
                    opacity={isExpanded ? 1 : 0}
                >
                    {isExpanded &&
                        rows.map(row => (
                            <AssetPickerAssetRow
                                key={`${row.networkSymbol}:${row.contractAddress ?? ''}`}
                                row={row}
                                onSelect={onSelect}
                                isInsideGroup
                            />
                        ))}
                </Box>
            </Box>
        </Collapsible>
    );
}
