import type { CryptoId } from 'invity-api';

import { Translation } from '@suite/intl';
import { useAssetActivationStatus } from '@suite/token';
import { cryptoIdToNetworkAndContractAddress, useTradingUtils } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectGetAssetActivation } from '@trezor/network-module-suite-types';
import { breakpoints } from '@trezor/theme';

import { useIsContentBelowBreakpoint } from '#src/support/suite/ContentFlex';

type Params = {
    account: Account | undefined;
    receiveCryptoId: CryptoId | undefined;
};

export const useTradingAssetActivation = ({ account, receiveCryptoId }: Params) => {
    const { getAssetActivation } = useServices(injectGetAssetActivation);
    const { cryptoIdToCoinSymbol } = useTradingUtils();
    const isContentBelowBreakpoint = useIsContentBelowBreakpoint(breakpoints.tablet);

    const { network, contractAddress } = cryptoIdToNetworkAndContractAddress(receiveCryptoId);
    const activationStatus = useAssetActivationStatus({ account, contractAddress });

    if (
        !account ||
        !receiveCryptoId ||
        !contractAddress ||
        network?.symbol !== account.symbol ||
        activationStatus !== 'inactive'
    ) {
        return { activateButton: null };
    }

    const activateButton = (
        <Button
            intent="brand"
            margin={{ top: 16 }}
            size="large"
            minWidth={160}
            width={isContentBelowBreakpoint ? undefined : '100%'}
            onClick={() =>
                getAssetActivation(account.symbol)?.activate({ account, contractAddress })
            }
        >
            <Translation
                id="TR_ACTIVATE_TOKEN"
                values={{ token: cryptoIdToCoinSymbol(receiveCryptoId) }}
            />
        </Button>
    );

    return { activateButton };
};
