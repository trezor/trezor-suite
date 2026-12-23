import { useState } from 'react';

import { AccountLabel } from '@suite/account';
import { AssetItemBalance } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account, type AssetBalance } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Button, Column, Grid, Modal, Row } from '@trezor/components';
import { ArrowDownIcon, ArrowUpIcon } from '@trezor/icons';

import { useStartSendReceiveWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/hooks/useStartSendReceiveWithAnalytics';
import { AssetTableRowView } from '#src/components/wallet/assets/AssetTableRowView';
import { WalletAssetIdentity } from '#src/components/wallet/assets/WalletAssetIdentity';

type EvmAssetRowProps = {
    account: Account;
    contractAddress?: TokenAddress;
    balance: AssetBalance;
};

export const EvmAssetRow = ({ account, contractAddress, balance }: EvmAssetRowProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const { startSend, startReceive } = useStartSendReceiveWithAnalytics();
    const networkSymbol = account.symbol;
    const canSend = isPositiveBalance(balance.cryptoAmount);

    return (
        <>
            <AssetTableRowView
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                balance={balance}
                onOpen={() => setIsOpen(true)}
                data-testid={`@wallet/account-asset/${networkSymbol}/${contractAddress ?? 'coin'}`}
            />
            {isOpen && (
                <Modal
                    width={480}
                    heading={<AccountLabel account={account} showAccountTypeBadge />}
                    onCancel={() => setIsOpen(false)}
                >
                    <Column gap={24}>
                        <Row justifyContent="space-between" gap={12}>
                            <WalletAssetIdentity
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                            />
                            <AssetItemBalance
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                                balance={balance}
                            />
                        </Row>
                        <Grid columns={2} gap={12}>
                            <Button
                                intent={canSend ? 'neutral' : 'brand'}
                                priority={canSend ? 'secondary' : 'primary'}
                                width="100%"
                                iconLeft={ArrowDownIcon}
                                onClick={() => startReceive(account)}
                            >
                                <Translation id="TR_NAV_RECEIVE" />
                            </Button>
                            <Button
                                width="100%"
                                iconLeft={ArrowUpIcon}
                                isDisabled={!canSend}
                                onClick={() => startSend({ account, contractAddress })}
                            >
                                <Translation id="TR_NAV_SEND" />
                            </Button>
                        </Grid>
                    </Column>
                </Modal>
            )}
        </>
    );
};
