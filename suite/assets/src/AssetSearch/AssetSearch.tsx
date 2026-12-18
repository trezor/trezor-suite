import { Icon, Input } from '@trezor/components';
import { MagnifyingGlassIcon } from '@trezor/icons';

import { AssetSearchNetworkSelect } from './AssetSearchNetworkSelect';
import type { AssetSearchSelectConfig } from './useAssetSearchNetworkSelect';

export type AssetSearchProps = {
    searchPlaceholder: string;
    search: string;
    setSearch: (value: string) => void;
    selectConfig?: AssetSearchSelectConfig;
    onMenuOpen?: () => void;
    autoFocus?: boolean;
};

export const AssetSearch = ({
    searchPlaceholder,
    search,
    setSearch,
    selectConfig,
    onMenuOpen,
    autoFocus = false,
}: AssetSearchProps) => {
    const dataTestIdBase = '@asset-picker/search';

    return (
        <Input
            data-testid={`${dataTestIdBase}/input`}
            placeholder={searchPlaceholder}
            value={search}
            onChange={event => setSearch(event.target.value)}
            onClear={() => setSearch('')}
            leftContent={
                <Icon as={MagnifyingGlassIcon} intent="neutral" priority="secondary" size={16} />
            }
            rightContent={
                selectConfig ? (
                    <AssetSearchNetworkSelect selectConfig={selectConfig} onMenuOpen={onMenuOpen} />
                ) : undefined
            }
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={autoFocus}
            onBlur={() => {
                const trimmedSearch = search.trim();

                if (trimmedSearch !== search) {
                    setSearch(trimmedSearch);
                }
            }}
        />
    );
};
