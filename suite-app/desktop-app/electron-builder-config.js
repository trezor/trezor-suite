const schemes = require('./uriSchemes.json');
const { suiteVersion } = require('../../packages/suite/package.json');

const isCodesignBuild = process.env.IS_CODESIGN_BUILD === 'true';

const commonFiles = [
    // defaults are https://www.electron.build/configuration#files
    'build/**/*', // Electron renderer process
    'dist/**/*.{js,wasm}', // Electron main+preload process
    '!**/*.{md,js.map}', // exclude files unnecessary for runtime
    'build/release-notes.md', // this one is dynamically loaded in runtime
    '!build/static/**/{favicon,icons,bin,browsers}', // copied as extraResources instead, some are platform-specific
    // usb-legacy is usb@2.17.0, which ships the whole libusb source tree next to its prebuilds.
    '!node_modules/usb-legacy/**/{libusb,libusb_config,src}', // exclude files unnecessary for runtime
    // node-hid ships the hidapi source tree next to its prebuilds.
    '!node_modules/node-hid/**/{hidapi,src}',
    '!node_modules/@trezor/**', // no @trezor package is a runtime dependency of this app; webpack bundles them.
];

// These libs ship .node prebuilds for every platform & architecture → keep only those that the target loads.
// `${arch}` is the Electron arch, equal to the Node arch for x64 and arm64, the only archs we build.
// The patterns depend on the target, so each platform section defines the complete `files` and there is no
// top-level `files`: platform `files` strings become the main app matcher, and if they held only these
// exclusions, electron-builder would add `**/*` to it and package the whole app directory.
const getFiles = ({ nodeHid, usbLegacy }) => [
    ...commonFiles,
    `!node_modules/node-hid/prebuilds/!(${nodeHid.join('|')})/**`,
    `!node_modules/usb-legacy/prebuilds/!(${usbLegacy})/**`,
];

