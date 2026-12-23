import { useState } from 'react';

import { AccountLabel } from '@suite/account';
import { Translation } from '@suite/intl';
import { type AccountKey } from '@suite-common/wallet-types';
import { Checkbox, Column, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { AccountSearchBox } from '#src/components/wallet/WalletLayout/AccountsMenu/AccountSearchBox';
import { useAccountSearchResults } from '#src/components/wallet/WalletLayout/AccountsMenu/useAccountSearchResults';

const VISIBLE_ROWS = 6;

type FolderAccountPickerProps = {
    folderId?: string;
    selected: ReadonlySet<AccountKey>;
    onChange: (selection: Set<AccountKey>) => void;
};

export const FolderAccountPicker = ({ folderId, selected, onChange }: FolderAccountPickerProps) => {
    const [query, setQuery] = useState('');
    const { entries, results } = useAccountSearchResults(query);
    const candidates = entries.filter(entry => !entry.isHidden);
    if (!candidates.length) return null;

    const showSearch = candidates.length > VISIBLE_ROWS;
    const matches = showSearch ? results.filter(entry => !entry.isHidden) : candidates;
    const movingCount = candidates.filter(
        ({ account, folder }) => folder && folder.id !== folderId && selected.has(account.key),
    ).length;

    const toggle = (key: AccountKey) => {
        const next = new Set(selected);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        onChange(next);
    };

    return (
        <Column gap={12}>
            <Row justifyContent="space-between">
                <Text typographyStyle="body-sm-strong">
                    <Translation id="TR_WALLET" />
                </Text>
                <Text typographyStyle="body-sm" priority="secondary">
                    <Translation id="TR_SELECTED" values={{ amount: selected.size }} />
                </Text>
            </Row>
            {showSearch && (
                <AccountSearchBox
                    value={query}
                    onChange={setQuery}
                    data-testid="@manage-accounts/search"
                />
            )}
            <Column height={showSearch ? 208 : undefined} overflow="auto">
                <Column gap={12} flex="none" padding={2}>
                    {!matches.length && (
                        <Text priority="secondary">
                            <Translation id="TR_ACCOUNT_SEARCH_NO_RESULTS" />
                        </Text>
                    )}
                    {matches.map(({ account, folder }) => (
                        <Checkbox
                            key={account.key}
                            isChecked={selected.has(account.key)}
                            verticalAlignment="center"
                            onChange={() => toggle(account.key)}
                            data-testid={`@manage-accounts/select/${account.symbol}/${account.accountType}/${account.index}`}
                        >
                            <Row gap={8}>
                                <TokenIcon networkSymbol={account.symbol} size={20} />
                                <AccountLabel
                                    account={account}
                                    showAccountTypeBadge
                                    accountTypeBadgeSize="small"
                                />
                                {folder && folder.id !== folderId && (
                                    <Text
                                        typographyStyle="body-sm"
                                        priority="secondary"
                                        margin={{ left: 'auto' }}
                                        ellipsisLineCount={1}
                                    >
                                        {folder.name}
                                    </Text>
                                )}
                            </Row>
                        </Checkbox>
                    ))}
                </Column>
            </Column>
            {movingCount > 0 && (
                <Text typographyStyle="body-sm" intent="warning">
                    <Translation id="TR_FOLDER_ACCOUNTS_TO_MOVE" values={{ count: movingCount }} />
                </Text>
            )}
        </Column>
    );
};
