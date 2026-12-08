# Signing binaries win

The desktop build of Trezor Suite uses [electron-builder](https://github.com/electron-userland/electron-builder) for signing the package and the binaries inside.

In order to be able to sign all the binaries for windows in other operating systems [electron-builder] uses [osslsigncode](https://github.com/mtrojnar/osslsigncode).

## Windows Authenticode signature verification from Linux

The installer `.exe` can be unpacked with `7za x Trezor-Suite-22.2.1-win-x64.exe` on Linux. The `chktrust` is from mono-develop package (Ubuntu LTS, other distros will have it under similar name).

```bash
7za x Trezor-Suite-22.2.1-win-x64.exe
```

After unpacked, test signatures:

```bash
for I in **/*.exe **/*.dll; do echo "---Checking $I"---; chktrust "$I"; done
```

## Windows Authenticode signature verification natively

Basic verification works on Linux, but for best reliability, check Authenticode natively on Windows in Powershell.

Navigate to the Suite installation directory.

Check a single file:

```powershell
Get-AuthenticodeSignature -ErrorAction SilentlyContinue -FilePath ".\Trezor Suite.exe" |
    Select-Object Status,
        @{n='Signer';e={ if ($_.SignerCertificate) { ($_.SignerCertificate.Subject -replace '.*CN=([^,]+).*','$1') } }},
        @{n='TS';e={ [bool]$_.TimeStamperCertificate }},
        @{n='Path';e={ Resolve-Path -Relative $_.Path }} |
    Format-Table -AutoSize -Wrap
```

Check all files recursively:

```powershell
$r = Get-ChildItem -Path . -Recurse -File -Include *.exe,*.dll,*.node -ErrorAction SilentlyContinue |
    Get-AuthenticodeSignature -ErrorAction SilentlyContinue
$r | Sort-Object Status, Path |
    Select-Object Status,
        @{n='Signer';e={ if ($_.SignerCertificate) { ($_.SignerCertificate.Subject -replace '.*CN=([^,]+).*','$1') } }},
        @{n='TS';e={ [bool]$_.TimeStamperCertificate }},
        @{n='Path';e={ Resolve-Path -Relative $_.Path }} |
    Format-Table -AutoSize -Wrap
$r | Group-Object Status | Select-Object Count, Name | Format-Table -AutoSize
```

## CI signing details for windows

Certificate file is with extension: `.pfx`
Env variables for signing: `WIN_CSC_KEY_PASSWORD` `WIN_CSC_LINK`.

## Creating Self-signed .pfx and .cer certificates with OpenSSL

Generate directly the pem:

```bash
openssl req -x509 -days 365 -newkey rsa:2048 -keyout cert.pem -out cert.pem
```

The pem cannot be used with Microsoft products, so we need to convert it to PKCS#12/PFX Format which is what Microsoft uses.

```bash
openssl pkcs12 -export -in cert.pem -inkey cert.pem -out cert.pfx
```

Use like so in the electron-builder `sign-windows` script, providing your own `PATH_TO_CERTIFICATE.pfx` and the pfx password, if used.

```
`java -jar ../desktop-app-main/scripts/jsign-6.0.jar --keystore PATH_TO_CERTIFICATE.pfx --storepass PASSWORD --storetype PKCS12 --tsaurl http://timestamp.digicert.com "${configuration.path}"`
```
