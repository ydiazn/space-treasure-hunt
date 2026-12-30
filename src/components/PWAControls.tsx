import React, { Component, ErrorInfo, ReactNode, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Monitor,
  RefreshCw,
  Share,
  Smartphone,
  Tablet,
  WifiOff,
  X,
} from 'lucide-react';
import {
  DevicePlatform,
  useOnlineStatus,
  usePWAInstall,
  usePWAUpdate,
} from '../hooks/usePWA';
import { getRuntimeEnvironmentMode } from '../services/backendConfig';

type InstallGuideTab = 'android' | 'windows' | 'ios' | 'macos' | 'native';

function platformToGuideTab(platform: DevicePlatform): InstallGuideTab {
  if (platform === 'android') return 'android';
  if (platform === 'ios') return 'ios';
  if (platform === 'macos') return 'macos';
  return 'windows';
}

const MultiDeviceInstallModal: React.FC<{
  open: boolean;
  initialTab: InstallGuideTab;
  isInIframe: boolean;
  onClose: () => void;
}> = ({ open, initialTab, isInIframe, onClose }) => {
  const [activeGuide, setActiveGuide] = useState<InstallGuideTab>(initialTab);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyLink = () => {
    if (!appUrl) return;
    navigator.clipboard?.writeText(appUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Instalar Arcade Hub como App</h3>
              <p className="text-[11px] text-slate-400">
                App instalable directa + empaquetado nativo APK / EXE / DMG
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Cerrar guía de instalación"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Device Tabs */}
        <div className="grid grid-cols-5 gap-1">
          {(
            [
              { id: 'android', label: 'Android', icon: <Smartphone className="w-3.5 h-3.5" /> },
              { id: 'windows', label: 'Windows', icon: <Monitor className="w-3.5 h-3.5" /> },
              { id: 'ios', label: 'iPhone', icon: <Tablet className="w-3.5 h-3.5" /> },
              { id: 'macos', label: 'macOS', icon: <Laptop className="w-3.5 h-3.5" /> },
              { id: 'native', label: 'APK/EXE', icon: <Download className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveGuide(tab.id)}
              className={`py-2 px-1 rounded-xl border text-[10.5px] font-bold flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                activeGuide === tab.id
                  ? 'bg-cyan-600/25 border-cyan-400 text-cyan-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Platform-specific Steps */}
        <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 text-xs text-slate-300 space-y-2 leading-relaxed">
          {activeGuide === 'android' && (
            <ol className="list-decimal list-inside space-y-1.5">
              <li>
                Abre Arcade Hub en <strong className="text-white">Google Chrome</strong> o{' '}
                <strong className="text-white">Edge</strong>.
              </li>
              <li>
                Toca el menú <strong className="text-white">⋮</strong> en la esquina superior derecha.
              </li>
              <li>
                Selecciona <strong className="text-white">Instalar aplicación</strong> y confirma para
                tener el icono de Arcade Hub en tu pantalla de inicio.
              </li>
            </ol>
          )}
          {activeGuide === 'windows' && (
            <ol className="list-decimal list-inside space-y-1.5">
              <li>
                Abre Arcade Hub en <strong className="text-white">Chrome</strong> o{' '}
                <strong className="text-white">Microsoft Edge</strong>.
              </li>
              <li>
                Haz clic en el icono de <strong className="text-white">Instalar app</strong> al final
                de la barra de direcciones (o menú <strong className="text-white">⋮ → Guardar y compartir → Instalar</strong>).
              </li>
              <li>
                Pulsa <strong className="text-white">Instalar</strong> para abrirlo en ventana propia
                sin interfaz del navegador.
              </li>
            </ol>
          )}
          {activeGuide === 'ios' && (
            <ol className="list-decimal list-inside space-y-1.5">
              <li>
                Abre Arcade Hub en <strong className="text-white">Safari</strong> y pulsa{' '}
                <strong className="text-white inline-flex items-center gap-1">
                  <Share className="w-3.5 h-3.5 text-cyan-300" /> Compartir
                </strong>
                .
              </li>
              <li>
                Desliza hacia abajo y selecciona{' '}
                <strong className="text-white">Añadir a pantalla de inicio</strong>.
              </li>
              <li>
                Pulsa <strong className="text-white">Añadir</strong> para lanzar Arcade Hub a pantalla
                completa.
              </li>
            </ol>
          )}
          {activeGuide === 'macos' && (
            <ol className="list-decimal list-inside space-y-1.5">
              <li>
                En <strong className="text-white">Safari</strong>: ve a{' '}
                <strong className="text-white">Archivo → Añadir al Dock</strong>.
              </li>
              <li>
                En <strong className="text-white">Chrome / Edge</strong>: haz clic en el icono de{' '}
                <strong className="text-white">Instalar</strong> en la barra de direcciones.
              </li>
              <li>
                Ábrelo desde el Dock o Launchpad como una aplicación independiente.
              </li>
            </ol>
          )}
          {activeGuide === 'native' && (
            <div className="space-y-2">
              <p className="text-cyan-200 font-bold">
                Empaquetado nativo listo (ID: com.arcadehub.app)
              </p>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>
                  <strong className="text-white">Android (.apk / Play Store .aab):</strong> configurado
                  con <code className="text-cyan-300">capacitor.config.json</code>.
                </li>
                <li>
                  <strong className="text-white">Windows (.exe) y macOS (.dmg):</strong> configurado con{' '}
                  <code className="text-cyan-300">electron/main.cjs</code> y{' '}
                  <code className="text-cyan-300">electron-builder.json</code>.
                </li>
                <li>
                  <strong className="text-white">Compilación automática en la nube:</strong> sube el
                  proyecto a GitHub y ejecuta el workflow{' '}
                  <code className="text-cyan-300">Build Native Apps</code> para descargar el{' '}
                  <strong className="text-white">.apk</strong>, <strong className="text-white">.exe</strong>{' '}
                  y <strong className="text-white">.dmg</strong> listos para distribuir.
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* Helpful direct-tab action when running inside an embedded preview iframe */}
        {isInIframe && appUrl && (
          <div className="rounded-xl bg-cyan-950/40 border border-cyan-500/35 p-3 space-y-2 text-[11px] text-cyan-100">
            <p className="leading-relaxed">
              Estás viendo la vista previa incrustada. Para activar la descarga directa con 1 clic,
              abre la app en una pestaña independiente del navegador:
            </p>
            <div className="flex items-center gap-2">
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-center gap-1.5 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir en navegador</span>
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Copiado' : 'Copiar link'}</span>
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer transition"
        >
          Entendido
        </button>
      </div>
    </div>
  );
};

export const PWACatalogInstallBanner: React.FC<{ onOpenDownloadPage?: () => void }> = ({
  onOpenDownloadPage,
}) => {
  const { isInstallable, isInstalled, platform, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const runtimeMode = getRuntimeEnvironmentMode();

  const handleDirectInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        if (onOpenDownloadPage) onOpenDownloadPage();
        else setShowGuide(true);
      }
      return;
    }
    if (onOpenDownloadPage) {
      onOpenDownloadPage();
    } else {
      setShowGuide(true);
    }
  };

  if (runtimeMode === 'android_apk' || runtimeMode === 'ios_app' || runtimeMode === 'desktop_app' || isInstalled) {
    return (
      <div className="rounded-2xl bg-emerald-950/35 border border-emerald-500/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-emerald-200">
              {runtimeMode === 'android_apk'
                ? 'Arcade Hub Android App activa · Conectada al servidor compartido'
                : 'Arcade Hub instalado en este dispositivo'}
            </p>
            <p className="text-[11px] text-emerald-300/80">
              Misma cuenta, partidas sincronizadas y acceso sin conexión para tus juegos locales.
            </p>
          </div>
        </div>
        {onOpenDownloadPage && (
          <button
            type="button"
            onClick={onOpenDownloadPage}
            className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-emerald-500/35 text-[11px] font-bold text-emerald-200 cursor-pointer transition shrink-0"
          >
            Info y versión
          </button>
        )}
      </div>
    );
  }

  const deviceTag =
    platform === 'android'
      ? 'Android · APK'
      : platform === 'ios'
      ? 'iPhone / iPad'
      : platform === 'windows'
      ? 'Windows · .exe'
      : platform === 'macos'
      ? 'macOS · .dmg'
      : platform === 'linux'
      ? 'Linux · AppImage / .deb / .rpm'
      : platform === 'chromeos'
      ? 'ChromeOS · App directa'
      : 'Windows, macOS, Linux y Android';

  return (
    <>
      <div className="rounded-2xl bg-gradient-to-r from-cyan-950/65 via-slate-900 to-emerald-950/55 border border-cyan-500/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-cyan-950/30">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <img
            src="/pwa-192x192.png"
            alt="Arcade Hub App"
            className="w-12 h-12 rounded-2xl border border-cyan-400/50 shadow-inner shrink-0 bg-slate-950"
          />
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                Descarga Arcade Hub para tu equipo o juega en la Web
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-200">
                {deviceTag}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              Disponible para Linux (.AppImage, .deb, .rpm), macOS (.dmg), Windows (.exe), Android
              (APK), iOS y ChromeOS. Comparte la misma cuenta, partidas y multijugador con la Web.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenDownloadPage ? (
            <button
              type="button"
              onClick={onOpenDownloadPage}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar aplicación</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDirectInstallClick}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/60 border border-cyan-300/50 transition active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar aplicación</span>
            </button>
          )}

          {isInstallable && onOpenDownloadPage && (
            <button
              type="button"
              onClick={handleDirectInstallClick}
              className="px-3.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-cyan-500/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Instalar ahora</span>
            </button>
          )}
        </div>
      </div>

      <MultiDeviceInstallModal
        open={showGuide}
        initialTab={platformToGuideTab(platform)}
        isInIframe={isInIframe}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
};

interface PWAInstallButtonProps {
  variant?: 'header' | 'drawer';
  compact?: boolean;
  onInstalledOrAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  compact = false,
  onInstalledOrAction,
}) => {
  const { isInstallable, isInstalled, isIOS, platform, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    const handleClick = async () => {
      await install();
      onInstalledOrAction?.();
    };

    if (variant === 'drawer') {
      return (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:brightness-110 border border-cyan-400/50 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer col-span-2 shadow-lg shadow-cyan-950/60"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Instalar aplicación</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleClick}
        className={`rounded-xl bg-gradient-to-r from-cyan-600/90 to-blue-600/90 hover:brightness-110 text-xs font-bold text-white border border-cyan-400/50 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm shadow-cyan-950/50 ${
          compact ? 'px-2.5 min-h-[40px]' : 'px-3 py-1.5'
        }`}
        title="Instalar Arcade Hub como aplicación independiente"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? 'text-[11px]' : 'hidden sm:inline'}>
          {compact ? 'Instalar' : 'Instalar aplicación'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'drawer' ? (
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-400/45 text-cyan-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer col-span-2"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>Instalar aplicación en iOS</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className={`rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-xs font-semibold text-cyan-200 border border-cyan-500/40 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              compact ? 'px-2.5 min-h-[40px]' : 'px-3 py-1.5'
            }`}
            title="Cómo instalar Arcade Hub en iPhone o iPad"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span className={compact ? 'text-[11px]' : 'hidden sm:inline'}>Instalar app</span>
          </button>
        )}

        <MultiDeviceInstallModal
          open={showGuide}
          initialTab={platformToGuideTab(platform)}
          isInIframe={isInIframe}
          onClose={() => setShowGuide(false)}
        />
      </>
    );
  }

  return null;
};

export const PWAStatusBanners: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { needRefresh, offlineReady, updateApp, dismissUpdate, dismissOfflineReady } =
    usePWAUpdate();

  return (
    <>
      {/* Update Available Prompt (preserves user saves & clears outdated SW caches) */}
      {needRefresh && (
        <div className="fixed bottom-4 right-4 z-[65] max-w-sm rounded-2xl bg-slate-900/95 border border-cyan-400/50 p-3.5 shadow-2xl shadow-black/70 text-slate-100 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300 shrink-0 mt-0.5">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <p className="text-xs font-extrabold text-white">Nueva versión de Arcade Hub</p>
              <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                Actualiza para obtener las últimas mejoras. Tus partidas guardadas y logros se
                conservan.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={updateApp}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-extrabold cursor-pointer transition"
              >
                Actualizar ahora
              </button>
              <button
                type="button"
                onClick={dismissUpdate}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer transition"
              >
                Más tarde
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline Mode Indicator */}
      {!isOnline && (
        <div className="fixed bottom-3 left-3 z-[60] flex items-center gap-2 rounded-xl bg-amber-950/92 border border-amber-400/50 px-3 py-1.5 text-[11px] font-bold text-amber-200 shadow-xl pointer-events-none">
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Modo sin conexión · Juegos locales activos</span>
        </div>
      )}

      {/* Brief One-Time Offline Ready Confirmation */}
      {offlineReady && isOnline && !needRefresh && (
        <div className="fixed bottom-4 right-4 z-[60] flex items-center gap-2 rounded-xl bg-emerald-950/92 border border-emerald-400/45 px-3 py-2 text-[11px] font-bold text-emerald-200 shadow-xl">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Arcade Hub listo para abrir sin conexión</span>
          <button
            type="button"
            onClick={dismissOfflineReady}
            className="ml-1 text-emerald-300/70 hover:text-white cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
};

interface GameChunkErrorBoundaryProps {
  children: ReactNode;
  resetKey: string;
  onReturnToCatalog?: () => void;
}

interface GameChunkErrorBoundaryState {
  hasError: boolean;
}

export class GameChunkErrorBoundary extends Component<
  GameChunkErrorBoundaryProps,
  GameChunkErrorBoundaryState
> {
  declare props: Readonly<GameChunkErrorBoundaryProps>;
  declare setState: (
    state:
      | Partial<GameChunkErrorBoundaryState>
      | ((
          prevState: Readonly<GameChunkErrorBoundaryState>
        ) => Partial<GameChunkErrorBoundaryState> | null)
      | null
  ) => void;

  state: GameChunkErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): GameChunkErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: GameChunkErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.warn('[PWA] Module load error:', error.message, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      return (
        <div className="w-full min-h-[340px] flex flex-col items-center justify-center p-6 text-center bg-slate-950/90 rounded-2xl border border-slate-800 space-y-3">
          <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300">
            <WifiOff className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-extrabold text-white">
            {offline
              ? 'Este juego aún no está guardado para uso sin conexión'
              : 'No se pudo cargar este módulo'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
            {offline
              ? 'Conéctate a Internet una primera vez para descargarlo bajo demanda. Después quedará en caché y podrás jugarlo sin conexión.'
              : 'Ocurrió un problema temporal al cargar el juego. Inténtalo de nuevo.'}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
            >
              Reintentar
            </button>
            {this.props.onReturnToCatalog && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onReturnToCatalog?.();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Volver al Catálogo
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
