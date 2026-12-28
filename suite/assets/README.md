# Asset pickers

`AssetPickerList` from `@suite/assets` renders sections of rows and optional expandable groups.
The caller owns the modal, search state, filtering and selection. The list handles virtualization,
spacing, expansion and the empty state. Empty groups and sections disappear automatically.

## Flat list

Pass one section for a flat list. The selected value is the object you put on the row.

`emptyState` takes any node and the list centers it. `AssetPickerEmpty` renders the shared heading,
description and action, and a caller with a stateful empty state wraps it in its own component.

```tsx
const rows = filteredAssets.map(asset => ({
    networkSymbol: asset.networkSymbol,
    contractAddress: asset.contractAddress,
    value: asset,
}));

<AssetPickerList
    sections={[{ rows }]}
    onSelect={handleSelect}
    emptyState={
        <AssetPickerEmpty heading={<Translation id="TR_ASSET_PICKER_SEARCH_NO_RESULTS" />} />
    }
/>;
```

## Accounts

Use `useAccountAssetPickerSections` from `@suite/account` for account labels, token and account
search, and balances. Supply one entry per account and tokens with rates. Selection receives
`{ account, token? }`.

```tsx
const { search, setSearch, throttledSearch } = useThrottledAssetSearch();
const sections = useAccountAssetPickerSections({
    accounts: filteredAccounts.map(({ account, tokens }) => ({
        account,
        assets: [{ type: 'native' }, ...tokens.map(toTokenAsset)],
    })),
    search: throttledSearch,
});

<Column gap={8}>
    <AssetSearch searchPlaceholder={placeholder} search={search} setSearch={setSearch} />
    <AssetPickerList
        sections={sections}
        onSelect={handleSelect}
        resetScrollKey={`${networkFilter}${throttledSearch}`}
        emptyState={
            <AssetPickerEmpty heading={<Translation id="TR_ACCOUNT_SEARCH_NO_RESULTS" />} />
        }
    />
</Column>;
```

Use `AssetSearch` and `useThrottledAssetSearch` from `@suite/assets` for large lists. Filter by
network and throttled text and use both for `resetScrollKey`, not the result count. Plain `useState`
is fine for small lists.

Group keys must be unique across the list. The account hook prefixes them with the account key.
Within a group, each network and contract pair must be unique. Keep the list mounted without a
React `key` so expansion survives filtering, including an empty result.
