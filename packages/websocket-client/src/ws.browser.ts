import { WSWrapper } from './wsWrapper';

class BrowserWSWrapper extends WSWrapper {
    constructor(url: string, _protocols: any, _websocketOptions: any) {
        super(new WebSocket(url));
    }
}

// eslint-disable-next-line import/no-default-export
export default BrowserWSWrapper;
