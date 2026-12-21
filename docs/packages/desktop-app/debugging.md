# Suite Desktop debugging

## Debugging main process (Chrome dev tools)

[Source](https://www.electronjs.org/docs/latest/tutorial/debugging-main-process)

Open chrome and go to `chrome://inspect`

In "Devices" tab make sure that "Discover network targets" is enabled and "localhost:5858" is added (use Configure button)

## dev mode

modify suite-app/desktop-app/package.json

```
"dev:run": "electron ."
// to
"dev:run": "electron --inspect=5858 ."
```

## Codesigned builds

Codesigned builds refuse to start with Chromium switches that are deemed unsafe, such as:
`--remote-debugging-port`, `--remote-debugging-pipe`, `--inspect`, `--ignore-certificate-errors` or `--log-net-log`.
See `UNSAFE_SWITCHES` in `suite-app/desktop-app-main/src/libs/unsafe-switches.ts` for the full list.
Use a build that is not codesigned to debug.

## Debugging build

#### Linux

`./Trezor-Suite-22.7.2.AppImage --log-level=debug`

#### MacOS

`./Trezor\ Suite.app/Contents/MacOS/Trezor\ Suite --log-level=debug`

#### NixOS

`appimage-run ./Trezor-Suite.AppImage --log-level=debug`

#### Windows

`"C:\Users\[user-name]\AppData\Local\Programs\Trezor Suite\Trezor Suite.exe" --log-level=debug`
