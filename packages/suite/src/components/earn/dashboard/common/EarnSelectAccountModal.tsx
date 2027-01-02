import { AssetItemBalance } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { getAccountTokenByContract, selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { CardList, Modal } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnSelectAccountItem } from './EarnSelectAccountItem';

type AccountBalanceProps = {
    account: Account;
    contractAddress?: TokenAddress;
    cryptoAmount: string;
};

const AccountBalance = ({ account, contractAddress, cryptoAmount }: AccountBalanceProps) => {
    // The rate of a token is kept under its contract as the account spells it, which may differ
    // in letter case from how the opportunity does.
    const accountToken = getAccountTokenByContract(account, contractAddress ?? null);
    const rateAddress = accountToken ? toTokenAddress(accountToken.contract) : contractAddress;
    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, cryptoAmount, account.symbol, rateAddress),
    );

    return (
        <AssetItemBalance
            networkSymbol={account.symbol}
            contractAddress={contractAddress}
            balance={{ cryptoAmount, fiatAmount }}
        />
    );
};

type EarnSelectAccountModalProps = {
    accounts: readonly Account[];
    /** The token the balances are in; the native one of the network when left out. */
    contractAddress?: TokenAddress;
    getBalance: (account: Account) => string;
    onSelect: (account: Account) => void;
    onCancel: () => void;
};

export const EarnSelectAccountModal = ({
    accounts,
    contractAddress,
    getBalance,
    onSelect,
    onCancel,
}: EarnSelectAccountModalProps) => (
    <Modal
        heading={<Translation id="TR_EARN_CHOOSE_ACCOUNT" />}
        onCancel={onCancel}
        data-testid="@modal/earn-select-account"
    >
        <CardList>
            {accounts.map(account => (
                <EarnSelectAccountItem
                    key={account.key}
                    account={account}
                    value={
                        <AccountBalance
                            account={account}
                            contractAddress={contractAddress}
                            cryptoAmount={getBalance(account)}
                        />
                    }
                    onClick={() => onSelect(account)}
                    data-testid={`@earn/select-account/account/${account.symbol}-${account.accountType}-${account.index}`}
                />
            ))}
        </CardList>
    </Modal>
);
