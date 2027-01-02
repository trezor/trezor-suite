/**
 * Tray icon handler
 */
import { Menu, Tray, nativeImage } from 'electron';
import path from 'path';

import { type Status, type TraySettings } from '@suite/desktop-app-api';
import { DEVICE, type DeviceEvent } from '@trezor/connect';

import { ipcMain } from '../ipcMain';
import { type ModuleInitBackground, mainThreadEmitter } from './module';
import { APP_NAME_BARE } from '../libs/constants';
import { app } from '../typed-electron';

export const SERVICE_NAME = 'tray';

export const initBackground: ModuleInitBackground = ({
    store,
    mainWindowProxy,
    messageSystem,
    logger,
}) => {
    const state = {
        showOnTray: store.getTraySettings().showOnTray,
        bridgeStatus: true,
        devices: 0,
        isDisabledByMessageSystem: messageSystem.getGate().isKillswitchActive,
    };
    let tray: Tray | undefined;
    // Retried only when the user turns the tray on, not on every Bridge or device event.
    let isIconMissing = false;

    const getPlatformIcon = () => {
        switch (process.platform) {
            case 'win32':
                return 'trayWin.ico';
            case 'darwin':
                return 'trayMacTemplate.png';
            default:
                return 'trayLin.png';
        }
    };

    const renderTray = () => {
        // The tray is off by default and a headless boot has no window, so the disabled state would
        // not reach the user at all: it shows the tray without touching the user's preference.
        if (!state.showOnTray && !state.isDisabledByMessageSystem) {
            logger.debug(SERVICE_NAME, 'Destroying tray');
            tray?.destroy();
            tray = undefined;

            return;
        }
        if (!tray) {
            if (isIconMissing) {
                return;
            }
            const icon = nativeImage.createFromPath(
                path.resolve(global.resourcesPath, 'images/favicons/', getPlatformIcon()),
            );
            // An antivirus or a broken install can remove the icon, and Tray throws without one.
            if (icon.isEmpty()) {
                logger.warn(SERVICE_NAME, 'Tray icon could not be loaded, running without tray');
                isIconMissing = true;

                return;
            }
            logger.debug(SERVICE_NAME, 'Creating tray');
            tray = new Tray(icon);
            tray.setToolTip(APP_NAME_BARE);
            // Windows left click to show context menu
            if (process.platform === 'win32') {
                tray.on('click', () => {
                    tray?.popUpContextMenu();
                });
            }
        }
        const contextMenu = Menu.buildFromTemplate([
            // While the message system disabled the app, nothing main serves is running and the
            // bridge must not be toggled back on, so the state is shown without an action.
            state.isDisabledByMessageSystem
                ? {
                      label: '🔴  Trezor Suite is disabled',
                      enabled: false,
                  }
                : {
                      label: state.bridgeStatus
                          ? '🟢  Trezor Bridge is running'
                          : '🔴  Trezor Bridge not running',
                      click: () => mainThreadEmitter.emit('module/bridge/toggle'),
                  },
            // TODO: we can add this back when connect is initialized independently of the Suite app window
            /*{
                label:
                    state.devices > 0
                        ? `🟢  Devices connected: ${state.devices}`
                        : '🔴  No device connected',
            },*/
            {
                type: 'separator',
            },
            {
                label: `Launch ${APP_NAME_BARE}`,
                click: () => mainThreadEmitter.emit('app/show'),
            },
            {
                label: 'Hide icon from tray',
                click: () => {
                    store.setTraySettings({
                        ...store.getTraySettings(),
                        showOnTray: false,
                    });
                    mainWindowProxy
                        .getInstance()
                        ?.webContents.send('tray/settings', store.getTraySettings());
                    state.showOnTray = false;
                    renderTray();
                },
            },
            {
                label: 'Stop Trezor Bridge and Quit',
                click: () => {
                    mainThreadEmitter.emit('app/fully-quit');
                    app.quit();
                },
            },
        ]);
        tray.setContextMenu(contextMenu);
    };

    // Listeners for events that affect state
    mainThreadEmitter.on('module/trezor-connect/device-event', (event: DeviceEvent) => {
        if (event.type === DEVICE.CONNECT) {
            state.devices += 1;
            tray?.displayBalloon({
                iconType: 'info',
                title: APP_NAME_BARE,
                content: `Device ${event.payload.name} connected`,
            });
        } else if (event.type === DEVICE.DISCONNECT && state.devices > 0) {
            state.devices -= 1;
            tray?.displayBalloon({
                iconType: 'info',
                title: APP_NAME_BARE,
                content: `Device ${event.payload.name} disconnected`,
            });
        }
        renderTray();
    });
    messageSystem.subscribe(gate => {
        logger.debug(
            SERVICE_NAME,
            gate.isKillswitchActive
                ? 'Disabled by the message system'
                : 'Enabled by the message system',
        );
        state.isDisabledByMessageSystem = gate.isKillswitchActive;
        renderTray();
    });
    mainThreadEmitter.on('module/bridge/status', (status: Status) => {
        logger.debug(SERVICE_NAME, 'Bridge status ' + status);
        state.bridgeStatus = status.process;
        renderTray();
    });

    ipcMain.handle('tray/change-settings', (_, updatedSettings: TraySettings) => {
        try {
            isIconMissing = false;
            state.showOnTray = updatedSettings.showOnTray;
            renderTray();
            // Without its icon there is no tray, so the setting stays off for the switch to show it.
            if (isIconMissing) {
                state.showOnTray = false;
            }
            store.setTraySettings({
                ...store.getTraySettings(),
                ...updatedSettings,
                showOnTray: state.showOnTray,
            });

            return isIconMissing
                ? { success: false, error: 'Tray icon could not be loaded' }
                : { success: true };
        } catch (error) {
            return { success: false, error };
        }
    });

    ipcMain.handle('tray/get-settings', () => {
        try {
            return { success: true, payload: store.getTraySettings() };
        } catch (error) {
            return { success: false, error };
        }
    });

    return {
        onLoad: () => {
            renderTray();
        },
    };
};
