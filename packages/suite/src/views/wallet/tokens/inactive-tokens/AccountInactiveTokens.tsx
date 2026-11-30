import { useState } from 'react';

import { useTranslation } from '@suite/intl';
import { type SelectedAccountLoaded } from '@suite-common/wallet-types';
import { Column, Icon, Input, Row } from '@trezor/components';
import { MagnifyingGlassIcon } from '@trezor/icons';

import { InactiveTokensTable } from './InactiveTokensTable';
import { StellarManualTokenActivation } from './StellarManualTokenActivation';

type AccountInactiveTokensProps = {
    selectedAccount: SelectedAccountLoaded;
};

export const AccountInactiveTokens = ({ selectedAccount }: AccountInactiveTokensProps) => {
    const [searchQuery, setSearchQuery] = useState('');

    const { translationString } = useTranslation();

    const { account } = selectedAccount;

    return (
        <Column gap={20} alignItems="stretch" data-testid="@wallet/inactive-tokens">
            <Row alignItems="center" justifyContent="space-between" gap={12}>
                <Input
                    placeholder={translationString('TR_SEARCH_TOKENS')}
                    value={searchQuery}
                    onChange={event => setSearchQuery(event.target.value)}
                    onClear={() => setSearchQuery('')}
                    size="small"
                    leftContent={
                        <Icon
                            as={MagnifyingGlassIcon}
                            intent="neutral"
                            priority="secondary"
                            size={16}
                        />
                    }
                    data-testid="@wallet/inactive-tokens/search"
                />
                {account.networkType === 'stellar' && (
                    <StellarManualTokenActivation
                        accountKey={account.key}
                        networkSymbol={account.symbol}
                    />
                )}
            </Row>
            <InactiveTokensTable selectedAccount={selectedAccount} searchQuery={searchQuery} />
        </Column>
    );
};
