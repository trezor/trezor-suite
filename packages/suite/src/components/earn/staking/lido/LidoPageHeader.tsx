import { useState } from 'react';

import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { TokenIcon } from '@trezor/product-components';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

import { LidoStakingInfoModal } from './LidoStakingInfoModal';
import { useLidoBackNavigation } from './useLidoBackNavigation';
import { EarnAccountPageHeader } from '../../common/EarnAccountPageHeader';
import { EarnHowItWorksButton } from '../../common/EarnHowItWorksButton';

type LidoPageHeaderProps = {
    account?: Account;
};

export const LidoPageHeader = ({ account }: LidoPageHeaderProps) => {
    const onBack = useLidoBackNavigation(account);
    const { isBelowTablet } = useLayoutSize();
    const [isInfoOpen, setIsInfoOpen] = useState(false);

    return (
        <>
            <EarnAccountPageHeader
                title={<Translation id="TR_EARN_LIDO_PAGE_TITLE" />}
                account={account}
                tokenIcon={
                    account && (
                        <TokenIcon
                            networkSymbol={account.symbol}
                            showNetworkIcon
                            size={32}
                            isBordered={false}
                            wrappedTokenIcon="network"
                        />
                    )
                }
                layout="grid"
                balanceFormat="compact"
                expandable
                onBack={onBack}
                balanceTestId="@staking/lido-header/balance"
                actions={
                    account && (
                        <EarnHowItWorksButton
                            isCompact={isBelowTablet}
                            data-testid="@staking/lido-header/learn-more"
                            onClick={() => setIsInfoOpen(true)}
                        />
                    )
                }
            />

            {isInfoOpen && account && (
                <LidoStakingInfoModal account={account} onClose={() => setIsInfoOpen(false)} />
            )}
        </>
    );
};
