import { selectFlag, setFlag } from '@suite/flags';
import { Translation } from '@suite/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { BannerPoints } from './BannerPoints';
import { CloseableBanner } from './CloseableBanner';

export const SolanaLimitedHistoryBanner = () => {
    const { dispatch } = useServices(injectDispatch);
    const solanaLimitedHistoryBannerClosed = useSelector(state =>
        selectFlag(state, 'solanaLimitedHistoryBannerClosed'),
    );

    if (solanaLimitedHistoryBannerClosed) {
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
