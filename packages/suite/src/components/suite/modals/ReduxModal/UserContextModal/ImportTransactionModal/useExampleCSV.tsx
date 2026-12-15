import { selectFullSelectedAccount } from '@suite/account';
import { useTranslation } from '@suite/intl';
import { type MetadataRootState, selectIsLabelingAvailable } from '@suite/metadata';
import { type DeviceKey } from '@suite-common/suite-types';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';

import { useSelector } from '#src/hooks/suite/useSelector';

export const useExampleCSV = (deviceKey: DeviceKey | undefined): string => {
    const { account, network } = useSelector(selectFullSelectedAccount);
    const isLabelingAvailable = useSelector((state: MetadataRootState) =>
        selectIsLabelingAvailable(state, deviceKey),
    );
    const { translationString } = useTranslation();

    if (!account || !network) return '';

    // for BTC get first two unused addresses
    // for ETH and XRP descriptor get twice (used in two examples)
    const addresses = account.addresses?.unused.slice(0, 2).map(a => a.address) || [
        account.descriptor,
        account.descriptor,
    ];

    // Create header line
    const headerLine = `address,amount,currency${isLabelingAvailable ? ',label' : ''}`;

    // Create example lines
    const example1 = `${addresses[0]},0.31337,${getNetworkDisplaySymbol(account.symbol)}${
        isLabelingAvailable ? `,${translationString('TR_SENDFORM_LABELING_EXAMPLE_1')}` : ''
    }`;
    const lines = [headerLine, example1];

    if (network.testnet) return lines.join('\n');

    // Inserting fiat rate is only available for mainnet networks
    const example2 = `${addresses[1]},4.9,USD${
        isLabelingAvailable ? `,${translationString('TR_SENDFORM_LABELING_EXAMPLE_2')}` : ''
    }`;

    return [...lines, example2].join('\n');
};
