import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver, NormalizedLandmark } from '@mediapipe/tasks-vision';
import {
  Camera,
  CameraOff,
  Crosshair,
  Maximize2,
  Minimize2,
  RotateCcw,
  Target,
  Eye,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Video,
  VideoOff,
} from 'lucide-react';

interface GazeFeatures {
  irisX: number;
  irisY: number;
  headYaw: number;
  headPitch: number;
  blink: boolean;
}

interface CalibrationSample {
  features: number[];
  targetX: number;
  targetY: number;
}

interface RidgeModel {
  weightsX: number[];
  weightsY: number[];
}

const CALIBRATION_POINTS: Array<{ x: number; y: number; label: string }> = [
  { x: 0.5, y: 0.5, label: 'Centro' },
  { x: 0.14, y: 0.16, label: 'Arriba Izquierda' },
  { x: 0.86, y: 0.16, label: 'Arriba Derecha' },
  { x: 0.86, y: 0.84, label: 'Abajo Derecha' },
  { x: 0.14, y: 0.84, label: 'Abajo Izquierda' },
  { x: 0.5, y: 0.14, label: 'Centro Arriba' },
  { x: 0.5, y: 0.86, label: 'Centro Abajo' },
  { x: 0.12, y: 0.5, label: 'Borde Izquierdo' },
  { x: 0.88, y: 0.5, label: 'Borde Derecho' },
];

const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

function extractFeatures(landmarks: NormalizedLandmark[]): GazeFeatures | null {
  if (!landmarks || landmarks.length < 478) return null;

  // Left eye (subject's left): outer 33, inner 133, top 159, bottom 145, iris 468
  const lOuter = landmarks[33];
  const lInner = landmarks[133];
  const lTop = landmarks[159];
  const lBottom = landmarks[145];
  const lIris = landmarks[468];

  // Right eye (subject's right): inner 362, outer 263, top 386, bottom 374, iris 473
  const rInner = landmarks[362];
  const rOuter = landmarks[263];
  const rTop = landmarks[386];
  const rBottom = landmarks[374];
  const rIris = landmarks[473];

  const lWidth = Math.max(1e-5, Math.abs(lInner.x - lOuter.x));
  const rWidth = Math.max(1e-5, Math.abs(rOuter.x - rInner.x));

  const lMinX = Math.min(lOuter.x, lInner.x);
  const rMinX = Math.min(rInner.x, rOuter.x);

  // Horizontal iris position within eye [0..1] in camera image coordinates
  const lIrisRatioX = (lIris.x - lMinX) / lWidth;
  const rIrisRatioX = (rIris.x - rMinX) / rWidth;
  // Mirror horizontally so looking to the viewer's left maps toward 0 and right toward 1
  const rawIrisX = 1 - (lIrisRatioX + rIrisRatioX) * 0.5;

  // Vertical openness & iris vertical ratio within eye
  const lHeight = Math.max(1e-5, Math.abs(lBottom.y - lTop.y));
  const rHeight = Math.max(1e-5, Math.abs(rBottom.y - rTop.y));
  const aspectLeft = lHeight / lWidth;
  const aspectRight = rHeight / rWidth;
  const avgAspect = (aspectLeft + aspectRight) * 0.5;

  // Blink detection threshold when eyelids are closed
  const blink = avgAspect < 0.13;

  const lIrisRatioY = (lIris.y - lTop.y) / lHeight;
  const rIrisRatioY = (rIris.y - rTop.y) / rHeight;
  const rawIrisY = (lIrisRatioY + rIrisRatioY) * 0.5;

  // Head orientation cues (nose bridge / tip relative to face bounding anchors)
  const cheekLeft = landmarks[234];
  const cheekRight = landmarks[454];
  const forehead = landmarks[10];
  const chin = landmarks[152];
  const noseTip = landmarks[1];

  const faceW = Math.max(1e-5, Math.abs(cheekRight.x - cheekLeft.x));
  const faceH = Math.max(1e-5, Math.abs(chin.y - forehead.y));
  const faceCenterX = (cheekLeft.x + cheekRight.x) * 0.5;
  const faceCenterY = (forehead.y + chin.y) * 0.5;

  const headYaw = 0.5 - (noseTip.x - faceCenterX) / faceW;
  const headPitch = (noseTip.y - faceCenterY) / faceH;

  return {
    irisX: rawIrisX,
    irisY: rawIrisY,
    headYaw,
    headPitch,
    blink,
  };
}

