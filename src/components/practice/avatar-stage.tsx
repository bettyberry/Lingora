"use client";

import {
  AudioLines,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Square,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { AvatarState } from "@/components/practice/vrm-avatar-canvas";
import type { ConversationMode } from "@/types/domain";

const VrmAvatarCanvas = dynamic(
  () =>
    import("@/components/practice/vrm-avatar-canvas").then(
      (mod) => mod.VrmAvatarCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[230px] w-full items-center justify-center rounded-[24px] border-2 border-white bg-gradient-to-b from-[#EDE6FE] via-[#F5F1FF] to-[#DFD4FC] text-xs font-semibold text-[#5C567A] sm:h-[260px]">
        Loading 3D avatar...
      </div>
    ),
  }
);

interface AvatarStageProps {
  mode: ConversationMode;
  partnerSlug?: string;
  partnerName: string;
  partnerGender: "girl" | "boy";
  partnerRole: string;
  avatarUrl: string;
  latestPartnerText: string;
  isListening: boolean;
  isSpeaking: boolean;
  isThinking: boolean;
  speechBoundaryTick?: number;
  interimTranscript: string;
  sttSupported: boolean;
  ttsSupported: boolean;
  micDenied: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  onReplayLast: () => void;
  onStopAudio: () => void;
}

export function AvatarStage({
  mode,
  partnerSlug,
  partnerName,
  partnerRole,
  avatarUrl,
  latestPartnerText,
  isListening,
  isSpeaking,
  isThinking,
  speechBoundaryTick = 0,
  interimTranscript,
  sttSupported,
  ttsSupported,
  micDenied,
  onStartListening,
  onStopListening,
  onReplayLast,
  onStopAudio,
}: AvatarStageProps) {
  const [cameraState, setCameraState] = useState<
    "off" | "requesting" | "on" | "denied" | "unsupported"
  >("off");
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  function attachStream(node: HTMLVideoElement | null, stream: MediaStream | null) {
    if (!node) return;
    if (node.srcObject !== stream) {
      node.srcObject = stream;
    }
    if (stream) {
      void node.play().catch(() => {
        // Ignore autoplay rejection; user interaction already occurred
      });
    }
  }

  function stopCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  async function toggleCamera() {
    setCameraMessage(null);
    if (cameraState === "on") {
      stopCameraStream();
      setCameraState("off");
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setCameraState("unsupported");
      setCameraMessage("Camera preview is not supported in this browser.");
      return;
    }

    setCameraState("requesting");
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 360 } },
          audio: false,
        });
      } catch (firstErr) {
        const name = firstErr instanceof Error ? firstErr.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          throw firstErr;
        }
        // Fallback for desktop/USB webcams that reject facingMode constraints
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.onended = () => {
          streamRef.current = null;
          setCameraState("off");
        };
      }

      streamRef.current = stream;
      setCameraState("on");
      attachStream(videoRef.current, stream);
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraState("unsupported");
        setCameraMessage("No camera was detected on this device.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setCameraState("denied");
        setCameraMessage(
          "Your camera is currently in use by another app or tab. Close it and try again."
        );
      } else {
        setCameraState("denied");
        setCameraMessage(
          "Camera permission was blocked. Allow camera access in your browser address bar, or continue with your AI avatar."
        );
      }
    }
  }

  useEffect(() => {
    if (cameraState === "on" && streamRef.current) {
      attachStream(videoRef.current, streamRef.current);
    }
  }, [cameraState]);

  useEffect(() => {
    if (mode !== "video") {
      stopCameraStream();
      setCameraState("off");
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  if (mode === "text") {
    return null;
  }

  const avatarState: AvatarState = isSpeaking
    ? "speaking"
    : isThinking
    ? "thinking"
    : isListening
    ? "listening"
    : "idle";

  const resolvedSlug =
    partnerSlug ||
    (partnerName.toLowerCase().includes("daniel")
      ? "daniel-career-coach"
      : partnerName.toLowerCase().includes("hana")
      ? "hana-academic-mentor"
      : partnerName.toLowerCase().includes("noah")
      ? "noah-everyday-friend"
      : "selam-warm-guide");

  const statusLabel = isSpeaking
    ? `${partnerName} is speaking...`
    : isThinking
    ? `${partnerName} is thinking...`
    : isListening
    ? "Listening to you..."
    : "Ready to talk";

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-[#DDD2FA] bg-gradient-to-br from-[#F3ECFF] via-[#ECE2FD] to-[#E3D5FC] p-4 shadow-[0_14px_38px_rgba(107,76,230,0.12)] sm:p-6">
      {/* Top Call Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-[#432C9E] shadow-2xs">
            {mode === "video" ? (
              <Video className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
            ) : (
              <Mic className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
            )}
            {mode === "video" ? "Video Conversation" : "Voice Conversation"}
          </span>
          <span className="hidden rounded-full bg-white/60 px-2.5 py-1 text-[11px] font-medium text-[#5C567A] sm:inline-flex">
            Browser-local audio/video
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
            isSpeaking
              ? "bg-[#FFF4D6] text-[#9A6500]"
              : isListening
              ? "bg-[#653AE4] text-white"
              : isThinking
              ? "bg-white text-[#653AE4]"
              : "bg-white/85 text-[#432C9E]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isSpeaking
                ? "animate-ping bg-[#F59E0B]"
                : isListening
                ? "animate-ping bg-white"
                : isThinking
                ? "animate-pulse bg-[#653AE4]"
                : "bg-emerald-500"
            }`}
          />
          {statusLabel}
        </span>
      </div>

      {/* Main Call Stage */}
      <div className="relative mt-5 flex flex-col items-center text-center">
        {mode === "video" ? (
          <div className="w-full max-w-md">
            <VrmAvatarCanvas
              partnerSlug={resolvedSlug}
              partnerName={partnerName}
              avatarState={avatarState}
              speechBoundaryTick={speechBoundaryTick}
            />
          </div>
        ) : (
          /* Voice Mode: Original 2D Animated Avatar Ring (unchanged) */
          <div className="relative flex h-28 w-28 items-center justify-center sm:h-40 sm:w-40">
            {isSpeaking ? (
              <>
                <span
                  className="absolute inset-0 animate-ping rounded-full bg-[#7C55F0]/25"
                  aria-hidden="true"
                />
                <span
                  className="absolute -inset-2 rounded-full border-2 border-[#7C55F0]/50"
                  aria-hidden="true"
                />
              </>
            ) : isListening ? (
              <span
                className="absolute -inset-2 animate-pulse rounded-full border-2 border-[#653AE4]/60 bg-[#653AE4]/10"
                aria-hidden="true"
              />
            ) : null}

            <div
              className={`relative h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-white shadow-[0_12px_30px_rgba(95,60,210,0.2)] transition-transform duration-300 sm:h-36 sm:w-36 ${
                isSpeaking ? "scale-[1.03]" : ""
              }`}
            >
              <Image
                src={avatarUrl}
                alt={`${partnerName} AI speaking partner`}
                fill
                sizes="128px"
                className="object-cover"
              />
            </div>
          </div>
        )}

        <h2 className="mt-3 text-lg font-extrabold text-[#1E1740]">
          {partnerName}
        </h2>
        <p className="text-xs font-medium text-[#5C567A]">{partnerRole}</p>

        {/* Animated voice equalizer bars when speaking */}
        {isSpeaking ? (
          <div
            className="mt-2.5 flex h-4 items-end justify-center gap-1"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((bar) => (
              <span
                key={bar}
                className="w-1 animate-pulse rounded-full bg-[#653AE4]"
                style={{
                  height: `${8 + ((bar * 5) % 9)}px`,
                  animationDelay: `${bar * 120}ms`,
                }}
              />
            ))}
          </div>
        ) : null}

        {/* Live Subtitle Bubble + Side-by-Side Turn on Camera Box (never overlaps text) */}
        <div
          className={`mt-4 flex w-full flex-col items-center gap-3 ${
            mode === "video" ? "sm:flex-row sm:items-stretch" : "max-w-xl"
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-white/85 bg-white/90 px-4 py-3 text-left text-xs leading-relaxed text-[#1E1740] shadow-2xs sm:px-5 sm:text-sm">
            <AudioLines
              className="h-4 w-4 shrink-0 text-[#653AE4]"
              aria-hidden="true"
            />
            {isListening ? (
              <p className="font-medium text-[#653AE4]">
                {interimTranscript
                  ? `You: "${interimTranscript}"`
                  : "Speak clearly in English. Your words will appear here..."}
              </p>
            ) : (
              <p className="min-w-0 break-words">{latestPartnerText}</p>
            )}
          </div>

          {mode === "video" ? (
            <div className="relative flex aspect-video w-[184px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-[#23194D] text-white shadow-md sm:w-[200px]">
              {cameraState === "on" ? (
                <>
                  <video
                    ref={(node) => {
                      videoRef.current = node;
                      attachStream(node, streamRef.current);
                    }}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#1E1740]/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                    You
                  </span>
                  <button
                    type="button"
                    onClick={toggleCamera}
                    aria-label="Turn off camera"
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#1E1740]/75 text-white hover:bg-[#1E1740]"
                  >
                    <CameraOff className="h-3 w-3" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={toggleCamera}
                  disabled={cameraState === "requesting"}
                  className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1.5 px-3 py-3 text-center text-[11px] font-semibold text-[#EAE4FE] transition-colors hover:bg-white/5 hover:text-white disabled:cursor-wait"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {cameraState === "requesting"
                      ? "Starting..."
                      : "Turn on camera"}
                  </span>
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {cameraMessage ? (
        <p className="mt-3 text-center text-xs text-[#5C567A]">{cameraMessage}</p>
      ) : null}

      {/* Call Controls Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={isListening ? onStopListening : onStartListening}
          disabled={!sttSupported || micDenied || isThinking}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
            isListening
              ? "bg-[#D94A4A] text-white"
              : "bg-gradient-to-r from-[#653AE4] to-[#7B52EF] text-white hover:opacity-95"
          }`}
        >
          {isListening ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Stop speaking
            </>
          ) : sttSupported && !micDenied ? (
            <>
              <Mic className="h-4 w-4" aria-hidden="true" />
              Start speaking
            </>
          ) : (
            <>
              <MicOff className="h-4 w-4" aria-hidden="true" />
              Mic unavailable (use text)
            </>
          )}
        </button>

        {ttsSupported ? (
          isSpeaking ? (
            <button
              type="button"
              onClick={onStopAudio}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white bg-white px-4 py-2.5 text-xs font-semibold text-[#1E1740] shadow-2xs hover:bg-[#FAF9FF]"
            >
              <VolumeX className="h-4 w-4 text-[#D94A4A]" aria-hidden="true" />
              Mute avatar
            </button>
          ) : (
            <button
              type="button"
              onClick={onReplayLast}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white bg-white px-4 py-2.5 text-xs font-semibold text-[#1E1740] shadow-2xs hover:bg-[#FAF9FF]"
            >
              <Volume2 className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
              Hear {partnerName}
            </button>
          )
        ) : null}

        {mode === "video" ? (
          <button
            type="button"
            onClick={toggleCamera}
            disabled={cameraState === "requesting"}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white bg-white px-4 py-2.5 text-xs font-semibold text-[#1E1740] shadow-2xs hover:bg-[#FAF9FF] disabled:opacity-60"
          >
            {cameraState === "on" ? (
              <>
                <CameraOff className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
                Turn camera off
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
                {cameraState === "requesting" ? "Starting camera..." : "Turn camera on"}
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
