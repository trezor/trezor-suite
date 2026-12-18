import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import {
    describeCall,
    getBitcoinCoinInfo,
    getCoinPermissions,
    getMultipleLabel,
    getNetworkLabel,
    getRequests,
} from '../methodInfo';

export class GetAddress extends AddressConfirmationFlow<'getAddress'> {
    protected getMethodInfo = async () => {
        const requests = getRequests(this.payload);
        const coinInfos = await Promise.all(requests.map(getBitcoinCoinInfo));
        // An attestation signs the address with the wallet's contact identity key, without a
        // screen; contacts are Suite's own.
        const isContactAttestation = requests.some(({ contactAttestation }) => contactAttestation);
        const info =
            coinInfos.length === 1
                ? getNetworkLabel('Export #NETWORK address', coinInfos[0])
                : getMultipleLabel('Export multiple #NETWORK addresses', coinInfos);

        return describeCall(
            info,
            getCoinPermissions('read_address', coinInfos).concat(
                isContactAttestation ? getCoinPermissions('internal', coinInfos) : [],
            ),
        );
    };
}
