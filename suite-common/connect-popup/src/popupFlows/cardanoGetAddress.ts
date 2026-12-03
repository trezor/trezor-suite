import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import { describeCall, getAddressExportInfo, getCoinPermission, getRequests } from '../methodInfo';

export class CardanoGetAddress extends AddressConfirmationFlow<'cardanoGetAddress'> {
    protected getMethodInfo = () => {
        const requests = getRequests(this.payload);
        const paths = requests.map(({ addressParameters }) => addressParameters.path ?? []);
        const permission = getCoinPermission('ada', 'read_address');
        const info = getAddressExportInfo('Cardano', paths);

        return describeCall(info, [permission]);
    };
}
