import { Translation, useTranslation } from '@suite/intl';
import { redactNumericalSubstring, useDiscreetMode } from '@suite-common/discreet-mode';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { BlurUrls } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { getTransactionLabel } from './getTransactionLabel';

type TransactionLabelProps = {
    transaction: WalletAccountTransaction;
    display: TransactionDisplay;
    isPending: boolean;
};

/** The label the list row and the detail header share for one transaction. */
export const TransactionLabel = ({ transaction, display, isPending }: TransactionLabelProps) => {
    const { translationString } = useTranslation();
    const { isDiscreetMode } = useDiscreetMode();

    const label = getTransactionLabel({ display, transaction, isPending });

    if ('votes' in label) {
        const votes = isDiscreetMode ? redactNumericalSubstring(label.votes) : label.votes;

        return <>{translationString(label.id, { votes })}</>;
    }

    // The asset code is chosen by whoever issued the asset, so a URL in it is blurred.
    if ('assetCode' in label) {
        return (
            <BlurUrls
                tooltipContent={<Translation id="TR_URL_IN_TOKEN" />}
                text={translationString(label.id, { assetCode: label.assetCode })}
            />
        );
    }

    return <Translation id={label.id} />;
};
