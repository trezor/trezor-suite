import { closeKeyExposureBanner, selectIsKeyExposureBannerClosed } from '@suite/flags';
import { Translation } from '@suite/intl';
import { gotoThunk, selectRouteName } from '@suite/router';
import { selectHasExperimentalFeature } from '@suite/settings';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { XIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectKeyExposureSummaryByAccountKey } from '#src/selectors/wallet/keyExposureSelectors';

type KeyExposureBannerProps = {
    account?: Account;
};

export const KeyExposureBanner = ({ account }: KeyExposureBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const isDismissed = useSelector(state =>
        account ? selectIsKeyExposureBannerClosed(state, account.key) : true,
    );
    const isKeyExposureEnabled = useSelector(
        selectHasExperimentalFeature('quantum-aware-coin-selection'),
    );
    const routeName = useSelector(selectRouteName);
    const summary = useSelector(state => selectKeyExposureSummaryByAccountKey(state, account?.key));

    // The report itself already says all of this, so the banner stays off that page.
    const isVisible =
        isKeyExposureEnabled &&
        !isDismissed &&
        routeName !== 'wallet-key-exposure' &&
        account !== undefined &&
        summary !== null &&
        summary.isAnalysisAvailable &&
        summary.tier === 'hash-protected' &&
        summary.exposedUtxoCount > 0;

    if (!isVisible) {
        return null;
    }

    const handleClose = () => dispatch(closeKeyExposureBanner(account.key));
    const handleReview = () =>
        dispatch(gotoThunk({ routeName: 'wallet-key-exposure', preserveParams: true }));

    return (
        <Banner
            intent="warning"
            icon
            title={<Translation id="TR_KEY_EXPOSURE_BANNER_TITLE" />}
            description={
                <Translation
                    id="TR_KEY_EXPOSURE_BANNER_DESCRIPTION"
                    values={{
                        amount: (
                            <FormattedCryptoAmount
                                value={formatNetworkAmount(summary.exposedAmount, account.symbol)}
                                networkSymbol={account.symbol}
                            />
                        ),
                    }}
                />
            }
            rightContent={
                <>
                    <Banner.Button onClick={handleReview}>
                        <Translation id="TR_KEY_EXPOSURE_BANNER_BUTTON" />
                    </Banner.Button>
                    <Banner.IconButton
                        priority="secondary"
                        icon={XIcon}
                        onClick={handleClose}
                        tooltip={{ content: <Translation id="TR_DISMISS" /> }}
                    />
                </>
            }
        />
    );
};
