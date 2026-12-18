import type {
  AvatarCapabilityDescriptor,
  AvatarVisualState,
  VoiceSpeechToTextProvider,
  VoiceTextToSpeechProvider,
} from "@/lib/ai/types";

/**
 * Phase 4 & 5 Architecture Contracts (Voice Conversation & AI Avatar)
 *
 * These interfaces and capability descriptors isolate future Whisper/faster-whisper
 * speech-to-text, Kokoro TTS synthesis, and animated avatar rendering from the
 * core MVP conversation workflow.
 *
 * Security & Privacy rules enforced here:
 * - Never request microphone permissions until voice mode is explicitly active
 *   and initiated by the user.
 * - Do not store raw audio/video by default; discard buffers after transcription.
 */

export interface VoiceSessionSettings {
  speechSpeed: 0.85 | 1.0 | 1.15;
  showSubtitles: boolean;
  audioOnlyMode: boolean;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSessionSettings = {
  speechSpeed: 1.0,
  showSubtitles: true,
  audioOnlyMode: false,
};

export function createWhisperSttStub(): VoiceSpeechToTextProvider {
  return {
    id: "faster-whisper",
    isConfigured: false,
    async transcribeAudio() {
      throw new Error(
        "Speech recognition pipeline is not active in this MVP release."
      );
    },
  };
}

export function createKokoroTtsStub(): VoiceTextToSpeechProvider {
  return {
    id: "kokoro-tts",
    isConfigured: false,
    async synthesizeSpeech() {
      throw new Error(
        "Text-to-speech pipeline is not active in this MVP release."
      );
    },
  };
}

export interface AvatarSessionFrame {
  state: AvatarVisualState;
  lipSyncIntensity: number; // 0..1 when Phase 5 audio playback drives visemes
}

export function getFutureAvatarCapabilities(): AvatarCapabilityDescriptor {
  return {
    isEnabled: false,
    supportedStates: ["idle", "listening", "speaking", "thinking"],
    supportsLipSync: false,
  };
}
