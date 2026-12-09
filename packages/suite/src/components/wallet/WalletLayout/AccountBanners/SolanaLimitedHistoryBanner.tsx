import { selectFlag, setFlag } from '@suite/flags';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { BannerPoints } from './BannerPoints';
import { CloseableBanner } from './CloseableBanner';

interface SolanaLimitedHistoryBannerProps {
    /** The accounts whose history is on screen: one on an account page, all of an asset's on its detail. */
    accounts: readonly Account[];
}

const SOLANA_TX_HISTORY_LIMIT = 100;

const isHistoryLimited = (account: Account) =>
    account.networkType === 'solana' && account.history.total > SOLANA_TX_HISTORY_LIMIT;

export const SolanaLimitedHistoryBanner = ({ accounts }: SolanaLimitedHistoryBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const solanaLimitedHistoryBannerClosed = useSelector(state =>
        selectFlag(state, 'solanaLimitedHistoryBannerClosed'),
    );

    if (solanaLimitedHistoryBannerClosed || !accounts.some(isHistoryLimited)) {
        return null;
    }

    const handleClose = () => {
        dispatch(setFlag({ key: 'solanaLimitedHistoryBannerClosed', value: true }));
    };

    const points = [
        <Translation
            id="TR_SOLANA_LIMIT_HISTORY_DESCRIPTION"
            key="TR_SOLANA_LIMIT_HISTORY_DESCRIPTION"
        />,
    ];

    return (
        <CloseableBanner
            onClose={handleClose}
            intent="info"
            title={<Translation id="TR_SOLANA_LIMIT_HISTORY_TITLE" />}
            hasIcon={true}
        >
            <BannerPoints points={points} />
        </CloseableBanner>
    );
};
