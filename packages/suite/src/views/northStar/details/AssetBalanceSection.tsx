import { useSelector } from 'react-redux';

import { AccountTypeBadge } from '@suite/account';
import { AssetValue } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    type StakingRootState,
    selectStakingAmountsOutsideBalance,
} from '@suite-common/earn-staking';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { asAmountUnit, formatNetworkAmount } from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { DetailsRow } from './DetailsRow';
import { DetailsSection } from './DetailsSection';

type AssetBalanceSectionProps = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    /** Everything the account holds of the asset, staked amounts included. */
    amount: string;
    /** The network accounts that hold the asset. */
    accounts: readonly Account[];
};

const ZERO = new BigNumber(0);

// XRP and Stellar keep part of the coin locked for as long as the account exists.
const getReserve = (account: Account) =>
    account.networkType === 'ripple' || account.networkType === 'stellar'
        ? new BigNumber(formatNetworkAmount(account.misc.reserve, account.symbol))
        : ZERO;

const getAssetBalance = (account: Account, contractAddress: TokenAddress | undefined) =>
    new BigNumber(
        contractAddress === undefined
            ? account.formattedBalance
            : (account.tokens?.find(token => token.contract === contractAddress)?.balance ?? '0'),
    );

/** Where the balance of an asset is: available, staked, kept as reserve, or by address type. */
export const AssetBalanceSection = ({
    networkSymbol,
    contractAddress,
    amount,
    accounts,
}: AssetBalanceSectionProps) => {
    const stakedByAccount = useSelector((state: StakingRootState) =>
        selectStakingAmountsOutsideBalance(state),
    );

    const isCoin = contractAddress === undefined;
    const staked = isCoin
        ? accounts.reduce(
              (total, account) =>
                  total.plus(
                      formatNetworkAmount(stakedByAccount[account.key] ?? '0', account.symbol),
                  ),
              ZERO,
          )
        : ZERO;
    const reserve = isCoin
        ? accounts.reduce((total, account) => total.plus(getReserve(account)), ZERO)
        : ZERO;
    const available = BigNumber.max(new BigNumber(amount).minus(staked).minus(reserve), ZERO);
    const addressTypeAccounts =
        accounts.length > 1 ? accounts.filter(account => account.networkType === 'bitcoin') : [];

    return (
        <DetailsSection
            title={<Translation id="TR_NS_BALANCE" />}
            data-testid="@north-star/asset-details/balance"
        >
            <Column gap={8} alignItems="stretch">
                <DetailsRow label={<Translation id="TR_NS_AVAILABLE" />}>
                    <AssetValue
                        amount={asAmountUnit(available)}
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                    />
                </DetailsRow>
                {staked.gt(0) && (
                    <DetailsRow label={<Translation id="TR_NS_STAKED" />}>
                        <AssetValue amount={asAmountUnit(staked)} networkSymbol={networkSymbol} />
                    </DetailsRow>
                )}
                {reserve.gt(0) && (
                    <DetailsRow label={<Translation id="TR_NS_KEPT_AS_RESERVE" />}>
                        <AssetValue amount={asAmountUnit(reserve)} networkSymbol={networkSymbol} />
                    </DetailsRow>
                )}
                {addressTypeAccounts.map(account => (
                    <DetailsRow
                        key={account.key}
                        label={
                            <AccountTypeBadge
                                accountType={account.accountType}
                                shouldDisplayNormalType
                                path={account.path}
                                networkType={account.networkType}
                            />
                        }
                    >
                        <AssetValue
                            amount={asAmountUnit(getAssetBalance(account, contractAddress))}
                            networkSymbol={networkSymbol}
                            contractAddress={contractAddress}
                        />
                    </DetailsRow>
                ))}
            </Column>
        </DetailsSection>
    );
};
