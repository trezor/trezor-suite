import { injectGetNetworkHosts } from '@suite-app/networks';
import { useServices } from '@trezor/dependency-injection';

export const NetworkHosts = () => {
    const { getNetworkHosts } = useServices(injectGetNetworkHosts);

    return getNetworkHosts().map((Host, index) => <Host key={index} />);
};
