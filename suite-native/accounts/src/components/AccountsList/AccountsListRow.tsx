import { View } from 'react-native';
import { useSelector } from 'react-redux';

import { type TokenAddress } from '@suite-common/tokens';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AccountsListItem } from './AccountsListItem';
import { AssetAccountListItem } from './AssetAccountListItem';
import { type NativeAccountsRootState } from '../../selectors';
import { type AccountRowBalanceScope, type OnSelectAccount } from '../../types';

const rowStyle = prepareNativeStyle<{
    isFirst: boolean;
    isLast: boolean;
    hasBottomSpacing: boolean;
}>((utils, { isFirst, isLast, hasBottomSpacing }) => ({
    backgroundColor: utils.colors.surfaceFillRaised,
    extend: [
        {
            condition: isFirst,
            style: {
                borderTopLeftRadius: utils.borders.radii.r16,
                borderTopRightRadius: utils.borders.radii.r16,
            },
        },
        {
            condition: isLast,
            style: {
                borderBottomLeftRadius: utils.borders.radii.r16,
                borderBottomRightRadius: utils.borders.radii.r16,
            },
        },
        {
            condition: hasBottomSpacing,
            style: {
                marginBottom: utils.spacings.sp16,
            },
        },
    ],
}));

type AccountsListRowProps = {
    accountKey: AccountKey;
    isFirst: boolean;
    isLast: boolean;
    hasBottomSpacing: boolean;
    rowBalanceScope?: AccountRowBalanceScope;
    tokenContract?: TokenAddress;
    onSelectAccount: OnSelectAccount;
};

export const AccountsListRow = ({
    accountKey,
    isFirst,
    isLast,
    hasBottomSpacing,
    rowBalanceScope,
    tokenContract,
    onSelectAccount,
}: AccountsListRowProps) => {
    const account = useSelector((state: NativeAccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const { applyStyle } = useNativeStyles();

    if (!account) {
        return null;
    }

    const resolvedBalanceScope =
        rowBalanceScope ?? (tokenContract !== undefined ? 'asset-with-staking' : 'account');

    return (
        <View style={applyStyle(rowStyle, { isFirst, isLast, hasBottomSpacing })}>
            {resolvedBalanceScope === 'account' ? (
                <AccountsListItem account={account} onPress={onSelectAccount} />
            ) : (
                <AssetAccountListItem
                    account={account}
                    contractAddress={tokenContract}
                    shouldExcludeStaking={resolvedBalanceScope === 'asset-without-staking'}
                    onPress={onSelectAccount}
                />
            )}
        </View>
    );
};
