import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Volume2, VolumeX } from 'lucide-react';
import { futbolAudio } from '../game/futbol/futbolAudio';
import { CameraMode, SetPieceKind, TeamSide } from '../game/futbol/futbolEngine';

export interface FutbolNarratorOverlayProps {
  phase:
    | 'kickoff'
    | 'playing'
    | 'set_piece'
    | 'goal_celebration'
    | 'halftime'
    | 'extratime_break'
    | 'penalty_shootout'
    | 'fulltime';
  cameraMode: CameraMode;
  setPieceKind: SetPieceKind | null;
  setPieceTeam: TeamSide | null;
  setPieceSeq: number;
  takerName: string;
  gkName: string;
  kickingClubShort: string;
  defendingClubShort: string;
  distanceMeters: number;
  shootoutRound: number | null;
  shootoutTurnTeam: TeamSide | null;
  shootoutKickPhase: 'aim' | 'flight' | 'result' | null;
  muted: boolean;
  paused: boolean;
  medicalAlertVisible: boolean;
  isPhone: boolean;
  isShortLandscape: boolean;
}

interface NarratorLineSpec {
  headline: string;
  subtitle: string;
  audioKind: 'free_kick' | 'penalty' | 'shootout';
  accent: 'amber' | 'rose' | 'sky';
}

function lastName(full: string): string {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : full;
}

function buildNarratorScript(opts: {
  triggerKind: 'free_kick_direct' | 'free_kick_indirect' | 'penalty' | 'shootout';
  takerName: string;
  gkName: string;
  kickingClubShort: string;
  defendingClubShort: string;
  setPieceTeam: TeamSide | null;
  distanceMeters: number;
  shootoutRound: number | null;
  shootoutTurnTeam: TeamSide | null;
  variantIdx: number;
}): NarratorLineSpec {
  const kicker = lastName(opts.takerName || 'el especialista');
  const gk = lastName(opts.gkName || 'el guardameta');
  const dist = Math.max(11, Math.round(opts.distanceMeters));

  if (opts.triggerKind === 'shootout') {
    const isHome = opts.shootoutTurnTeam === 'home';
    const round = opts.shootoutRound ?? 1;
    const lines: NarratorLineSpec[] = isHome
      ? [
          {
            headline: `TANDA DE PENALTIS · RONDA ${round}`,
            subtitle: `¡Máxima tensión en el estadio! ${kicker} encara a ${gk} desde los once metros…`,
            audioKind: 'shootout',
            accent: 'rose',
          },
          {
            headline: `DUELO DECISIVO · RONDA ${round}`,
            subtitle: `¡Silencio absoluto en la grada! ${kicker} coloca el balón para ${opts.kickingClubShort}.`,
            audioKind: 'shootout',
            accent: 'rose',
          },
        ]
      : [
          {
            headline: `PENALTI RIVAL · RONDA ${round}`,
            subtitle: `¡Todo en los guantes de ${gk}! ${kicker} toma carrera… ¡respira el estadio!`,
            audioKind: 'shootout',
            accent: 'sky',
          },
          {
            headline: `MOMENTO CRÍTICO · RONDA ${round}`,
            subtitle: `¡Nervios de acero! ${gk} mide a ${kicker} sobre la línea de gol.`,
            audioKind: 'shootout',
            accent: 'sky',
          },
        ];
    return lines[opts.variantIdx % lines.length];
  }

  if (opts.triggerKind === 'penalty') {
    const isHome = opts.setPieceTeam === 'home';
    const lines: NarratorLineSpec[] = isHome
      ? [
          {
            headline: '¡PENALTI SEÑALADO!',
            subtitle: `¡Pena máxima a favor de ${opts.kickingClubShort}! ${kicker} frente a ${gk} desde los once metros.`,
            audioKind: 'penalty',
            accent: 'rose',
          },
          {
            headline: '¡DUELO DESDE LOS 11 METROS!',
            subtitle: `¡El árbitro señala el punto fatídico! ${kicker} respira hondo antes de golpear.`,
            audioKind: 'penalty',
            accent: 'rose',
          },
        ]
      : [
          {
            headline: '¡PENALTI EN CONTRA!',
            subtitle: `¡Momento dramático para ${opts.defendingClubShort}! ${gk} bajo palos frente a ${kicker}.`,
            audioKind: 'penalty',
            accent: 'sky',
          },
          {
            headline: '¡MÁXIMA TENSIÓN EN EL ÁREA!',
            subtitle: `¡Ocasión inmejorable para ${opts.kickingClubShort}! Todo depende de una parada de ${gk}.`,
            audioKind: 'penalty',
            accent: 'sky',
          },
        ];
    return lines[opts.variantIdx % lines.length];
  }

  if (opts.triggerKind === 'free_kick_direct') {
    const isDanger = dist <= 29;
    const lines: NarratorLineSpec[] = isDanger
      ? [
          {
            headline: `¡FALTA PELIGROSA · ${dist}M!`,
            subtitle: `¡Ocasión de oro para ${opts.kickingClubShort}! ${kicker} mide la barrera buscando la escuadra.`,
            audioKind: 'free_kick',
            accent: 'amber',
          },
          {
            headline: `TIRO LIBRE DIRECTO · ${dist}M`,
            subtitle: `Se forma la barrera defensiva… ${kicker} perfila el disparo mientras ${gk} ordena su muro.`,
            audioKind: 'free_kick',
            accent: 'amber',
          },
        ]
      : [
          {
            headline: `FALTA DIRECTA · ${dist}M`,
            subtitle: `El colegiado detiene el juego. ${kicker} prepara el lanzamiento a balón parado para ${opts.kickingClubShort}.`,
            audioKind: 'free_kick',
            accent: 'amber',
          },
          {
            headline: `BALÓN PARADO · ${dist}M`,
            subtitle: `Tensión en campo contrario: ${kicker} busca sorprender desde media distancia.`,
            audioKind: 'free_kick',
            accent: 'amber',
          },
        ];
    return lines[opts.variantIdx % lines.length];
  }

  return {
    headline: 'FALTA SEÑALADA',
    subtitle: `¡Infracción pitada! ${kicker} coloca el balón para reanudar en corto o colgar al área.`,
    audioKind: 'free_kick',
    accent: 'amber',
  };
}

