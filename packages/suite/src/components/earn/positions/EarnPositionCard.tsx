import { type ReactNode } from 'react';

import { AccountLabel } from '@suite/account';
import {
    AssetIcon,
    AssetItemBalance,
    type AssetItemBalanceValue,
    AssetItemIdentityLayout,
} from '@suite/assets';
import { injectIsWrappedNativeToken } from '@suite-common/networks';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { Card, Icon, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretRightIcon } from '@trezor/icons';

type EarnPositionCardProps = {
    contractAddress?: TokenAddress;
    // A liquid staking token represents a position valued in the native token.
    iconContractAddress?: TokenAddress;
    label: ReactNode;
    account: Account;
    balance: AssetItemBalanceValue;
    badges?: ReactNode;
    onClick: () => void;
};

export const EarnPositionCard = ({
    contractAddress,
    iconContractAddress = contractAddress,
    label,
    account,
    balance,
    badges,
    onClick,
}: EarnPositionCardProps) => {
    const { isWrappedNativeToken } = useServices(injectIsWrappedNativeToken);

    return (
        <Card onClick={onClick}>
            <Row gap={12}>
                <AssetItemIdentityLayout
                    icon={
                        <AssetIcon
                            networkSymbol={account.symbol}
                            contractAddress={iconContractAddress}
                            showNetworkIcon={iconContractAddress !== undefined}
                            wrappedTokenIcon="network"
                            isBordered={false}
                            isTransparent
                            size={40}
                        />
                    }
                    primaryContent={label}
                    secondaryContent={
                        <AccountLabel
                            account={account}
                            showAccountTypeBadge
                            accountTypeBadgeSize="small"
                        />
                    }
                    badge={badges}
                />
                <AssetItemBalance
                    networkSymbol={account.symbol}
                    contractAddress={
                        isWrappedNativeToken(account.symbol, contractAddress)
                            ? undefined
                            : contractAddress
                    }
                    balance={balance}
                    maxWidth="50%"
                />
                <Icon as={CaretRightIcon} size={20} color="contentSecondary" />
            </Row>
        </Card>
    );
};
