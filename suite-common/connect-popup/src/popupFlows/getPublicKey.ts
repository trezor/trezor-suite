import { validatePath } from '@trezor/connect-common/src/utils/pathUtils';
import { fromHardenedPathPart } from '@trezor/crypto-utils';

import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import {
    describeCall,
    getBitcoinCoinInfo,
    getCoinPermissions,
    getEthereumCoinInfo,
    getRequests,
} from '../methodInfo';

// Segwit coins tell their legacy and native segwit accounts apart, any coin its multisig accounts.
const ACCOUNT_TYPES: Record<number, string> = { 44: 'legacy', 48: 'multisig', 84: 'native segwit' };
const COPAY_ACCOUNT_TYPES: Record<number, string> = { 44: 'legacy', 48: 'multisig' };

export class GetPublicKey extends AddressConfirmationFlow<'getPublicKey'> {
    protected getMethodInfo = async () => {
        const requests = getRequests(this.payload);
        // A path of no bitcoin network asks for a coin-less permission.
        const coinInfos = await Promise.all(requests.map(getBitcoinCoinInfo));
        const requiredPermissions = getCoinPermissions('read_xpub', coinInfos);

        const [request, ...otherRequests] = requests;

        let info;
        if (!request || otherRequests.length) {
            info = 'Export multiple public keys';
        } else {
            // A Copay ID has its own purpose where other paths have the coin type.
            const path = validatePath(request.path).map(fromHardenedPathPart);
            const [purpose = 0, coinType = 0, account, copayAccount = 0] = path;

            if (purpose === 45342) {
                const copayType = COPAY_ACCOUNT_TYPES[coinType] ?? '';
                info = `Export Copay ID of ${copayType} account #${copayAccount + 1}`;
            } else if (account === undefined) {
                info = 'Export public key';
            } else {
                const [{ label, segwit } = {}] = coinInfos;
                // A path of no bitcoin network is named by its ethereum network.
                const coinLabel =
                    label ?? (await getEthereumCoinInfo(request))?.name ?? 'Unknown coin';
                const accountType = purpose === 48 || segwit ? ACCOUNT_TYPES[purpose] : undefined;
                const accountName = accountType ? `${coinLabel} ${accountType}` : coinLabel;
                info = `Export public key of ${accountName} account #${account + 1}`;
            }
        }

        return describeCall(info, requiredPermissions);
    };
}
