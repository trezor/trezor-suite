import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getBitcoinCoinInfo, getCoinPermissions, getRequests } from '../methodInfo';

export class GetOwnershipProof extends CommonPopupFlow<'getOwnershipProof'> {
    protected getMethodInfo = async () => {
        const requests = getRequests(this.payload);
        const coinInfos = await Promise.all(requests.map(getBitcoinCoinInfo));
        // Preauthorized proofs run under the coinjoin authorization of the device session.
        const isPreauthorized = requests.some(({ preauthorized }) => preauthorized);
        const info =
            requests.length > 1 ? 'Export multiple ownership proofs' : 'Export ownership proof';

        return describeCall(
            info,
            getCoinPermissions('read_account_info', coinInfos).concat(
                isPreauthorized ? getCoinPermissions('internal', coinInfos) : [],
            ),
        );
    };
}
