import { useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import {
    Button,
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

import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';

import { AccountNetworkFilter } from './AccountNetworkFilter';

const visibilityOptions = [
    { value: 'all', label: 'TR_ALL', icon: StackIcon },
    { value: 'visible', label: 'TR_VISIBLE', icon: EyeIcon },
    { value: 'hidden', label: 'TR_HIDDEN', icon: EyeSlashIcon },
] as const;

export type AccountVisibility = (typeof visibilityOptions)[number]['value'];

type AccountFilterProps = {
    visibility: AccountVisibility;
    setVisibility: (visibility: AccountVisibility) => void;
    onCollapse: () => void;
};

export const AccountFilter = ({ visibility, setVisibility, onCollapse }: AccountFilterProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const { translationString } = useTranslation();
    const { coinFilter, setCoinFilter } = useAccountSearch();
    const [networkQuery, setNetworkQuery] = useState('');
    const isFiltered = coinFilter.length > 0 || visibility !== 'all';
    const label = translationString(isOpen ? 'TR_HIDE_COINS_FILTER' : 'TR_SHOW_COINS_FILTER');

    const toggleMenu = (open: boolean) => {
        setIsOpen(open);
        if (!open) setNetworkQuery('');
    };

    return (
        <Popover
            isOpen={isOpen}
            onOpenChange={toggleMenu}
            placement={{ position: 'right', alignment: 'start' }}
            popoverOffset={52}
            content={
                isOpen && (
                    <Menu
                        width={264}
                        maxHeight="calc(100vh - 16px)"
                        content={
                            <Column
                                gap={10}
                                padding={{ horizontal: 4, top: 4 }}
                                maxHeight="calc(100vh - 40px)"
                            >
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
                                                setNetworkQuery('');
                                            }}
                                            data-testid="@account-menu/clear-filters"
                                        >
                                            <Translation id="TR_CLEAR_ALL" />
                                        </TextButton>
                                    )}
                                </Row>
                                <div role="radiogroup" aria-label={translationString('TR_WALLET')}>
                                    <Column gap={8} padding={2}>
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
                                </div>
                                <AccountNetworkFilter
                                    query={networkQuery}
                                    onQueryChange={setNetworkQuery}
                                />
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
                    onClick={() => toggleMenu(!isOpen)}
                    data-testid="@account-menu/filter-accounts"
                />
            </StatusBadge>
        </Popover>
    );
};
