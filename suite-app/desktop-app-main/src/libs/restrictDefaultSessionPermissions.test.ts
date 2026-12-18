import { type MediaAccessPermissionRequest, type Session, type WebContents } from 'electron';

import type { ILogger } from './logger';
import { type MainWindowProxy } from './main-window-proxy';
import { isFileUrlInsideDirectory } from './rendererLocation';
import { restrictDefaultSessionPermissions } from './restrictDefaultSessionPermissions';
import type { ElectronPermission, ElectronPermissionCheckDetails } from '../typed-electron';

jest.mock('@suite-common/suite-utils', () => ({ isDevEnv: false }));
jest.mock('./rendererLocation', () => ({ isFileUrlInsideDirectory: jest.fn() }));

const SUITE_PAGE_URL =
    'file:///Applications/Trezor%20Suite.app/Contents/Resources/app.asar/build/index.html';
const FOREIGN_PAGE_URL = 'https://trezor.io/support';

type PermissionRequestHandler = NonNullable<Parameters<Session['setPermissionRequestHandler']>[0]>;
type PermissionCheckHandler = NonNullable<Parameters<Session['setPermissionCheckHandler']>[0]>;

const setUpPermissions = () => {
    let onRequest: PermissionRequestHandler | undefined;
    let onCheck: PermissionCheckHandler | undefined;
    const onDevice = jest.fn(() => false);

    const defaultSession = {
        setPermissionRequestHandler: (handler: PermissionRequestHandler) => {
            onRequest = handler;
        },
        setPermissionCheckHandler: (handler: PermissionCheckHandler) => {
            onCheck = handler;
        },
        setDevicePermissionHandler: onDevice,
    } as unknown as Session;

    const webContents = { id: 7 } as WebContents;
    const mainWindowProxy = {
        getInstance: () => ({ webContents }),
    } as unknown as MainWindowProxy;
    const logger = { error: jest.fn(), debug: jest.fn() } as unknown as ILogger;

    restrictDefaultSessionPermissions({ defaultSession, mainWindowProxy, logger });

    const request = (
        permission: ElectronPermission,
        details: Partial<MediaAccessPermissionRequest> = {},
        from: WebContents = webContents,
    ) => {
        if (!onRequest) throw new Error('the permission request handler was not installed');
        const callback = jest.fn();
        onRequest(from, permission, callback, {
            isMainFrame: true,
            requestingUrl: SUITE_PAGE_URL,
            ...details,
        } as MediaAccessPermissionRequest);

        return callback;
    };

    const check = (
        permission: ElectronPermission,
        details: Partial<ElectronPermissionCheckDetails> = {},
        from: WebContents | null = webContents,
    ) => {
        if (!onCheck) throw new Error('the permission check handler was not installed');

        return onCheck(from, permission, 'file:///', {
            isMainFrame: true,
            requestingUrl: SUITE_PAGE_URL,
            ...details,
        });
    };

    return { request, check, onDevice, logger, webContents };
};

describe('restrictDefaultSessionPermissions', () => {
    let consoleError: jest.SpyInstance;

    beforeEach(() => {
        jest.mocked(isFileUrlInsideDirectory).mockReset();
        jest.mocked(isFileUrlInsideDirectory).mockReturnValue(true);
        consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        consoleError.mockRestore();
    });

    it('grants the camera and clipboard writes to the main window', () => {
        const { request } = setUpPermissions();

        expect(request('media', { mediaTypes: ['video'] })).toHaveBeenCalledWith(true);
        expect(request('clipboard-sanitized-write')).toHaveBeenCalledWith(true);
        expect(consoleError).not.toHaveBeenCalled();
    });

    it('refuses the microphone', () => {
        const { request } = setUpPermissions();

        expect(request('media', { mediaTypes: ['audio'] })).toHaveBeenCalledWith(false);
        expect(request('media', { mediaTypes: ['video', 'audio'] })).toHaveBeenCalledWith(false);
        expect(request('media', { mediaTypes: [] })).toHaveBeenCalledWith(false);
        expect(consoleError).toHaveBeenCalledWith(expect.any(String), expect.any(String));
    });

    it.each([
        'clipboard-read',
        'notifications',
        'geolocation',
        'usb',
        'serial',
        'hid',
        'display-capture',
        'fullscreen',
        'pointerLock',
        'openExternal',
    ] as const)('refuses the "%s" permission and reports it', permission => {
        const { request, logger } = setUpPermissions();

        expect(request(permission)).toHaveBeenCalledWith(false);
        expect(logger.error).toHaveBeenCalledWith(expect.any(String), expect.any(String));
        expect(consoleError).toHaveBeenCalledWith(expect.any(String), expect.any(String));
    });

    it('refuses a request that comes from a subframe of the page', () => {
        const { request } = setUpPermissions();

        expect(
            request('media', { isMainFrame: false, mediaTypes: ['video'] }),
        ).toHaveBeenCalledWith(false);
        expect(consoleError).toHaveBeenCalledWith(expect.any(String), expect.any(String));
    });

    it('refuses a request that comes from a window other than the main one', () => {
        const { request } = setUpPermissions();
        const popup = { id: 8 } as WebContents;

        expect(request('clipboard-sanitized-write', {}, popup)).toHaveBeenCalledWith(false);
        expect(consoleError).toHaveBeenCalledWith(expect.any(String), expect.any(String));
    });

    it('refuses a request from a page outside of the app and reports only its origin', () => {
        const { request } = setUpPermissions();

        expect(
            request('clipboard-sanitized-write', { requestingUrl: FOREIGN_PAGE_URL }),
        ).toHaveBeenCalledWith(false);
        expect(consoleError).toHaveBeenCalledWith(expect.any(String), expect.any(String));
        expect(consoleError).not.toHaveBeenCalledWith(
            expect.anything(),
            expect.stringContaining('/support'),
        );
    });

    it('refuses a page that is not inside the renderer directory', () => {
        jest.mocked(isFileUrlInsideDirectory).mockReturnValue(false);
        const { request } = setUpPermissions();

        expect(
            request('clipboard-sanitized-write', {
                requestingUrl: 'file:///Users/someone/evil.html',
            }),
        ).toHaveBeenCalledWith(false);
        expect(consoleError).toHaveBeenCalledWith(expect.any(String), expect.any(String));
        expect(consoleError).not.toHaveBeenCalledWith(
            expect.anything(),
            expect.stringContaining('/Users/someone'),
        );
    });

    it('answers a permission check the way it answers a request', () => {
        const { check } = setUpPermissions();

        expect(check('media', { mediaType: 'video' })).toBe(true);
        expect(check('clipboard-sanitized-write')).toBe(true);

        expect(check('media', { mediaType: 'audio' })).toBe(false);
        expect(check('media')).toBe(false);
        expect(check('media', { mediaType: 'video', isMainFrame: false })).toBe(false);
        expect(check('media', { mediaType: 'video', requestingUrl: FOREIGN_PAGE_URL })).toBe(false);
        expect(check('clipboard-sanitized-write', {}, null)).toBe(false);
        expect(check('clipboard-read')).toBe(false);
        expect(check('local-network-access')).toBe(false);
        expect(check('notifications')).toBe(false);
    });

    it('denies every device', () => {
        const { onDevice } = setUpPermissions();

        expect(onDevice).toHaveBeenCalled();

        const [deviceHandler] = onDevice.mock.calls[0] as unknown as [() => boolean];
        expect(deviceHandler()).toBe(false);
    });
});
