import { useRef } from 'react';

import { useTranslation } from '@suite/intl';
import { Button, IconButton, Menu, Popover, type PopoverRef } from '@trezor/components';
import { CaretDownIcon, CheckIcon, SortAscendingIcon } from '@trezor/icons';

import { useIsContentBelowBreakpoint } from '#src/support/suite/ContentFlex';
import { type AccountSort } from '#src/types/wallet/accountFolders';

type AccountSortMenuProps = {
    sort: AccountSort;
    onChange: (sort: AccountSort) => void;
};

export const AccountSortMenu = ({ sort, onChange }: AccountSortMenuProps) => {
    const popover = useRef<PopoverRef>(null);
    const isCompact = useIsContentBelowBreakpoint();
    const { translationString } = useTranslation();
    const byNetwork = translationString('TR_SORT_BY_NETWORK');
    const custom = translationString('TR_CUSTOM');
    const label = sort === 'network' ? byNetwork : custom;

    return (
        <Popover
            ref={popover}
            placement={{ position: 'bottom', alignment: 'end' }}
            content={
                <Menu
                    onClose={() => popover.current?.close()}
                    items={[
                        {
                            label: byNetwork,
                            iconRight: sort === 'network' ? CheckIcon : undefined,
                            onClick: () => onChange('network'),
                            'data-testid': '@manage-accounts/sort/network',
                        },
                        {
                            label: custom,
                            iconRight: sort === 'custom' ? CheckIcon : undefined,
                            onClick: () => onChange('custom'),
                            'data-testid': '@manage-accounts/sort/custom',
                        },
                    ]}
                />
            }
        >
            {isCompact ? (
                <IconButton
                    size="small"
                    intent="neutral"
                    priority="secondary"
                    icon={SortAscendingIcon}
                    aria-label={label}
                    tooltip={{ content: label }}
                    data-testid="@manage-accounts/sort"
                />
            ) : (
                <Button
                    size="small"
                    intent="neutral"
                    priority="secondary"
                    iconLeft={SortAscendingIcon}
                    iconRight={CaretDownIcon}
                    data-testid="@manage-accounts/sort"
                >
                    <span data-sort-label="network" hidden={sort !== 'network'}>
                        {byNetwork}
                    </span>
                    <span data-sort-label="custom" hidden={sort !== 'custom'}>
                        {custom}
                    </span>
                </Button>
            )}
        </Popover>
    );
};
