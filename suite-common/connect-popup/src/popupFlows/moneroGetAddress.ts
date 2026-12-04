import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class MoneroGetAddress extends AddressConfirmationFlow<'moneroGetAddress'> {
    protected getMethodInfo = () =>
        describeCall('Export Monero address', [getCoinPermission('xmr', 'read_address')]);
}