// to be able to use patterns like ${author} and ${arch}
module.exports = {
    // distinguish between dev and prod builds
    appId: `io.trezor.TrezorSuite${isCodesignBuild ? '' : '.dev'}`,
    extraMetadata: {
        version: suiteVersion,
        // Distinguishes dev and prod builds so a different userDataDir is used.
        // This is the on-disk identity of existing installations, so it keeps the
        // original package name and must not follow package renames.
        name: `@trezor/suite-desktop${isCodesignBuild ? '' : '-dev'}`,
    },
    productName: 'Trezor Suite',
    copyright: 'Copyright © ${author}',
    asar: {
        unpack: ['**/*.node'],
    },
    directories: {
        output: 'build-electron',
    },
    nativeModules: {
        npmRebuild: false,
    },
    extraResources: [
        {
            from: 'build/static/images/desktop/512x512.png',
            to: 'images/desktop/512x512.png',
        },
        {
            from: 'build/static/images/favicons',
            to: 'images/favicons',
        },
        {
            from: 'build/static/bin/firmware',
            to: 'bin/firmware',
        },
        {
            from: 'build/static/bin/devkit',
            to: 'bin/devkit',
        },
    ],
    protocols: {
        name: 'Trezor Suite',
        schemes,
    },
    publish: {
        provider: 'generic',
        url: 'https://data.trezor.io/suite/releases/desktop/latest',
    },
    dmg: {
        sign: false,
        contents: [
            {
                x: 410,
                y: 150,
                type: 'link',
                path: '/Applications',
            },
            {
                x: 130,
                y: 150,
                type: 'file',
            },
        ],
        background: 'build/static/images/desktop/background.tiff',
    },
    nsis: {
        oneClick: false,
    },
    mac: {
        sign: {
            identity: isCodesignBuild ? undefined : '-',
            entitlements: 'entitlements.mac.inherit.plist',
            entitlementsInherit: 'entitlements.mac.inherit.plist',
            hardenedRuntime: isCodesignBuild,
        },
        files: [
            'entitlements.mac.inherit.plist',
            ...getFiles({
                nodeHid: ['HID-darwin-${arch}'],
                usbLegacy: 'darwin-x64+arm64',
            }),
        ],
        extraResources: [
            {
                // macOS 26+ reads the Dock icon from this catalog. The legacy icns has no
                // dark appearance, so Dark Mode otherwise draws a black lock on a black tile.
                from: 'mac-icon/Assets.car',
                to: 'Assets.car',
            },
            {
                from: 'build/static/bin/tor/mac-${arch}',
                to: 'bin/tor',
            },
            {
                from: 'build/static/bin/coinjoin/mac-${arch}',
                to: 'bin/coinjoin',
            },
            {
                from: 'build/static/bin/bluetooth/mac-${arch}',
                to: 'bin/bluetooth',
            },
        ],
        icon: 'build/static/images/desktop/512x512.icns',
        artifactName: 'Trezor-Suite-${version}-mac-${arch}.${ext}',
        darkModeSupport: true,
        extendInfo: {
            CFBundleIconName: 'Icon',
            NSBluetoothAlwaysUsageDescription:
                'Allow Trezor Suite to use Bluetooth to securely connect and communicate with your Trezor device.',
            // Delete those keys from Info.plist, Electron adds them by default but Trezor Suite does not need these permissions
            NSMicrophoneUsageDescription: undefined,
            // Replace default "This app needs access to the camera" message with our own
            NSCameraUsageDescription:
                'Allow Trezor Suite to access the camera to scan QR codes? Or enter the address manually.',
        },
        target: ['dmg', 'zip'],
    },
    win: {
        extraResources: [
            {
                from: 'build/static/bin/tor/win-${arch}',
                to: 'bin/tor',
            },
            {
                from: 'build/static/bin/coinjoin/win-${arch}',
                to: 'bin/coinjoin',
            },
            {
                // A directory with a filter, not a single-file mapping: electron-builder copies single files
                // without the transformer which signs them.
                from: 'build/static/bin',
                to: 'bin',
                filter: ['win_hello.node'],
            },
            {
                from: 'build/static/bin/bluetooth/win-${arch}',
                to: 'bin/bluetooth',
            },
        ],
        icon: 'build/static/images/desktop/512x512.png',
        artifactName: 'Trezor-Suite-${version}-win-${arch}.${ext}',
        target: ['nsis'],
        files: getFiles({
            nodeHid: ['HID-win32-${arch}'],
            usbLegacy: 'win32-${arch}',
        }),
        // Not just exe, but all binaries have to be signed, because Smart App Control blocks all unsigned PE images.
        signExts: ['.exe', '.dll', '.node'],
        sign: {
            type: 'signtool',
            publisherName: ['SatoshiLabs, s.r.o.', 'Trezor Company s.r.o.'],
            // TODO #14482: when Electron-main is migrated to ESM, and we declare whole desktop-app package as ESM, rename .mjs files to .js
            sign: '../desktop-app-main/scripts/sign-windows.mjs',
        },
    },
    linux: {
        extraResources: [
            {
                from: 'build/static/bin/tor/linux-${arch}',
                to: 'bin/tor',
            },
            {
                from: 'build/static/bin/udev',
                to: 'bin/udev',
            },
            {
                from: 'build/static/bin/coinjoin/linux-${arch}',
                to: 'bin/coinjoin',
            },
            {
                from: 'build/static/bin/bluetooth/linux-${arch}',
                to: 'bin/bluetooth',
            },
        ],
        icon: 'build/static/images/desktop/512x512.png',
        artifactName: 'Trezor-Suite-${version}-linux-${arch}.${ext}',
        // node-hid loads HID_hidraw on Linux; musl prebuilds load only on Alpine, which Electron does not support.
        files: getFiles({
            nodeHid: ['HID-linux-${arch}', 'HID_hidraw-linux-${arch}'],
            usbLegacy: 'linux-${arch}',
        }),
        executableName: 'trezor-suite',
        category: 'Utility',
        target: ['AppImage'],
    },
    appImage: {
        // Electron-builder 27 changed the default from gzip to zstd. Let's pin zstd explicitly, to keep flathub
        // repackaging stable. Also, zstd is better – smaller file, faster startup.
        compression: 'zstd',
    },
    // TODO #14482: when Electron-main is migrated to ESM, and we declare whole desktop-app package as ESM, rename .mjs files to .js
    afterPack: '../desktop-app-main/scripts/setElectronFuses.mjs',
    afterSign: '../desktop-app-main/scripts/notarize.mjs',
};
