import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import { describeCall, getAddressExportInfo, getCoinPermission, getPaths } from '../methodInfo';

export class StellarGetAddress extends AddressConfirmationFlow<'stellarGetAddress'> {
    protected getMethodInfo = () => {
        const paths = getPaths(this.payload);
        const permission = getCoinPermission('xlm', 'read_address');
        const info = getAddressExportInfo('Stellar', paths);

        return describeCall(info, [permission]);
    };
}
