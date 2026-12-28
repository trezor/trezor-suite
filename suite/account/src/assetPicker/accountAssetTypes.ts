import { type ReactNode } from 'react';

import { type Account } from '@suite-common/wallet-types';
import { type TokensWithRates } from '@suite-common/wallet-utils';

export type AccountWithOptionalLabel = Account & { label?: string | null };

export type AccountAsset = { type: 'native' } | { type: 'token'; token: TokensWithRates };

export type AccountAssetGroup = {
    key: string;
    label: ReactNode;
    assets: readonly AccountAsset[];
    isDisabled?: boolean;
    'data-testid'?: string;
};

export type AccountAssets = {
    account: AccountWithOptionalLabel;
    assets: readonly AccountAsset[];
    groups?: readonly AccountAssetGroup[];
};

export type AccountAssetSelection = {
    account: AccountWithOptionalLabel;
    token?: TokensWithRates;
};

export type UseAccountAssetPickerSectionsParams = {
    accounts: readonly AccountAssets[];
    search: string;
    hasAccountHeaders?: boolean;
    shouldKeepNativeOnTokenMatch?: boolean;
    getTestId?: (selection: AccountAssetSelection, isInGroup: boolean) => string | undefined;
};
