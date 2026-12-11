import { useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { goBackThunk } from '@suite/router';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { Button, IconButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnAccountPageHeader } from '#src/components/earn/common/EarnAccountPageHeader';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

import { getStakingEarnProvider } from './getStakingEarnProvider';
import { useStakingRouteProductDescriptor } from './useStakingRouteProductDescriptor';
import { LidoStakingInfoModal } from '../lido/LidoStakingInfoModal';

const HOW_IT_WORKS_TEST_ID = '@earn/staking-position/page-header/how-it-works-button';

// The header names the product over the account, as the vault page does, and explains how staking
// on its network works, as the DeFi Yield pages do.
export const StakingPositionDetailPageHeader = () => {
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const { isBelowTablet } = useLayoutSize();
    const { account, descriptor: shownDescriptor } = useStakingRouteProductDescriptor();

    const title =
        shownDescriptor !== null ? shownDescriptor.name : <Translation id="TR_EARN_STAKING" />;

    const earnProvider =
        shownDescriptor === null ? null : getStakingEarnProvider(shownDescriptor.providerId);
    const isTron = shownDescriptor?.networkType === 'tron';
    const isLido = shownDescriptor?.providerId === 'lido';
    const hasHowItWorks = shownDescriptor !== null && (isTron || isLido || earnProvider !== null);

    // Lido explains itself in a modal of its own, which the page opens without the modal state.
    const [isLidoInfoOpen, setIsLidoInfoOpen] = useState(false);

    const onBackClick = () => {
        dispatch(goBackThunk({ fallback: { routeName: 'suite-earn' } }));
    };

    const onHowItWorksClick = () => {
        if (account === undefined) return;

        if (isLido) {
            setIsLidoInfoOpen(true);

            return;
        }

        if (isTron) {
            dispatch(openModal({ type: 'tron-stake-in-a-nutshell', actionType: 'close', account }));

            return;
        }

        if (earnProvider === null) return;

        dispatch(
            openModal({
                type: 'earn-in-a-nutshell',
                flow: EarnFlow.Stake,
                provider: earnProvider,
                account,
                analyticsStep: 'staking-position',
                actionType: 'close',
            }),
        );
    };

    const howItWorks = isBelowTablet ? (
        <IconButton
            icon={InfoIcon}
            intent="neutral"
            priority="secondary"
            size="large"
            aria-label={translationString('TR_EARN_HOW_IT_WORKS')}
            onClick={onHowItWorksClick}
            data-testid={HOW_IT_WORKS_TEST_ID}
            tooltip={{ content: <Translation id="TR_EARN_HOW_IT_WORKS" /> }}
        />
    ) : (
        <Button
            intent="neutral"
            priority="secondary"
            onClick={onHowItWorksClick}
            data-testid={HOW_IT_WORKS_TEST_ID}
        >
            <Translation id="TR_EARN_HOW_IT_WORKS" />
        </Button>
    );

    return (
        <>
            <EarnAccountPageHeader
                title={title}
                account={account}
                layout="grid"
                balanceFormat="compact"
                balanceTestId="@earn/staking-position/page-header/balance"
                onBack={onBackClick}
                actions={hasHowItWorks ? howItWorks : undefined}
                expandable
            />

            {isLidoInfoOpen && account !== undefined && (
                <LidoStakingInfoModal account={account} onClose={() => setIsLidoInfoOpen(false)} />
            )}
        </>
    );
};
