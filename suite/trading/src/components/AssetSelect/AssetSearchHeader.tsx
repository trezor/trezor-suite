import { useRef } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import {
    Button,
    type DropdownMenuItemProps,
    Icon,
    Input,
    Menu,
    Popover,
    type PopoverRef,
    Row,
    Text,
} from '@trezor/components';
import { CaretDownIcon, MagnifyingGlassIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { NetworkIcon } from '@trezor/product-components';
import { zIndices } from '@trezor/theme';

const DATA_TESTID_BASE = '@asset-picker/search';

type NetworkLabelProps = { symbol: NetworkSymbol };

const NetworkLabel = ({ symbol }: NetworkLabelProps) => (
    <Row gap={8}>
        <NetworkIcon size={20} networkSymbol={symbol} />
        <Text typographyStyle="body-sm" textWrap="nowrap">
            {getNetwork(symbol).name}
        </Text>
    </Row>
);

type AssetSearchHeaderProps = {
    search: string;
    onSearchChange: (search: string) => void;
    networkFilter: NetworkSymbol | undefined;
    onNetworkFilterChange: (networkFilter: NetworkSymbol | undefined) => void;
    networks: NetworkSymbol[];
};

export const AssetSearchHeader = ({
    search,
    onSearchChange,
    networkFilter,
    onNetworkFilterChange,
    networks,
}: AssetSearchHeaderProps) => {
    const { translationString } = useTranslation();
    const popoverRef = useRef<PopoverRef>(null);

    const items: DropdownMenuItemProps[] = [
        {
            label: (
                <Text typographyStyle="body-sm" textWrap="nowrap">
                    <Translation id="TR_ALL_NETWORKS" />
                </Text>
            ),
            onClick: () => onNetworkFilterChange(undefined),
            'data-testid': `${DATA_TESTID_BASE}/filter/select-option/all-networks`,
        },
        ...networks.map(symbol => ({
            label: <NetworkLabel symbol={symbol} />,
            onClick: () => onNetworkFilterChange(symbol),
            'data-testid': `${DATA_TESTID_BASE}/filter/select-option/${symbol}`,
        })),
    ];

    const handleBlur = () => {
        const trimmedSearch = search.trim();

        if (trimmedSearch !== search) {
            onSearchChange(trimmedSearch);
        }
    };

    return (
        <Row gap={12} padding={{ horizontal: 16 }}>
            <Input
                leftContent={
                    <Icon
                        as={MagnifyingGlassIcon}
                        intent="neutral"
                        priority="secondary"
                        size={16}
                    />
                }
                size="medium"
                data-testid={`${DATA_TESTID_BASE}/input`}
                placeholder={translationString('TR_ASSET_PICKER_SEARCH_PLACEHOLDER')}
                value={search}
                onChange={event => onSearchChange(event.target.value)}
                onClear={() => onSearchChange('')}
                width="100%"
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
                onBlur={handleBlur}
            />

            <Popover
                ref={popoverRef}
                placement={{ position: 'bottom', alignment: 'end' }}
                zIndex={zIndices.modal + 1}
                content={
                    <Menu
                        items={items}
                        onClose={() => popoverRef.current?.close()}
                        maxHeight={300}
                    />
                }
            >
                <Button
                    size="large"
                    intent="neutral"
                    priority="secondary"
                    iconRight={CaretDownIcon}
                    data-testid={`${DATA_TESTID_BASE}/filter`}
                >
                    {networkFilter ? (
                        <Row
                            height={24}
                            data-testid={`${DATA_TESTID_BASE}/filter/select-option-value/${networkFilter}`}
                        >
                            <NetworkIcon size={20} networkSymbol={networkFilter} />
                        </Row>
                    ) : (
                        <Translation id="TR_ASSET_PICKER_NETWORK_FILTER" />
                    )}
                </Button>
            </Popover>
        </Row>
    );
};