function buildFeatureVector(f: GazeFeatures): number[] {
  return [1, f.irisX, f.irisY, f.headYaw, f.headPitch, f.irisX * f.irisY];
}

function solveLinearSystem(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, idx) => [...row, b[idx]]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) {
        pivot = row;
      }
    }
    if (Math.abs(m[pivot][col]) < 1e-9) return null;
    if (pivot !== col) {
      const tmp = m[col];
      m[col] = m[pivot];
      m[pivot] = tmp;
    }

    const div = m[col][col];
    for (let j = col; j <= n; j++) m[col][j] /= div;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = m[row][col];
      for (let j = col; j <= n; j++) {
        m[row][j] -= factor * m[col][j];
      }
    }
  }

  return m.map((row) => row[n]);
}

function trainRidgeModel(samples: CalibrationSample[], lambda = 0.08): RidgeModel | null {
  if (samples.length < 6) return null;
  const dim = samples[0].features.length;
  const xtx: number[][] = Array.from({ length: dim }, () => Array(dim).fill(0));
  const xtyX: number[] = Array(dim).fill(0);
  const xtyY: number[] = Array(dim).fill(0);

  for (const s of samples) {
    for (let i = 0; i < dim; i++) {
      xtyX[i] += s.features[i] * s.targetX;
      xtyY[i] += s.features[i] * s.targetY;
      for (let j = 0; j < dim; j++) {
        xtx[i][j] += s.features[i] * s.features[j];
      }
    }
  }

  for (let i = 1; i < dim; i++) {
    xtx[i][i] += lambda;
  }
  xtx[0][0] += 1e-4;

  const weightsX = solveLinearSystem(xtx, xtyX);
  const weightsY = solveLinearSystem(xtx, xtyY);
  if (!weightsX || !weightsY) return null;

  return { weightsX, weightsY };
}

function predictWithRidge(model: RidgeModel, features: number[]): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (let i = 0; i < features.length; i++) {
    x += model.weightsX[i] * features[i];
    y += model.weightsY[i] * features[i];
  }
  return {
    x: Math.min(0.97, Math.max(0.03, x)),
    y: Math.min(0.97, Math.max(0.03, y)),
  };
}

