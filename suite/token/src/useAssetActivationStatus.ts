import { useSelector } from 'react-redux';

import { useServices } from '@trezor/dependency-injection';
import {
    type AssetActivationParams,
    type AssetActivationStatus,
    injectGetAssetActivation,
} from '@trezor/network-module-suite-types';

type UseAssetActivationStatusParams = {
    account: AssetActivationParams['account'] | undefined;
    contractAddress: AssetActivationParams['contractAddress'] | undefined;
};

export const useAssetActivationStatus = ({
    account,
    contractAddress,
}: UseAssetActivationStatusParams): AssetActivationStatus | undefined => {
    const { getAssetActivation } = useServices(injectGetAssetActivation);

    return useSelector(() =>
        account === undefined || contractAddress === undefined
            ? undefined
            : getAssetActivation(account.symbol)?.getStatus({ account, contractAddress }),
    );
};
