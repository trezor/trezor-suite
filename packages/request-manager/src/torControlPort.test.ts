import { TorControlPort } from './torControlPort';

const createTorControlPort = () => {
    const torControlPort = new TorControlPort(
        { host: 'localhost', port: 9998, controlPort: 9999, torDataDir: '/does-not-exist' },
        () => {},
    );
    jest.spyOn(torControlPort.socket, 'connect').mockReturnThis();
    const write = jest.spyOn(torControlPort, 'write').mockReturnValue(true);

    return { torControlPort, write };
};

describe('TorControlPort', () => {
    it('closes the socket without authenticating when the cookie cannot be read', async () => {
        const { torControlPort, write } = createTorControlPort();

        const connection = torControlPort.connect();
        torControlPort.socket.emit(
            'data',
            Buffer.from('250 AUTHCHALLENGE SERVERHASH=AA SERVERNONCE=BB\r\n'),
        );

        await expect(connection).rejects.toThrow('control_auth_cookie cannot be read');
        expect(write).not.toHaveBeenCalled();
        expect(torControlPort.isSocketConnected).toBe(false);
        expect(torControlPort.socket.destroyed).toBe(true);
    });

    it('fails a pending command when the connection closes', async () => {
        const { torControlPort, write } = createTorControlPort();
        torControlPort.isSocketConnected = true;

        const response = torControlPort.sendCommand('GETINFO version');
        torControlPort.close();

        expect(await response).toEqual({ success: false, payload: 'TOR control port closed' });
        expect(torControlPort.socket.listenerCount('data')).toBe(0);

        expect(await torControlPort.sendCommand('GETINFO version')).toMatchObject({
            success: false,
        });
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('fails a command that cannot be written and leaves no listener behind', async () => {
        const { torControlPort, write } = createTorControlPort();
        torControlPort.isSocketConnected = true;
        write.mockImplementationOnce(() => {
            throw new Error('write failed');
        });

        expect(await torControlPort.sendCommand('GETINFO version')).toEqual({
            success: false,
            payload: 'write failed',
        });
        expect(torControlPort.socket.listenerCount('data')).toBe(0);
    });
});
