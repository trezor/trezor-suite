import { Translation } from '@suite/intl';
import { selectRouteName } from '@suite/router';
import { getNetwork } from '@suite-common/wallet-config';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { closeEvmExplanationBanner } from '#src/actions/suite/suiteActions';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectIsEvmExplanationBannerClosed } from '#src/selectors/suite/suiteSelectors';

import { BannerPoints } from './BannerPoints';
import { CloseableBanner } from './CloseableBanner';

interface EvmExplanationBannerProps {
    networkSymbol: NetworkSymbol | undefined;
}

export const EvmExplanationBanner = ({ networkSymbol }: EvmExplanationBannerProps) => {
    const isExplanationBannerClosed = useSelector(
        state =>
            networkSymbol !== undefined && selectIsEvmExplanationBannerClosed(state, networkSymbol),
    );
    const routeName = useSelector(selectRouteName);
    const { dispatch } = useServices(injectDispatch);

    const isReceiveRoute = routeName === 'wallet-receive';

    const isVisible =
        networkSymbol !== undefined &&
        !isExplanationBannerClosed &&
        networkSymbol !== 'eth' &&
        getNetwork(networkSymbol).networkType === 'ethereum' &&
        !isReceiveRoute;

    if (!isVisible) {
        return null;
    }

    const network = getNetwork(networkSymbol);

    const close = () => dispatch(closeEvmExplanationBanner(networkSymbol));

    const points = [
        <Translation id="TR_EVM_EXPLANATION_DESCRIPTION" key="TR_EVM_EXPLANATION_DESCRIPTION" />,
    ];

    return (
        <CloseableBanner
            onClose={close}
            intent="info"
            title={
                <Translation
                    id="TR_EVM_EXPLANATION_TITLE"
                    values={{
                        network: network.name,
                    }}
                />
            }
            hasIcon={points.length === 1}
        >
            <BannerPoints points={points} />
        </CloseableBanner>
    );
};
