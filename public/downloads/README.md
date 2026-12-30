# Descargas nativas multiplataforma de Arcade Hub

Coloca aquí los binarios compilados con estos nombres exactos (o configura sus URLs externas mediante variables de entorno / `release-config.json`):

| Sistema operativo | Archivo local en `public/downloads/` | Variable de entorno alternativa |
| --- | --- | --- |
| Android (APK) | `arcade-hub-android.apk` | `ANDROID_APK_URL` |
| Windows (Instalador) | `arcade-hub-windows.exe` | `WINDOWS_EXE_URL` |
| Windows (Portable) | `arcade-hub-windows-portable.exe` | `WINDOWS_PORTABLE_URL` |
| macOS (Universal .dmg) | `arcade-hub-macos.dmg` | `MACOS_DMG_URL` |
| Linux (AppImage universal) | `arcade-hub-linux.AppImage` | `LINUX_APPIMAGE_URL` |
| Linux (Ubuntu / Debian .deb) | `arcade-hub-linux.deb` | `LINUX_DEB_URL` |
| Linux (Fedora / RHEL .rpm) | `arcade-hub-linux.rpm` | `LINUX_RPM_URL` |

El servidor valida automáticamente cada binario existente, calcula su tamaño y hash SHA-256 y activa los enlaces de descarga en `/api/app-release` y `/descargar`.
