import { useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { type SelectedAccountLoaded } from '@suite-common/wallet-types';
import { Button, Column, Icon, Input, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { MagnifyingGlassIcon } from '@trezor/icons';
import { injectGetAssetActivation } from '@trezor/network-module-suite-types';

import { InactiveTokensTable } from './InactiveTokensTable';

type AccountInactiveTokensProps = {
    selectedAccount: SelectedAccountLoaded;
};

export const AccountInactiveTokens = ({ selectedAccount }: AccountInactiveTokensProps) => {
    const [searchQuery, setSearchQuery] = useState('');

    const { translationString } = useTranslation();
    const { getAssetActivation } = useServices(injectGetAssetActivation);

    const { account } = selectedAccount;
    const assetActivation = getAssetActivation(account.symbol);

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
                {assetActivation && (
                    <Button
                        intent="neutral"
                        priority="secondary"
                        size="medium"
                        onClick={() => assetActivation.activateManually({ account })}
                        data-testid="@wallet/inactive-tokens/activate-manually"
                    >
                        <Translation id="TR_ACTIVATE_MANUALLY" />
                    </Button>
                )}
            </Row>
            <InactiveTokensTable selectedAccount={selectedAccount} searchQuery={searchQuery} />
        </Column>
    );
};