export const FutbolNarratorOverlay: React.FC<FutbolNarratorOverlayProps> = ({
  phase,
  cameraMode,
  setPieceKind,
  setPieceTeam,
  setPieceSeq,
  takerName,
  gkName,
  kickingClubShort,
  defendingClubShort,
  distanceMeters,
  shootoutRound,
  shootoutTurnTeam,
  shootoutKickPhase,
  muted,
  paused,
  medicalAlertVisible,
  isPhone,
  isShortLandscape,
}) => {
  const [voiceOn, setVoiceOn] = useState(() => futbolAudio.isNarratorVoiceEnabled());
  const [activeLine, setActiveLine] = useState<NarratorLineSpec | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [visible, setVisible] = useState(false);
  const lastTriggerKeyRef = useRef<string>('');
  const variantCounterRef = useRef<number>(0);

  const activeTrigger = useMemo(() => {
    if (
      phase === 'set_piece' &&
      (setPieceKind === 'free_kick_direct' ||
        setPieceKind === 'free_kick_indirect' ||
        setPieceKind === 'penalty')
    ) {
      return {
        key: `sp-${setPieceSeq}-${setPieceKind}-${setPieceTeam}`,
        kind: setPieceKind,
      };
    }
    if (
      phase === 'penalty_shootout' &&
      shootoutKickPhase === 'aim' &&
      shootoutRound !== null &&
      shootoutTurnTeam !== null
    ) {
      return {
        key: `so-${shootoutRound}-${shootoutTurnTeam}-${takerName}`,
        kind: 'shootout' as const,
      };
    }
    return null;
  }, [
    phase,
    setPieceKind,
    setPieceTeam,
    setPieceSeq,
    shootoutKickPhase,
    shootoutRound,
    shootoutTurnTeam,
    takerName,
  ]);

  // Trigger audio clip + dynamic subtitles on each new foul / penalty sequence
  useEffect(() => {
    if (!activeTrigger) {
      if (lastTriggerKeyRef.current !== '') {
        lastTriggerKeyRef.current = '';
        futbolAudio.stopNarratorClip();
        setVisible(false);
      }
      return;
    }

    if (lastTriggerKeyRef.current === activeTrigger.key) return;
    lastTriggerKeyRef.current = activeTrigger.key;
    variantCounterRef.current += 1;

    const line = buildNarratorScript({
      triggerKind: activeTrigger.kind,
      takerName,
      gkName,
      kickingClubShort,
      defendingClubShort,
      setPieceTeam,
      distanceMeters,
      shootoutRound,
      shootoutTurnTeam,
      variantIdx: variantCounterRef.current,
    });

    setActiveLine(line);
    setRevealedCount(1);
    setVisible(true);

    if (!muted && !paused) {
      futbolAudio.playNarratorClip(`${line.headline}. ${line.subtitle}`, line.audioKind);
    }
  }, [
    activeTrigger,
    takerName,
    gkName,
    kickingClubShort,
    defendingClubShort,
    setPieceTeam,
    distanceMeters,
    shootoutRound,
    shootoutTurnTeam,
    muted,
    paused,
  ]);

  // Progressive dynamic subtitle word reveal synced to audio cadence
  useEffect(() => {
    if (!visible || !activeLine || paused) return;
    const words = activeLine.subtitle.split(/\s+/);
    if (revealedCount >= words.length) return;

    const timer = window.setTimeout(() => {
      setRevealedCount((prev) => Math.min(words.length, prev + 1));
    }, 155);
    return () => window.clearTimeout(timer);
  }, [visible, activeLine, revealedCount, paused]);

  // Auto-hide subtitles gently if player waits near timeout
  useEffect(() => {
    if (!visible) return;
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 6200);
    return () => window.clearTimeout(hideTimer);
  }, [visible, activeLine]);

  // Cancel any active speech cleanly if match is muted or unmounted
  useEffect(() => {
    if (muted || paused) {
      futbolAudio.stopNarratorClip();
    }
  }, [muted, paused]);

  useEffect(() => {
    return () => {
      futbolAudio.stopNarratorClip();
    };
  }, []);

  if (!visible || !activeLine || medicalAlertVisible) return null;

  const words = activeLine.subtitle.split(/\s+/);
  const shownWords = words.slice(0, revealedCount);
  const isSpeaking = revealedCount < words.length;

  const borderTheme =
    activeLine.accent === 'rose'
      ? 'border-rose-500/75 shadow-[0_10px_28px_rgba(244,63,94,0.28)]'
      : activeLine.accent === 'sky'
      ? 'border-sky-400/75 shadow-[0_10px_28px_rgba(56,189,248,0.28)]'
      : 'border-amber-400/75 shadow-[0_10px_28px_rgba(245,158,11,0.25)]';

  const headlineColor =
    activeLine.accent === 'rose'
      ? 'text-rose-300'
      : activeLine.accent === 'sky'
      ? 'text-sky-300'
      : 'text-amber-300';

  const positionClass =
    isPhone || isShortLandscape
      ? cameraMode === 'broadcast'
        ? 'top-12 right-2 max-w-[200px]'
        : 'top-[4.85rem] right-2 max-w-[205px]'
      : cameraMode === 'broadcast'
      ? 'top-16 right-3 max-w-xs'
      : 'top-24 right-3 max-w-xs';

  return (
    <div
      className={`absolute z-20 ${positionClass} bg-slate-950/88 border ${borderTheme} rounded-xl px-2.5 py-2 backdrop-blur-md transition-opacity duration-200 pointer-events-auto`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-4 h-4 rounded bg-rose-600/90 text-white flex items-center justify-center shrink-0">
            <Mic className="w-2.5 h-2.5" />
          </span>
          <span className={`text-[9.5px] font-black tracking-wider uppercase truncate ${headlineColor}`}>
            {activeLine.headline}
          </span>
          {!muted && voiceOn && isSpeaking && (
            <span className="flex items-end gap-[2px] h-2.5 shrink-0" aria-hidden="true">
              <span className="w-[2px] h-1.5 bg-emerald-400 animate-pulse rounded-full" />
              <span className="w-[2px] h-2.5 bg-emerald-300 animate-pulse rounded-full" />
              <span className="w-[2px] h-1 bg-emerald-400 animate-pulse rounded-full" />
            </span>
          )}
        </div>

        <button
          onClick={() => {
            const next = !voiceOn;
            setVoiceOn(next);
            futbolAudio.setNarratorVoiceEnabled(next);
          }}
          className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
          title={voiceOn ? 'Silenciar voz del narrador' : 'Activar voz del narrador'}
          aria-label={voiceOn ? 'Silenciar voz del narrador' : 'Activar voz del narrador'}
        >
          {voiceOn && !muted ? (
            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-slate-500" />
          )}
        </button>
      </div>

      <p
        className={`${
          isPhone ? 'text-[10px]' : 'text-[11px]'
        } font-semibold text-slate-100 leading-snug`}
      >
        {shownWords.map((w, idx) => (
          <span
            key={`${idx}-${w}`}
            className={idx === shownWords.length - 1 && isSpeaking ? 'text-amber-200' : ''}
          >
            {w}{' '}
          </span>
        ))}
      </p>
    </div>
  );
};
