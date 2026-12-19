import { useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import {
    Button,
    Checkbox,
    Column,
    Divider,
    Icon,
    IconButton,
    Menu,
    Popover,
    Radio,
    Row,
    StatusBadge,
    Text,
    TextButton,
} from '@trezor/components';
import { CaretUpIcon, EyeIcon, EyeSlashIcon, FunnelSimpleIcon, StackIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';

import { type AccountVisibility } from './AccountsMenu';
import { useAvailableNetworkSymbols } from './useAvailableNetworkSymbols';

const visibilityOptions = [
    { value: 'all', label: 'TR_ALL', icon: StackIcon },
    { value: 'visible', label: 'TR_VISIBLE', icon: EyeIcon },
    { value: 'hidden', label: 'TR_HIDDEN', icon: EyeSlashIcon },
] as const;

type AccountFilterProps = {
    visibility: AccountVisibility;
    setVisibility: (visibility: AccountVisibility) => void;
    onCollapse: () => void;
};

export const AccountFilter = ({ visibility, setVisibility, onCollapse }: AccountFilterProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const { translationString } = useTranslation();
    const { coinFilter, toggleCoinFilter, setCoinFilter } = useAccountSearch();
    const networks = useAvailableNetworkSymbols();
    const isFiltered = coinFilter.length > 0 || visibility !== 'all';
    const label = translationString(isOpen ? 'TR_HIDE_COINS_FILTER' : 'TR_SHOW_COINS_FILTER');

    return (
        <Popover
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            placement={{ position: 'right', alignment: 'start' }}
            popoverOffset={52}
            content={
                isOpen && (
                    <Menu
                        width={264}
                        maxHeight={480}
                        content={
                            <Column gap={12} padding={{ horizontal: 4, top: 4 }}>
                                <Row justifyContent="space-between">
                                    <Text
                                        typographyStyle="body-sm-strong"
                                        intent="neutral"
                                        priority="secondary"
                                    >
                                        <Translation id="TR_WALLET" />
                                    </Text>
                                    {isFiltered && (
                                        <TextButton
                                            size="small"
                                            onClick={() => {
                                                setVisibility('all');
                                                setCoinFilter([]);
                                            }}
                                            data-testid="@account-menu/clear-filters"
                                        >
                                            <Translation id="TR_CLEAR_ALL" />
                                        </TextButton>
                                    )}
                                </Row>
                                <Column gap={12} padding={{ horizontal: 2, vertical: 4 }}>
                                    {visibilityOptions.map(option => (
                                        <Radio
                                            key={option.value}
                                            verticalAlignment="center"
                                            labelAlignment="start"
                                            isChecked={visibility === option.value}
                                            onChange={() => setVisibility(option.value)}
                                            data-testid={`@account-menu/visibility/${option.value}`}
                                        >
                                            <Row gap={8}>
                                                <Icon
                                                    as={option.icon}
                                                    size={20}
                                                    intent="neutral"
                                                    priority="secondary"
                                                />
                                                <Text typographyStyle="body-sm">
                                                    <Translation id={option.label} />
                                                </Text>
                                            </Row>
                                        </Radio>
                                    ))}
                                </Column>
                                {networks.length > 1 && (
                                    <>
                                        <Divider margin={0} />
                                        <Text
                                            typographyStyle="body-sm-strong"
                                            intent="neutral"
                                            priority="secondary"
                                        >
                                            <Translation id="TR_COINS" />
                                        </Text>
                                        <Column
                                            gap={12}
                                            maxHeight={164}
                                            overflow="auto"
                                            padding={{ vertical: 4, horizontal: 2 }}
                                        >
                                            {networks.map(symbol => (
                                                <Checkbox
                                                    key={symbol}
                                                    labelAlignment="start"
                                                    verticalAlignment="center"
                                                    isChecked={coinFilter.includes(symbol)}
                                                    onChange={() => toggleCoinFilter(symbol)}
                                                    data-testid={`@account-menu/filter/${symbol}`}
                                                >
                                                    <Row gap={8}>
                                                        <TokenIcon
                                                            networkSymbol={symbol}
                                                            size={20}
                                                        />
                                                        <Text
                                                            typographyStyle="body-sm"
                                                            ellipsisLineCount={1}
                                                        >
                                                            {getNetwork(symbol).name}
                                                        </Text>
                                                    </Row>
                                                </Checkbox>
                                            ))}
                                        </Column>
                                    </>
                                )}
                                <Divider margin={0} />
                                <Button
                                    size="small"
                                    intent="neutral"
                                    priority="secondary"
                                    iconLeft={CaretUpIcon}
                                    onClick={onCollapse}
                                    data-testid="@account-menu/collapse-list"
                                >
                                    <Translation id="TR_COLLAPSE_ACCOUNT_LIST" />
                                </Button>
                            </Column>
                        }
                    />
                )
            }
        >
            <StatusBadge isShown={isFiltered} intent="brand" offset={{ x: -5, y: 5 }}>
                <IconButton
                    icon={FunnelSimpleIcon}
                    intent={isOpen || isFiltered ? 'brand' : 'neutral'}
                    priority="secondary"
                    aria-label={label}
                    tooltip={{ content: label, isActive: !isOpen }}
                    onClick={() => setIsOpen(!isOpen)}
                    data-testid="@account-menu/filter-accounts"
                />
            </StatusBadge>
        </Popover>
    );
};
