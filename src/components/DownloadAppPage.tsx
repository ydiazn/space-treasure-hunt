import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Gamepad2,
  Globe,
  Laptop,
  Monitor,
  RefreshCw,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DevicePlatform, usePWAInstall } from '../hooks/usePWA';
import { buildApiUrl, getPublicWebOrigin, getRuntimeEnvironmentMode } from '../services/backendConfig';
import { CATALOG_GAMES } from './GamesCatalog';

interface ReleaseArtifactInfo {
  available: boolean;
  source: 'local_file' | 'external_url' | 'pending_build';
  fileName: string;
  downloadUrl: string | null;
  sizeBytes: number | null;
  sha256: string | null;
  expectedLocalPath?: string;
  envVar?: string;
}

interface AppReleaseMetadata {
  appName: string;
  packageId: string;
  version: string;
  versionCode: number;
  minAndroid: string;
  minWindows?: string;
  minMacos?: string;
  minLinux?: string;
  updatedAt: string;
  webUrl: string;
  backendUrl: string;
  releaseNotes: string[];
  android: ReleaseArtifactInfo;
  desktop: {
    windowsUrl: string | null;
    macosUrl: string | null;
    linuxUrl: string | null;
    windows?: {
      setup: ReleaseArtifactInfo;
      portable: ReleaseArtifactInfo;
    };
    macos?: {
      dmg: ReleaseArtifactInfo;
    };
    linux?: {
      appImage: ReleaseArtifactInfo;
      deb: ReleaseArtifactInfo;
      rpm: ReleaseArtifactInfo;
    };
  };
}

type DownloadOSTab = 'android' | 'windows' | 'macos' | 'linux' | 'ios' | 'chromeos';

interface DownloadAppPageProps {
  onBackToCatalog: () => void;
  onLaunchGame?: (sceneKey: string) => void;
}

const PLATFORM_LABELS: Record<DevicePlatform, string> = {
  android: 'Android',
  ios: 'iPhone / iPad (iOS)',
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  chromeos: 'ChromeOS',
  other: 'Navegador Web',
};

function defaultTabForPlatform(platform: DevicePlatform): DownloadOSTab {
  if (platform === 'android') return 'android';
  if (platform === 'macos') return 'macos';
  if (platform === 'linux') return 'linux';
  if (platform === 'ios') return 'ios';
  if (platform === 'chromeos') return 'chromeos';
  return 'windows';
}