export const EyeTrackingTest: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraStatus, setCameraStatus] = useState<
    'IDLE' | 'LOADING_MODEL' | 'ACTIVE' | 'ERROR'
  >('IDLE');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [faceDetected, setFaceDetected] = useState<boolean>(false);
  const [isBlinking, setIsBlinking] = useState<boolean>(false);
  const [showCameraPreview, setShowCameraPreview] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [circleSize, setCircleSize] = useState<number>(48);
  const [sensitivity, setSensitivity] = useState<number>(1.35);

  // Gaze position normalized [0..1] on the white canvas
  const [gazePos, setGazePos] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const smoothedGazeRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const latestFeaturesRef = useRef<GazeFeatures | null>(null);
  const centerBaselineRef = useRef<{ irisX: number; irisY: number; headYaw: number; headPitch: number }>({
    irisX: 0.5,
    irisY: 0.44,
    headYaw: 0.5,
    headPitch: 0.04,
  });

  // Calibration state
  const ridgeModelRef = useRef<RidgeModel | null>(null);
  const [isCalibrated, setIsCalibrated] = useState<boolean>(false);
  const [calibrationIndex, setCalibrationIndex] = useState<number>(-1);
  const [calibrationProgress, setCalibrationProgress] = useState<number>(0);
  const calibrationSamplesRef = useRef<CalibrationSample[]>([]);
  const calibrationStepSamplesRef = useRef<GazeFeatures[]>([]);
  const calibrationIndexRef = useRef<number>(-1);
  const sensitivityRef = useRef<number>(sensitivity);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    calibrationIndexRef.current = calibrationIndex;
  }, [calibrationIndex]);

  useEffect(() => {
    const handleFSChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFSChange);
    return () => document.removeEventListener('fullscreenchange', handleFSChange);
  }, []);

  const stopWebcamAndTracker = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (faceLandmarkerRef.current) {
      faceLandmarkerRef.current.close();
      faceLandmarkerRef.current = null;
    }
    setFaceDetected(false);
    setCameraStatus('IDLE');
  }, []);

  useEffect(() => {
    const originalConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      const msg = typeof args[0] === 'string' ? args[0] : '';
      if (
        msg.includes('Created TensorFlow Lite XNNPACK delegate') ||
        /^INFO:\s/i.test(msg)
      ) {
        console.info(...args);
        return;
      }
      originalConsoleError.apply(console, args);
    };

    return () => {
      console.error = originalConsoleError;
      stopWebcamAndTracker();
    };
  }, [stopWebcamAndTracker]);

  const drawPreviewOverlay = useCallback((landmarks: NormalizedLandmark[] | null) => {
    const canvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!landmarks || landmarks.length < 478) return;

    // Mirror X coordinates to match mirrored webcam preview
    const drawDot = (idx: number, color: string, radius: number) => {
      const lm = landmarks[idx];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc((1 - lm.x) * w, lm.y * h, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    // Eye corners
    [33, 133, 362, 263, 159, 145, 386, 374].forEach((idx) => drawDot(idx, '#38bdf8', 1.8));
    // Iris centers
    drawDot(468, '#2563eb', 3.4);
    drawDot(473, '#2563eb', 3.4);
  }, []);

  const startTrackingLoop = useCallback(() => {
    let lastVideoTime = -1;

    const tick = () => {
      const video = videoRef.current;
      const landmarker = faceLandmarkerRef.current;
      if (!video || !landmarker) return;

      if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const result = landmarker.detectForVideo(video, performance.now());
        const landmarks = result.faceLandmarks?.[0] ?? null;

        if (landmarks) {
          setFaceDetected(true);
          drawPreviewOverlay(landmarks);
          const feats = extractFeatures(landmarks);

          if (feats) {
            latestFeaturesRef.current = feats;
            setIsBlinking(feats.blink);

            if (!feats.blink) {
              // If calibrating, capture valid samples for current target
              const activeCalIdx = calibrationIndexRef.current;
              if (activeCalIdx >= 0 && activeCalIdx < CALIBRATION_POINTS.length) {
                calibrationStepSamplesRef.current.push(feats);
                const needed = 18;
                const pct = Math.min(
                  100,
                  Math.round((calibrationStepSamplesRef.current.length / needed) * 100)
                );
                setCalibrationProgress(pct);

                if (calibrationStepSamplesRef.current.length >= needed) {
                  const target = CALIBRATION_POINTS[activeCalIdx];
                  // Discard initial 3 transition frames, keep stable frames
                  const stable = calibrationStepSamplesRef.current.slice(3);
                  stable.forEach((f) => {
                    calibrationSamplesRef.current.push({
                      features: buildFeatureVector(f),
                      targetX: target.x,
                      targetY: target.y,
                    });
                  });

                  calibrationStepSamplesRef.current = [];
                  const nextIdx = activeCalIdx + 1;
                  if (nextIdx >= CALIBRATION_POINTS.length) {
                    const trained = trainRidgeModel(calibrationSamplesRef.current);
                    if (trained) {
                      ridgeModelRef.current = trained;
                      setIsCalibrated(true);
                    }
                    calibrationIndexRef.current = -1;
                    setCalibrationIndex(-1);
                    setCalibrationProgress(0);
                  } else {
                    calibrationIndexRef.current = nextIdx;
                    setCalibrationIndex(nextIdx);
                    setCalibrationProgress(0);
                  }
                }
              }

              // Compute raw target gaze coordinate
              let targetX: number;
              let targetY: number;

              if (ridgeModelRef.current) {
                const pred = predictWithRidge(ridgeModelRef.current, buildFeatureVector(feats));
                targetX = pred.x;
                targetY = pred.y;
              } else {
                const base = centerBaselineRef.current;
                const sens = sensitivityRef.current;
                const dxIris = feats.irisX - base.irisX;
                const dyIris = feats.irisY - base.irisY;
                const dYaw = feats.headYaw - base.headYaw;
                const dPitch = feats.headPitch - base.headPitch;

                targetX = 0.5 + (dxIris * 4.4 + dYaw * 1.45) * sens;
                targetY = 0.5 + (dyIris * 4.8 + dPitch * 1.95) * sens;
              }

              targetX = Math.min(0.96, Math.max(0.04, targetX));
              targetY = Math.min(0.96, Math.max(0.04, targetY));

              // Adaptive EMA smoothing: crisp for saccades, steady for fixations
              const prev = smoothedGazeRef.current;
              const deltaDist = Math.hypot(targetX - prev.x, targetY - prev.y);
              const alpha = deltaDist > 0.12 ? 0.38 : 0.16;

              const nx = prev.x + (targetX - prev.x) * alpha;
              const ny = prev.y + (targetY - prev.y) * alpha;
              smoothedGazeRef.current = { x: nx, y: ny };
              setGazePos({ x: nx, y: ny });
            }
          }
        } else {
          setFaceDetected(false);
          drawPreviewOverlay(null);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [drawPreviewOverlay]);

  const startWebcamAndTracker = async () => {
    setErrorMsg('');
    setCameraStatus('LOADING_MODEL');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Tu navegador no soporta acceso a la cámara web (getUserMedia).');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      let faceLandmarker: FaceLandmarker;
      try {
        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_ASSET_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch {
        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_ASSET_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      }

      faceLandmarkerRef.current = faceLandmarker;
      setCameraStatus('ACTIVE');
      startTrackingLoop();
    } catch (err) {
      stopWebcamAndTracker();
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar la webcam o cargar el detector ocular.';
      setErrorMsg(
        message.includes('Permission') || message.includes('NotAllowedError')
          ? 'Permiso de cámara denegado. Permite el acceso a la webcam en tu navegador e inténtalo de nuevo.'
          : message
      );
      setCameraStatus('ERROR');
    }
  };

  const handleRecenter = () => {
    const f = latestFeaturesRef.current;
    if (!f) return;
    ridgeModelRef.current = null;
    setIsCalibrated(false);
    centerBaselineRef.current = {
      irisX: f.irisX,
      irisY: f.irisY,
      headYaw: f.headYaw,
      headPitch: f.headPitch,
    };
    smoothedGazeRef.current = { x: 0.5, y: 0.5 };
    setGazePos({ x: 0.5, y: 0.5 });
  };

  const handleStartCalibration = () => {
    if (cameraStatus !== 'ACTIVE') return;
    calibrationSamplesRef.current = [];
    calibrationStepSamplesRef.current = [];
    calibrationIndexRef.current = 0;
    setCalibrationIndex(0);
    setCalibrationProgress(0);
  };

  const handleCancelCalibration = () => {
    calibrationSamplesRef.current = [];
    calibrationStepSamplesRef.current = [];
    calibrationIndexRef.current = -1;
    setCalibrationIndex(-1);
    setCalibrationProgress(0);
  };

  const handleToggleFullscreen = () => {
    const el = stageRef.current;
    if (!document.fullscreenElement && el) {
      el.requestFullscreen?.().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const isCalibrating = calibrationIndex >= 0 && calibrationIndex < CALIBRATION_POINTS.length;
  const activeCalTarget = isCalibrating ? CALIBRATION_POINTS[calibrationIndex] : null;

  return (
    <div className="space-y-4">
      {/* Control Header Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-400">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-100">
                Test de Seguimiento Ocular por Webcam
              </h2>
              <p className="text-xs text-slate-400">
                Sección independiente de los juegos: pantalla blanca con un círculo azul que sigue tu mirada en tiempo real mediante la cámara de tu laptop.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cameraStatus !== 'ACTIVE' ? (
            <button
              onClick={startWebcamAndTracker}
              disabled={cameraStatus === 'LOADING_MODEL'}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold transition flex items-center space-x-2 shadow-lg shadow-blue-950/60"
            >
              <Camera className="w-4 h-4" />
              <span>
                {cameraStatus === 'LOADING_MODEL' ? 'Iniciando Webcam y Detector...' : 'Activar Webcam'}
              </span>
            </button>
          ) : (
            <button
              onClick={stopWebcamAndTracker}
              className="px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-bold transition flex items-center space-x-1.5"
            >
              <CameraOff className="w-4 h-4" />
              <span>Detener Webcam</span>
            </button>
          )}

          <button
            onClick={isCalibrating ? handleCancelCalibration : handleStartCalibration}
            disabled={cameraStatus !== 'ACTIVE'}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 disabled:opacity-40 ${
              isCalibrating
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-500/40 text-emerald-300'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>{isCalibrating ? 'Cancelar Calibración' : 'Calibrar Mirada (9 pts)'}</span>
          </button>

          <button
            onClick={handleRecenter}
            disabled={cameraStatus !== 'ACTIVE' || !faceDetected}
            title="Mira al centro de la pantalla blanca y pulsa aquí para centrar el círculo azul"
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center space-x-1.5"
          >
            <Crosshair className="w-3.5 h-3.5 text-sky-400" />
            <span>Centrar Mirada</span>
          </button>

          <button
            onClick={() => setShowCameraPreview((prev) => !prev)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition flex items-center space-x-1.5"
          >
            {showCameraPreview ? <Video className="w-3.5 h-3.5 text-cyan-400" /> : <VideoOff className="w-3.5 h-3.5 text-slate-400" />}
            <span className="hidden sm:inline">{showCameraPreview ? 'Ocultar Cam' : 'Ver Cam'}</span>
          </button>

          <button
            onClick={handleToggleFullscreen}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center space-x-1.5"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Salir Pantalla' : 'Pantalla Completa'}</span>
          </button>
        </div>
      </div>

      {/* Quick Adjustment & Status Bar */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center space-x-1.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                cameraStatus === 'ACTIVE'
                  ? faceDetected
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-amber-400'
                  : cameraStatus === 'ERROR'
                  ? 'bg-rose-500'
                  : 'bg-slate-500'
              }`}
            />
            <span className="text-slate-300 font-medium">
              {cameraStatus === 'IDLE' && 'Webcam en espera'}
              {cameraStatus === 'LOADING_MODEL' && 'Cargando seguimiento ocular...'}
              {cameraStatus === 'ACTIVE' &&
                (faceDetected
                  ? isBlinking
                    ? 'Parpadeo detectado (posición sostenida)'
                    : 'Rostro e iris detectados'
                  : 'Sitúa tu rostro frente a la webcam')}
              {cameraStatus === 'ERROR' && 'Error de webcam'}
            </span>
          </span>

          {isCalibrated && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold flex items-center space-x-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Calibración 9 puntos activa</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <label className="flex items-center space-x-2 text-slate-300">
            <span>Tamaño círculo:</span>
            <input
              type="range"
              min={24}
              max={96}
              value={circleSize}
              onChange={(e) => setCircleSize(Number(e.target.value))}
              className="w-24 accent-blue-500"
            />
            <span className="text-blue-400 font-mono w-9">{circleSize}px</span>
          </label>

          {!isCalibrated && (
            <label className="flex items-center space-x-2 text-slate-300">
              <span>Sensibilidad:</span>
              <input
                type="range"
                min={0.7}
                max={2.4}
                step={0.05}
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="w-24 accent-blue-500"
              />
              <span className="text-blue-400 font-mono w-10">{sensitivity.toFixed(2)}x</span>
            </label>
          )}
        </div>
      </div>

      {/* Error Alert if camera blocked */}
      {cameraStatus === 'ERROR' && errorMsg && (
        <div className="bg-rose-950/60 border border-rose-500/50 text-rose-200 rounded-xl p-3.5 text-xs flex items-start space-x-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">No se pudo activar la cámara</p>
            <p className="mt-0.5 text-rose-300">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* White Screen Test Stage with Blue Gaze Circle */}
      <div
        ref={stageRef}
        className={`relative w-full bg-white rounded-2xl border-2 border-slate-300 shadow-2xl overflow-hidden select-none ${
          isFullscreen ? 'h-screen rounded-none border-0' : 'h-[580px]'
        }`}
      >
        {/* Subtle calibration overlay guide */}
        {isCalibrating && activeCalTarget && (
          <div className="absolute inset-0 z-20 pointer-events-none">
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white px-4 py-2 rounded-xl shadow-lg text-xs font-semibold flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>
                Mira fijamente el punto naranja ({calibrationIndex + 1}/{CALIBRATION_POINTS.length}:{' '}
                {activeCalTarget.label}) — {calibrationProgress}%
              </span>
            </div>

            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
              style={{
                left: `${activeCalTarget.x * 100}%`,
                top: `${activeCalTarget.y * 100}%`,
              }}
            >
              <div className="w-12 h-12 rounded-full border-4 border-amber-400/50 animate-ping absolute" />
              <div className="w-8 h-8 rounded-full bg-amber-500 border-4 border-white shadow-lg flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-slate-950" />
              </div>
            </div>
          </div>
        )}

        {/* Fullscreen floating controls */}
        {isFullscreen && (
          <div className="absolute top-4 right-4 z-30 flex items-center space-x-2">
            {cameraStatus === 'ACTIVE' && !isCalibrating && (
              <>
                <button
                  onClick={handleRecenter}
                  className="px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-semibold shadow flex items-center space-x-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Centrar</span>
                </button>
                <button
                  onClick={handleStartCalibration}
                  className="px-3 py-1.5 rounded-lg bg-blue-600/90 hover:bg-blue-600 text-white text-xs font-semibold shadow flex items-center space-x-1"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Calibrar</span>
                </button>
              </>
            )}
            <button
              onClick={handleToggleFullscreen}
              className="px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-semibold shadow flex items-center space-x-1"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        )}

        {/* Idle Start Prompt on the white screen */}
        {cameraStatus === 'IDLE' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
            <div className="bg-slate-50/95 border border-slate-200 rounded-2xl p-6 max-w-md shadow-sm pointer-events-auto">
              <div className="w-12 h-12 rounded-full bg-blue-600 mx-auto mb-3 shadow-md shadow-blue-500/30" />
              <h3 className="text-slate-900 font-bold text-base">
                Pantalla Blanca de Seguimiento Visual
              </h3>
              <p className="text-slate-600 text-xs mt-1.5 leading-relaxed">
                Activa la webcam de tu laptop para que este círculo azul siga el punto exacto donde miras sobre la pantalla blanca.
              </p>
              <button
                onClick={startWebcamAndTracker}
                className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition inline-flex items-center space-x-2 shadow-md"
              >
                <Camera className="w-4 h-4" />
                <span>Activar Webcam e Iniciar Test</span>
              </button>
            </div>
          </div>
        )}

        {/* THE BLUE GAZE-TRACKING CIRCLE */}
        <div
          aria-label="Círculo azul de seguimiento ocular"
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600 shadow-[0_0_24px_rgba(37,99,235,0.45)] border-2 border-blue-400 pointer-events-none transition-[width,height] duration-150 flex items-center justify-center"
          style={{
            left: `${gazePos.x * 100}%`,
            top: `${gazePos.y * 100}%`,
            width: `${circleSize}px`,
            height: `${circleSize}px`,
            opacity: cameraStatus === 'ACTIVE' && !faceDetected ? 0.45 : 1,
          }}
        >
          <div className="w-2 h-2 rounded-full bg-white/80" />
        </div>

        {/* Optional Miniature Webcam Feed + Iris Landmarks Preview */}
        <div
          className={`absolute bottom-3 right-3 z-20 w-44 h-32 rounded-xl overflow-hidden border border-slate-300 bg-slate-950 shadow-lg transition-opacity ${
            showCameraPreview && cameraStatus !== 'IDLE'
              ? 'opacity-95'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover -scale-x-100"
          />
          <canvas
            ref={overlayCanvasRef}
            width={176}
            height={128}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
          <div className="absolute top-1 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/75 text-[9px] font-mono text-sky-300">
            WEBCAM IRIS
          </div>
        </div>
      </div>
    </div>
  );
};
