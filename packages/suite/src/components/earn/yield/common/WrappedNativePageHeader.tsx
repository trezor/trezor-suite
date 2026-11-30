import { Translation, type TranslationKey } from '@suite/intl';
import { type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { TokenIcon } from '@trezor/product-components';

import { EarnAccountPageHeader } from '#src/components/earn/common/EarnAccountPageHeader';

import { useExitWrappedNativeFlow } from './useExitWrappedNativeFlow';

type WrappedNativePageHeaderProps = {
    titleId: TranslationKey;
    flow: WrappedNativeFlowType;
    account?: Account;
    contractAddress?: string;
    /** Once the flow has finished, leaving via the back arrow is not abandoning it. */
    isFlowComplete?: boolean;
};

export const WrappedNativePageHeader = ({
    titleId,
    flow,
    account,
    contractAddress,
    isFlowComplete = false,
}: WrappedNativePageHeaderProps) => {
    const exitFlow = useExitWrappedNativeFlow(flow);

    return (
        <EarnAccountPageHeader
            title={<Translation id={titleId} />}
            account={account}
            tokenIcon={
                account && (
                    <TokenIcon
                        networkSymbol={account.symbol}
                        contractAddress={contractAddress}
                        showNetworkIcon
                        size={32}
                        isBordered={false}
                        wrappedTokenIcon="network"
                    />
                )
            }
            balanceFormat="exact"
            onBack={account ? () => exitFlow(isFlowComplete ? 'continue' : 'cancel') : undefined}
            expandable
        />
    );
};
