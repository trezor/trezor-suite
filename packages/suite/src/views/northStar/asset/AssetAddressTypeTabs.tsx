import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { getAccountTypeName } from '@suite-common/wallet-utils';
import { Tabs } from '@trezor/components';

type AssetAddressTypeTabsProps = {
    /** The Bitcoin network accounts behind the asset, one per address type in use. */
    accounts: readonly Account[];
    selectedAccountType: string | undefined;
    onSelect: (accountType: string | undefined) => void;
};

const ALL_TAB = 'all';

/**
 * "All", then one tab per address type that is in use. The choice filters the balance, the
 * activity, and what Receive and Send use.
 */
export const AssetAddressTypeTabs = ({
    accounts,
    selectedAccountType,
    onSelect,
}: AssetAddressTypeTabsProps) => (
    <Tabs activeItemId={selectedAccountType ?? ALL_TAB} size="small">
        <Tabs.Item
            id={ALL_TAB}
            onClick={() => onSelect(undefined)}
            data-testid="@north-star/asset-page/type/all"
        >
            <Translation id="TR_NS_ALL" />
        </Tabs.Item>
        {accounts.map(({ accountType, path, networkType }) => {
            const name = getAccountTypeName({ path, accountType, networkType });

            return (
                <Tabs.Item
                    key={accountType}
                    id={accountType}
                    onClick={() => onSelect(accountType)}
                    data-testid={`@north-star/asset-page/type/${accountType}`}
                >
                    {name === null ? accountType : <Translation id={name} />}
                </Tabs.Item>
            );
        })}
    </Tabs>
);