function formatFileSize(bytes: number | null | undefined): string | null {
  if (!bytes || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

const ArtifactDownloadRow: React.FC<{
  label: string;
  subtitle: string;
  artifact: ReleaseArtifactInfo | undefined;
  accent?: 'emerald' | 'cyan' | 'sky';
}> = ({ label, subtitle, artifact, accent = 'emerald' }) => {
  const available = Boolean(artifact?.available && artifact.downloadUrl);
  const sizeLabel = formatFileSize(artifact?.sizeBytes);
  const href = artifact?.downloadUrl ? buildApiUrl(artifact.downloadUrl) : null;

  const buttonClass =
    accent === 'emerald'
      ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950'
      : accent === 'cyan'
      ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
      : 'bg-sky-600 hover:bg-sky-500 text-white';

  return (
    <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-extrabold text-white">{label}</div>
          <div className="text-[11px] text-slate-400">{subtitle}</div>
        </div>

        {available && href ? (
          <a
            href={href}
            download={artifact?.fileName}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md transition active:scale-95 shrink-0 ${buttonClass}`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Descargar {sizeLabel ? `(${sizeLabel})` : ''}</span>
          </a>
        ) : (
          <span className="px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-500/35 text-[10.5px] font-bold text-amber-200 shrink-0">
            Listo p/ compilar
          </span>
        )}
      </div>

      {available && artifact?.sha256 && (
        <div className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-[10px] font-mono text-slate-400 break-all">
          <span className="text-emerald-400 font-bold">SHA-256:</span> {artifact.sha256}
        </div>
      )}
    </div>
  );
};

export const DownloadAppPage: React.FC<DownloadAppPageProps> = ({
  onBackToCatalog,
  onLaunchGame,
}) => {
  const { isInstallable, isInstalled, platform, isInIframe, install } = usePWAInstall();
  const runtimeMode = getRuntimeEnvironmentMode();
  const [selectedOS, setSelectedOS] = useState<DownloadOSTab>(() => defaultTabForPlatform(platform));
  const [release, setRelease] = useState<AppReleaseMetadata | null>(null);
  const [loadingRelease, setLoadingRelease] = useState<boolean>(true);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingRelease(true);
    fetch(buildApiUrl('/api/app-release'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AppReleaseMetadata | null) => {
        if (active && data) {
          setRelease(data);
        }
      })
      .catch(() => {
        // Offline or transient error — fall back to static release metadata
      })
      .finally(() => {
        if (active) setLoadingRelease(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const version = release?.version || '1.0.0';
  const packageId = release?.packageId || 'com.arcadehub.app';
  const minAndroid = release?.minAndroid || 'Android 8.0+ (API 26)';
  const minWindows = release?.minWindows || 'Windows 10 / 11 (64-bit)';
  const minMacos = release?.minMacos || 'macOS 11 Big Sur+ (Apple Silicon & Intel)';
  const minLinux = release?.minLinux || 'Ubuntu 20.04+ / Debian / Fedora / Arch (64-bit)';

  const shareDownloadUrl = `${(getPublicWebOrigin() || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')}/descargar`;

  const handleCopyDownloadLink = () => {
    if (!shareDownloadUrl) return;
    navigator.clipboard?.writeText(shareDownloadUrl).catch(() => {});
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2200);
  };

  const handleInstantInstall = async () => {
    const outcome = await install();
    if (outcome === 'accepted') {
      setInstallFeedback('¡Arcade Hub instalado correctamente en este equipo!');
    } else if (outcome === 'unavailable') {
      setInstallFeedback(
        'Usa el icono de instalar en la barra de direcciones de Chrome/Edge o "Añadir al Dock / Pantalla de inicio" en Safari.'
      );
    }
  };

  const isRunningInstalledApp =
    runtimeMode === 'android_apk' ||
    runtimeMode === 'ios_app' ||
    runtimeMode === 'desktop_app' ||
    isInstalled;

  const osTabs: Array<{
    id: DownloadOSTab;
    label: string;
    shortDesc: string;
    icon: React.ReactNode;
    isDetected: boolean;
  }> = [
    {
      id: 'windows',
      label: 'Windows',
      shortDesc: '.exe Setup & Portable',
      icon: <Monitor className="w-4 h-4" />,
      isDetected: platform === 'windows',
    },
    {
      id: 'macos',
      label: 'macOS',
      shortDesc: '.dmg Apple Silicon & Intel',
      icon: <Laptop className="w-4 h-4" />,
      isDetected: platform === 'macos',
    },
    {
      id: 'linux',
      label: 'Linux',
      shortDesc: '.AppImage, .deb y .rpm',
      icon: <Terminal className="w-4 h-4" />,
      isDetected: platform === 'linux',
    },
    {
      id: 'android',
      label: 'Android',
      shortDesc: 'APK instalable',
      icon: <Smartphone className="w-4 h-4" />,
      isDetected: platform === 'android',
    },
    {
      id: 'ios',
      label: 'iPhone / iPad',
      shortDesc: 'App iOS Safari',
      icon: <Tablet className="w-4 h-4" />,
      isDetected: platform === 'ios',
    },
    {
      id: 'chromeos',
      label: 'ChromeOS y más',
      shortDesc: 'Chromebook / SteamOS / Web',
      icon: <Globe className="w-4 h-4" />,
      isDetected: platform === 'chromeos' || platform === 'other',
    },
  ];

  const publishedBinariesCount = [
    release?.android.available,
    release?.desktop.windows?.setup.available,
    release?.desktop.windows?.portable.available,
    release?.desktop.macos?.dmg.available,
    release?.desktop.linux?.appImage.available,
    release?.desktop.linux?.deb.available,
    release?.desktop.linux?.rpm.available,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6 pb-8">
      {/* Top Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400" />
          <span>Volver al Catálogo Web</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
            {platform === 'android' || platform === 'ios' ? (
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            ) : platform === 'linux' ? (
              <Terminal className="w-3.5 h-3.5 text-amber-400" />
            ) : platform === 'macos' ? (
              <Laptop className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <Monitor className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span>Sistema detectado: {PLATFORM_LABELS[platform]}</span>
          </span>
        </div>
      </div>

      {/* Hero Section */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950/55 to-slate-950 border border-cyan-500/35 p-5 sm:p-8 shadow-2xl shadow-cyan-950/30 relative overflow-hidden space-y-6">
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-10">
          {/* App Identity & Copy */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-4">
              <img
                src="/pwa-512x512.png"
                alt="Icono de Arcade Hub"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-cyan-400/50 shadow-lg shadow-cyan-950/70 shrink-0 bg-slate-950"
              />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                  Web + Escritorio + Móvil
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
                  Descargar Arcade Hub
                </h1>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  v{version} · {packageId} · Windows, macOS, Linux, Android y Web
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              Usa Arcade Hub directamente en el navegador sin instalar nada o descarga la aplicación
              nativa para <strong className="text-white">Linux, macOS, Windows, Android y más</strong>.
              Todas las plataformas se conectan al{' '}
              <strong className="text-white">mismo backend y sistema de cuentas</strong>, compartiendo
              progreso, logros y partidas multijugador cruzadas.
            </p>

            {/* Quick Facts Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Juegos
                </div>
                <div className="text-base font-extrabold text-white mt-0.5">
                  {CATALOG_GAMES.length} incluidos
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Sistemas
                </div>
                <div className="text-base font-extrabold text-cyan-300 mt-0.5">
                  6 plataformas
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Backend
                </div>
                <div className="text-base font-extrabold text-emerald-300 mt-0.5">
                  Unificado
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Paquetes
                </div>
                <div className="text-base font-extrabold text-amber-300 mt-0.5">
                  {loadingRelease
                    ? '...'
                    : publishedBinariesCount > 0
                    ? `${publishedBinariesCount} activos`
                    : 'Listo p/ build'}
                </div>
              </div>
            </div>

            {isRunningInstalledApp && (
              <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 p-3 flex items-center gap-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Ya estás ejecutando <strong>Arcade Hub</strong> como aplicación instalada en este
                  dispositivo.
                </span>
              </div>
            )}
          </div>

          {/* Right Panel: Selected OS Download Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-slate-950/92 border border-slate-800 p-4 sm:p-5 space-y-4 shadow-xl">
              {/* OS Selector Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {osTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedOS(tab.id)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                      selectedOS === tab.id
                        ? 'bg-cyan-600/20 border-cyan-400 text-white shadow-md shadow-cyan-950/50'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <span
                      className={`shrink-0 ${
                        selectedOS === tab.id ? 'text-cyan-300' : 'text-slate-400'
                      }`}
                    >
                      {tab.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold flex items-center gap-1.5 truncate">
                        <span>{tab.label}</span>
                        {tab.isDetected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" title="Tu sistema actual" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{tab.shortDesc}</div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Active OS Download Content */}
              <div className="space-y-3 pt-1">
                {selectedOS === 'linux' && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-white">
                          Arcade Hub para Linux (Escritorio)
                        </h2>
                        <p className="text-[11px] text-slate-400">{minLinux}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[10px] font-bold text-amber-200">
                        Electron Nativo
                      </span>
                    </div>

                    <ArtifactDownloadRow
                      label="AppImage Universal (.AppImage)"
                      subtitle="Funciona en Ubuntu, Fedora, Arch, Mint, Pop!_OS, SteamOS y más sin instalar"
                      artifact={release?.desktop.linux?.appImage}
                      accent="emerald"
                    />
                    <ArtifactDownloadRow
                      label="Paquete Debian / Ubuntu (.deb)"
                      subtitle="Instalación integrada con icono en el menú (Ubuntu, Debian, Mint, Elementary)"
                      artifact={release?.desktop.linux?.deb}
                      accent="cyan"
                    />
                    <ArtifactDownloadRow
                      label="Paquete Fedora / RHEL (.rpm)"
                      subtitle="Instalación nativa para Fedora, openSUSE, Rocky, AlmaLinux y CentOS"
                      artifact={release?.desktop.linux?.rpm}
                      accent="sky"
                    />

                    <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 text-[11px] text-slate-300 space-y-1">
                      <p className="font-bold text-slate-200">Ejecución rápida en Linux:</p>
                      <p className="font-mono text-[10.5px] text-cyan-300 break-all">
                        chmod +x ArcadeHub-Linux.AppImage && ./ArcadeHub-Linux.AppImage
                      </p>
                      <p className="font-mono text-[10.5px] text-slate-400 break-all">
                        sudo apt install ./ArcadeHub-Linux.deb &nbsp;|&nbsp; sudo dnf install ./ArcadeHub-Linux.rpm
                      </p>
                    </div>
                  </>
                )}

                {selectedOS === 'macos' && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-white">
                          Arcade Hub para macOS (Universal)
                        </h2>
                        <p className="text-[11px] text-slate-400">{minMacos}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/35 text-[10px] font-bold text-cyan-200">
                        M1–M4 + Intel
                      </span>
                    </div>

                    <ArtifactDownloadRow
                      label="Imagen de disco macOS (.dmg Universal)"
                      subtitle="Compatible con Apple Silicon (M1, M2, M3, M4) y Mac Intel en un solo instalador"
                      artifact={release?.desktop.macos?.dmg}
                      accent="emerald"
                    />

                    <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 text-[11px] text-slate-300 space-y-1.5 leading-relaxed">
                      <p className="font-bold text-slate-200">Instalación en macOS:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Abre <code className="text-cyan-300">ArcadeHub-macOS.dmg</code> y arrastra <strong>Arcade Hub</strong> a la carpeta <strong>Aplicaciones</strong>.</li>
                        <li>También puedes instalarla al instante desde <strong>Safari → Archivo → Añadir al Dock</strong>.</li>
                      </ol>
                    </div>
                  </>
                )}

                {selectedOS === 'windows' && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-white">
                          Arcade Hub para Windows
                        </h2>
                        <p className="text-[11px] text-slate-400">{minWindows}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-400/35 text-[10px] font-bold text-blue-200">
                        64-bit Nativo
                      </span>
                    </div>

                    <ArtifactDownloadRow
                      label="Instalador Windows (.exe Setup)"
                      subtitle="Crea acceso directo en Escritorio y Menú Inicio con ventana dedicada"
                      artifact={release?.desktop.windows?.setup}
                      accent="emerald"
                    />
                    <ArtifactDownloadRow
                      label="Versión Portable (.exe)"
                      subtitle="Ejecuta Arcade Hub desde USB o cualquier carpeta sin permisos de administrador"
                      artifact={release?.desktop.windows?.portable}
                      accent="cyan"
                    />
                  </>
                )}

                {selectedOS === 'android' && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-white">
                          Arcade Hub para Android (APK)
                        </h2>
                        <p className="text-[11px] text-slate-400">
                          {minAndroid} · Paquete {packageId}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-200">
                        Capacitor APK
                      </span>
                    </div>

                    <ArtifactDownloadRow
                      label="Instalador Android oficial (.apk)"
                      subtitle="Icono nativo, pantalla de inicio oscura, controles táctiles y cuenta sincronizada"
                      artifact={release?.android}
                      accent="emerald"
                    />
                  </>
                )}

                {selectedOS === 'ios' && (
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 text-xs text-slate-300 space-y-2 leading-relaxed">
                    <p className="font-extrabold text-white text-sm flex items-center gap-2">
                      <Tablet className="w-4 h-4 text-cyan-400" />
                      <span>Arcade Hub en iPhone y iPad (iOS / iPadOS)</span>
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5">
                      <li>
                        Abre Arcade Hub en <strong className="text-white">Safari</strong> y toca{' '}
                        <strong className="text-white inline-flex items-center gap-1">
                          <Share className="w-3.5 h-3.5 text-cyan-300" /> Compartir
                        </strong>
                        .
                      </li>
                      <li>
                        Selecciona <strong className="text-white">Añadir a pantalla de inicio</strong> y pulsa <strong className="text-white">Añadir</strong>.
                      </li>
                      <li>
                        Inicia sesión en tu cuenta sincronizada para compartir tus partidas con PC, Mac, Linux y Android.
                      </li>
                    </ol>
                  </div>
                )}

                {selectedOS === 'chromeos' && (
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 text-xs text-slate-300 space-y-2.5 leading-relaxed">
                    <p className="font-extrabold text-white text-sm flex items-center gap-2">
                      <Globe className="w-4 h-4 text-cyan-400" />
                      <span>ChromeOS, Steam Deck (SteamOS), BSD y otros sistemas</span>
                    </p>
                    <ul className="list-disc list-inside space-y-1.5">
                      <li>
                        <strong className="text-white">ChromeOS (Chromebook):</strong> instala la App directamente desde la barra de direcciones de Chrome o ejecuta el <strong className="text-white">APK de Android</strong>.
                      </li>
                      <li>
                        <strong className="text-white">Steam Deck / SteamOS:</strong> usa el paquete <strong className="text-white">Linux .AppImage</strong> en modo Escritorio y agrégalo a Steam como juego no-Steam.
                      </li>
                      <li>
                        <strong className="text-white">FreeBSD / cualquier navegador moderno:</strong> accede con rendimiento completo desde la versión Web sin descargas.
                      </li>
                    </ul>
                  </div>
                )}

                {/* Instant App Install / Browser Open fallback for immediate use */}
                {selectedOS !== 'ios' && !isRunningInstalledApp && (
                  <>
                    {isInstallable ? (
                      <button
                        type="button"
                        onClick={handleInstantInstall}
                        className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/60 cursor-pointer transition"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Instalar App directa en {PLATFORM_LABELS[platform]} ahora</span>
                      </button>
                    ) : isInIframe ? (
                      <a
                        href={shareDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center justify-center gap-2 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>Abrir /descargar en pestaña independiente</span>
                      </a>
                    ) : null}
                  </>
                )}

                {installFeedback && (
                  <p className="text-[11px] text-cyan-200 bg-cyan-950/40 border border-cyan-500/35 rounded-lg px-3 py-2">
                    {installFeedback}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onBackToCatalog}
                    className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>Jugar en la Web</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyDownloadLink}
                    className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    {copiedUrl ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    )}
                    <span>{copiedUrl ? 'Enlace copiado' : 'Copiar enlace'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Platform Architecture Matrix */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-slate-900/85 border border-blue-500/30 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-400/40 text-blue-300">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Versión Web Universal</h3>
              <p className="text-[11px] text-blue-300">Sin instalar nada · Cualquier navegador</p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Juega al instante desde Chrome, Firefox, Edge o Safari en cualquier sistema operativo sin descargas.
          </p>
          {onLaunchGame && (
            <button
              type="button"
              onClick={() => onLaunchGame('FutbolProScene')}
              className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-400/40 text-blue-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Jugar ahora en navegador</span>
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-slate-900/85 border border-cyan-500/30 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Escritorio: Linux, macOS y Windows</h3>
              <p className="text-[11px] text-cyan-300">App nativa con Electron</p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Ventana independiente con icono propio, atajos de teclado completos, juego sin conexión local y cuenta sincronizada con el servidor.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900/85 border border-emerald-500/30 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Móvil: Android APK e iOS</h3>
              <p className="text-[11px] text-emerald-300">App nativa con Capacitor + Safari App</p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Pantalla de inicio dedicada, controles táctiles responsivos, pantalla completa y salas online cruzadas con jugadores de PC y Mac.
          </p>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="space-y-3">
        <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Una sola plataforma, todos tus dispositivos</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[
            {
              icon: <Cloud className="w-4 h-4 text-cyan-400" />,
              title: 'Progreso y cuenta unificados',
              desc: 'Empieza una carrera en Fútbol Pro en Linux, macOS o Windows y continúala en Android APK o en la Web con la misma cuenta.',
            },
            {
              icon: <Wifi className="w-4 h-4 text-emerald-400" />,
              title: 'Multijugador Cross-Platform',
              desc: 'Juega en tiempo real entre navegador Web, Linux, macOS, Windows y Android usando el mismo código de sala.',
            },
            {
              icon: <Gamepad2 className="w-4 h-4 text-amber-400" />,
              title: `${CATALOG_GAMES.length} juegos sin duplicar lógica`,
              desc: 'Un único código base alimenta la Web, los instaladores de escritorio y el APK Android manteniendo idéntica jugabilidad.',
            },
            {
              icon: <WifiOff className="w-4 h-4 text-violet-400" />,
              title: 'Funciona sin conexión',
              desc: 'Las apps nativas de escritorio y Android incluyen el paquete de juegos para jugar partidas individuales sin Internet.',
            },
            {
              icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
              title: 'Verificación SHA-256 real',
              desc: 'Cada binario publicado expone su tamaño real y firma SHA-256 para garantizar descargas íntegras y seguras.',
            },
            {
              icon: <RefreshCw className="w-4 h-4 text-sky-400" />,
              title: 'Actualizaciones independientes',
              desc: 'Publicar nuevas versiones para Linux, macOS, Windows o Android nunca interrumpe la plataforma Web.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-2"
            >
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 shrink-0">
                  {feat.icon}
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-white">{feat.title}</h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Release Notes */}
      <section className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-white">Notas de versión · v{version}</h3>
          <span className="text-[11px] font-mono text-slate-400">
            {release?.updatedAt || 'Actual'}
          </span>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300 leading-relaxed">
          {(release?.releaseNotes?.length
            ? release.releaseNotes
            : [
                'Instaladores nativos para Windows (.exe), macOS (.dmg universal), Linux (.AppImage, .deb, .rpm) y Android (.apk).',
                'Cuenta y partidas sincronizadas en el mismo backend que la versión web.',
                'Multijugador online multiplataforma en tiempo real.',
                'Soporte offline para juegos locales y actualizaciones independientes.',
              ]
          ).map((note, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
