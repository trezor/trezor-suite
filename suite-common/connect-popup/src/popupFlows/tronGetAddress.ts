import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import { describeCall, getAddressExportInfo, getCoinPermission, getPaths } from '../methodInfo';

export class TronGetAddress extends AddressConfirmationFlow<'tronGetAddress'> {
    protected getMethodInfo = () => {
        const paths = getPaths(this.payload);
        const permission = getCoinPermission('trx', 'read_address');
        const info = getAddressExportInfo('Tron', paths);

        return describeCall(info, [permission]);
    };
}
