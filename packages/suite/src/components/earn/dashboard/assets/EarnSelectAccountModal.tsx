import { AccountLabel } from '@suite/account';
import { FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { type EarnAsset, type EarnOpportunityAccount } from '@suite-common/earn';
import { toTokenSymbol } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { CardList, Column, Icon, Modal, Row, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

type EarnSelectAccountModalProps = {
    asset: EarnAsset;
    accounts: readonly EarnOpportunityAccount[];
    onSelect: (account: Account) => void;
    onClose: () => void;
};

export const EarnSelectAccountModal = ({
    asset,
    accounts,
    onSelect,
    onClose,
}: EarnSelectAccountModalProps) => (
    <Modal
        heading={<Translation id="TR_CONNECT_SELECT_ACCOUNT" />}
        description={<Translation id="TR_EARN_ASSET_SELECT_ACCOUNT_DESCRIPTION" />}
        onCancel={onClose}
        data-testid="@modal/earn-select-account"
    >
        <CardList>
            {accounts.map(({ account, availableAmount, hasPosition }) => (
                <CardList.Item
                    key={account.key}
                    onClick={() => onSelect(account)}
                    data-testid={`@earn/select-account/${account.symbol}-${account.accountType}-${account.index}`}
                >
                    <Row flex="1" overflow="hidden" gap={16}>
                        <TokenIcon networkSymbol={account.symbol} size={32} />
                        <Column flex="1" overflow="hidden" gap={2} alignItems="flex-start">
                            <AccountLabel
                                account={account}
                                showAccountTypeBadge
                                accountTypeBadgeSize="small"
                                typographyStyle="body-md-strong"
                            />
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <Translation
                                    id="TR_EARN_STAKING_DETAIL_EARN_MORE_AVAILABLE"
                                    values={{
                                        amount: (
                                            <FormattedCryptoAmount
                                                value={availableAmount}
                                                networkSymbol={
                                                    asset.contractAddress === null
                                                        ? asset.networkSymbol
                                                        : toTokenSymbol(asset.symbol)
                                                }
                                                contractAddress={asset.contractAddress}
                                                isCompact
                                            />
                                        ),
                                    }}
                                />
                            </Text>
                        </Column>
                    </Row>

                    <Row gap={8} flex="none">
                        {hasPosition && (
                            <Text typographyStyle="body-sm" intent="brand">
                                <Translation id="TR_EARN_ASSET_VIEW_POSITION" />
                            </Text>
                        )}
                        <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
                    </Row>
                </CardList.Item>
            ))}
        </CardList>
    </Modal>
);
