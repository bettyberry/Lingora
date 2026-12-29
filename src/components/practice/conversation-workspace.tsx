"use client";

import {
  AlertCircle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  StopCircle,
  Target,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AvatarStage } from "@/components/practice/avatar-stage";
import { UserAvatarBadge } from "@/components/providers/user-avatar-provider";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  INTERVIEW_EXPERIENCE_LEVELS,
  INTERVIEW_FIELDS,
  isInterviewScenario,
  type InterviewAssessment,
  type InterviewCoaching,
} from "@/lib/ai/interview";
import {
  DEFAULT_PERSONAS,
  formatLevelLabel,
  getLanguageName,
  PROFICIENCY_LEVELS,
} from "@/lib/constants/catalog";
import { sendMessageSchema } from "@/lib/validation/schemas";
import type {
  Assessment,
  Conversation,
  ConversationMode,
  Message,
  ProficiencyLevel,
  SuggestedVocabularyItem,
} from "@/types/domain";

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface ConversationWorkspaceProps {
  initialConversation: Conversation;
  initialMessages: Message[];
  initialAssessment: Assessment | null;
  suggestedStarters: string[];
  learningObjectives: string[];
  scenarioSlug: string;
  partnerName: string;
  partnerRole: string;
  partnerSlug: string;
  partnerGender: "girl" | "boy";
  partnerAvatarUrl: string;
  initialMode?: ConversationMode;
  previewMode?: boolean;
}

export function ConversationWorkspace({
  initialConversation,
  initialMessages,
  initialAssessment,
  suggestedStarters,
  learningObjectives,
  scenarioSlug,
  partnerName,
  partnerRole,
  partnerSlug,
  partnerGender,
  partnerAvatarUrl,
  initialMode = "text",
  previewMode = false,
}: ConversationWorkspaceProps) {
  const router = useRouter();
  const [conversation, setConversation] = useState(initialConversation);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [assessment, setAssessment] = useState<Assessment | null>(
    initialAssessment
  );
  const [activePartnerSlug, setActivePartnerSlug] = useState(partnerSlug);
  const [activePartnerName, setActivePartnerName] = useState(partnerName);
  const [activePartnerRole, setActivePartnerRole] = useState(partnerRole);
  const [activePartnerGender, setActivePartnerGender] = useState<"girl" | "boy">(
    partnerGender
  );
  const [activeAvatarUrl, setActiveAvatarUrl] = useState(partnerAvatarUrl);
  const [conversationMode, setConversationMode] =
    useState<ConversationMode>(initialMode);

  const [draft, setDraft] = useState("");
  const [lastInputModality, setLastInputModality] = useState<"text" | "voice">(
    "text"
  );
  const [requestExplanation, setRequestExplanation] = useState(false);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [updatingConfig, setUpdatingConfig] = useState(false);
  const [showObjectives, setShowObjectives] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestedVocab, setSuggestedVocab] = useState<SuggestedVocabularyItem[]>([]);
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});
  const [interviewCoachingByMsg, setInterviewCoachingByMsg] = useState<
    Record<string, InterviewCoaching>
  >({});
  const [interviewAssessment, setInterviewAssessment] =
    useState<InterviewAssessment | null>(null);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [selectedExperienceId, setSelectedExperienceId] = useState<string | null>(
    null
  );

  const isInterview = isInterviewScenario(scenarioSlug, conversation.title);

  // Sync saved state whenever switching between previous chats
  useEffect(() => {
    setConversation(initialConversation);
    setMessages(initialMessages);
    setAssessment(initialAssessment);
    setActivePartnerSlug(partnerSlug);
    setActivePartnerName(partnerName);
    setActivePartnerRole(partnerRole);
    setActivePartnerGender(partnerGender);
    setActiveAvatarUrl(partnerAvatarUrl);
    setDraft("");
    setSuggestedVocab([]);
    setInterviewCoachingByMsg({});
    setInterviewAssessment(null);
    setError(null);
  }, [
    initialConversation,
    initialMessages,
    initialAssessment,
    partnerSlug,
    partnerName,
    partnerRole,
    partnerGender,
    partnerAvatarUrl,
  ]);

  // Voice capabilities & state (never prompts mic permission until user clicks Start speaking)
  const [sttSupported, setSttSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [micPermission, setMicPermission] = useState<
    "prompt" | "granted" | "denied" | "unsupported"
  >("prompt");
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechBoundaryTick, setSpeechBoundaryTick] = useState(0);
  const [autoSpeak, setAutoSpeak] = useState(initialMode !== "text");
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Confidence check-in inside session reflection
  const [confidenceScore, setConfidenceScore] = useState<number | null>(null);
  const [confidenceSaved, setConfidenceSaved] = useState(false);
  const [savingConfidence, setSavingConfidence] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const voiceTranscriptRef = useRef("");
  const voiceInterimRef = useRef("");
  const shouldKeepListeningRef = useRef(false);
  const sendOnStopRef = useRef(true);
  const handleSendRef = useRef<
    ((textOverride?: string, modalityOverride?: "text" | "voice") => Promise<void>) | null
  >(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, assessment]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const hasStt = Boolean(
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
    );
    const hasTts = "speechSynthesis" in window;

    setSttSupported(hasStt);
    setTtsSupported(hasTts);

    if (!hasStt) {
      setMicPermission("unsupported");
      return;
    }

    if ("permissions" in navigator && typeof navigator.permissions.query === "function") {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((status) => {
          if (
            status.state === "granted" ||
            status.state === "denied" ||
            status.state === "prompt"
          ) {
            setMicPermission(status.state);
          }
          status.onchange = () => {
            if (
              status.state === "granted" ||
              status.state === "denied" ||
              status.state === "prompt"
            ) {
              setMicPermission(status.state);
            }
          };
        })
        .catch(() => {
          // Keep default prompt state when Permissions API does not expose microphone
        });
    }

    return () => {
      shouldKeepListeningRef.current = false;
      sendOnStopRef.current = false;
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const isCompleted = conversation.status === "completed" || assessment !== null;
  const targetLangName = getLanguageName(conversation.targetLanguageCode);
  const explanationLangName = getLanguageName(
    conversation.explanationLanguageCode
  );
  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const voiceTurnsUsed = messages.some(
    (m) => m.role === "user" && m.modality === "voice"
  );
  const gentleTurnGoal = 5;
  const progressPercent = isCompleted
    ? 100
    : Math.min(100, Math.round((userTurnCount / gentleTurnGoal) * 100));

  function stopSpeakingAudio() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Text-to-speech playback is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();
    if (typeof window.speechSynthesis.resume === "function") {
      window.speechSynthesis.resume();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = conversation.difficultyLevel === "beginner" ? 0.88 : 0.96;
    utterance.pitch = activePartnerGender === "girl" ? 1.08 : 0.92;

    const voices = window.speechSynthesis.getVoices();
    const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
    if (englishVoices.length > 0) {
      const genderHints =
        activePartnerGender === "girl"
          ? ["female", "samantha", "victoria", "zira", "aria", "jenny", "karen"]
          : ["male", "daniel", "alex", "david", "guy", "mark", "ryan"];
      const preferred = englishVoices.find((v) =>
        genderHints.some((hint) => v.name.toLowerCase().includes(hint))
      );
      if (preferred) {
        utterance.voice = preferred;
      }
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onboundary = () => setSpeechBoundaryTick((t) => t + 1);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function handleModeChange(nextMode: ConversationMode) {
    setConversationMode(nextMode);
    if (nextMode === "voice" || nextMode === "video") {
      setAutoSpeak(true);
    } else {
      stopListening({ sendOnStop: false });
      stopSpeakingAudio();
    }
  }

  function startListening() {
    if (typeof window === "undefined") return;
    setVoiceNotice(null);

    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const RecognitionCtor =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setSttSupported(false);
      setMicPermission("unsupported");
      setVoiceNotice(
        "Speech-to-text is not supported in this browser. You can continue comfortably in text mode."
      );
      return;
    }

    stopSpeakingAudio();
    voiceTranscriptRef.current = "";
    voiceInterimRef.current = "";
    shouldKeepListeningRef.current = true;
    sendOnStopRef.current = true;

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = "en-US";
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        setIsListening(true);
        setMicPermission("granted");
        const combined = [voiceTranscriptRef.current, voiceInterimRef.current]
          .filter(Boolean)
          .join(" ")
          .trim();
        setInterimTranscript(combined);
      };

      recognition.onresult = (event) => {
        let finalChunk = "";
        let interimChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          if (!res) continue;
          const transcriptText = res[0]?.transcript ?? "";
          if (res.isFinal) {
            finalChunk += transcriptText;
          } else {
            interimChunk += transcriptText;
          }
        }
        if (finalChunk.trim()) {
          voiceTranscriptRef.current = voiceTranscriptRef.current
            ? `${voiceTranscriptRef.current} ${finalChunk.trim()}`
            : finalChunk.trim();
          if (conversationMode === "text") {
            setDraft((prev) =>
              prev.trim() ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()
            );
          }
          setLastInputModality("voice");
        }
        voiceInterimRef.current = interimChunk.trim();
        const combined = [voiceTranscriptRef.current, voiceInterimRef.current]
          .filter(Boolean)
          .join(" ")
          .trim();
        setInterimTranscript(combined);
      };

      recognition.onerror = (event) => {
        if (event.error === "no-speech" && shouldKeepListeningRef.current) {
          // Learner paused to think or breathe — keep listening seamlessly.
          return;
        }
        if (event.error === "aborted") {
          return;
        }
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          shouldKeepListeningRef.current = false;
          sendOnStopRef.current = false;
          setIsListening(false);
          setInterimTranscript("");
          voiceTranscriptRef.current = "";
          voiceInterimRef.current = "";
          setMicPermission("denied");
          setVoiceNotice(
            "Microphone access was denied. Enable microphone permission in your browser settings or type below."
          );
        } else {
          shouldKeepListeningRef.current = false;
          setIsListening(false);
          setInterimTranscript("");
          setVoiceNotice(
            "Voice recognition could not complete. You can retry or continue typing."
          );
        }
      };

      recognition.onend = () => {
        if (shouldKeepListeningRef.current) {
          // Browser auto-stopped after a pause; seamlessly resume and keep transcript.
          try {
            recognition.start();
            return;
          } catch {
            shouldKeepListeningRef.current = false;
          }
        }

        setIsListening(false);
        setInterimTranscript("");
        const shouldSend = sendOnStopRef.current;
        sendOnStopRef.current = true;
        const spoken = [voiceTranscriptRef.current, voiceInterimRef.current]
          .filter(Boolean)
          .join(" ")
          .trim();
        voiceTranscriptRef.current = "";
        voiceInterimRef.current = "";
        if (
          shouldSend &&
          spoken &&
          conversationMode !== "text" &&
          handleSendRef.current
        ) {
          void handleSendRef.current(spoken, "voice");
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      shouldKeepListeningRef.current = false;
      setIsListening(false);
      setVoiceNotice("Unable to start voice recognition. Continuing in text mode.");
    }
  }

  function stopListening(options?: { sendOnStop?: boolean }) {
    shouldKeepListeningRef.current = false;
    sendOnStopRef.current = options?.sendOnStop ?? true;
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript("");
  }

  async function handleConfigUpdate(updates: {
    difficultyLevel?: ProficiencyLevel;
    personaSlug?: string;
  }) {
    setError(null);

    if (updates.difficultyLevel) {
      setConversation((prev) => ({
        ...prev,
        difficultyLevel: updates.difficultyLevel!,
      }));
    }

    if (updates.personaSlug) {
      const chosen = DEFAULT_PERSONAS.find((p) => p.slug === updates.personaSlug);
      if (chosen) {
        setActivePartnerSlug(chosen.slug);
        setActivePartnerName(chosen.name);
        setActivePartnerRole(chosen.roleTitle);
        setActivePartnerGender(chosen.gender);
        setActiveAvatarUrl(chosen.avatarUrl);
      }
    }

    if (previewMode) return;

    setUpdatingConfig(true);
    try {
      const response = await fetch(`/api/conversations/${conversation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Unable to update conversation settings.");
      }
    } catch {
      setError("Network error updating session preferences.");
    } finally {
      setUpdatingConfig(false);
    }
  }

  async function handleSend(
    textOverride?: string,
    modalityOverride?: "text" | "voice"
  ) {
    if (sending || isCompleted) return;
    const modality = modalityOverride ?? lastInputModality;
    const parsed = sendMessageSchema.safeParse({
      content: textOverride ?? draft,
      requestExplanation,
      modality,
    });
    if (!parsed.success) {
      if ((textOverride ?? draft).trim()) {
        setError(parsed.error.issues[0]?.message ?? "Please review your message.");
      }
      return;
    }

    const content = parsed.data.content;

    if (isListening) {
      stopListening({ sendOnStop: false });
    }

    setError(null);
    setSending(true);

    try {
      if (previewMode) {
        const response = await fetch("/api/practice-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "reply",
            scenarioSlug,
            personaSlug: activePartnerSlug,
            difficultyLevel: conversation.difficultyLevel,
            explanationLanguageCode:
              conversation.explanationLanguageCode === "am" ? "am" : "en",
            history: messages
              .filter((m) => m.role === "user" || m.role === "assistant")
              .map((m) => ({
                role: m.role as "user" | "assistant",
                content: m.content,
              })),
            latestUserMessage: content,
            requestExplanation,
          }),
        });

        const data = (await response.json()) as {
          userMessage?: Message;
          assistantMessage?: Message;
          suggestedVocab?: SuggestedVocabularyItem[];
          interviewCoaching?: InterviewCoaching | null;
          error?: string;
        };

        if (!response.ok || !data.userMessage || !data.assistantMessage) {
          setError(data.error ?? "Could not send preview message.");
          return;
        }

        const userMsg: Message = { ...data.userMessage, modality };
        const aiMsg: Message = data.assistantMessage;
        setMessages((prev) => [...prev, userMsg, aiMsg]);
        if (data.interviewCoaching) {
          setInterviewCoachingByMsg((prev) => ({
            ...prev,
            [aiMsg.id]: data.interviewCoaching!,
          }));
        }
        if (data.suggestedVocab?.length) {
          setSuggestedVocab(data.suggestedVocab);
        }
        if (autoSpeak && ttsSupported) {
          speakText(aiMsg.content);
        }
        if (!textOverride) setDraft("");
        setLastInputModality("text");
        setRequestExplanation(false);
        return;
      }

      const response = await fetch(
        `/api/conversations/${conversation.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            requestExplanation,
            modality,
          }),
        }
      );

      const data = (await response.json()) as {
        userMessage?: Message;
        assistantMessage?: Message;
        suggestedVocab?: SuggestedVocabularyItem[];
        interviewCoaching?: InterviewCoaching | null;
        error?: string;
      };

      if (!response.ok || !data.userMessage || !data.assistantMessage) {
        setError(data.error ?? "Could not send message.");
        return;
      }

      setMessages((prev) => [
        ...prev,
        data.userMessage!,
        data.assistantMessage!,
      ]);
      if (data.interviewCoaching) {
        setInterviewCoachingByMsg((prev) => ({
          ...prev,
          [data.assistantMessage!.id]: data.interviewCoaching!,
        }));
      }
      if (data.suggestedVocab?.length) {
        setSuggestedVocab(data.suggestedVocab);
      }
      if (autoSpeak && ttsSupported) {
        speakText(data.assistantMessage.content);
      }
      if (!textOverride) {
        setDraft("");
      }
      setLastInputModality("text");
      setRequestExplanation(false);
    } catch {
      setError("Network error sending your message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  handleSendRef.current = handleSend;

  async function handleEndConversation() {
    if (ending || isCompleted) return;
    setError(null);
    setEnding(true);
    stopListening({ sendOnStop: false });
    stopSpeakingAudio();

    try {
      if (previewMode) {
        const response = await fetch("/api/practice-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "end",
            scenarioSlug,
            difficultyLevel: conversation.difficultyLevel,
            explanationLanguageCode:
              conversation.explanationLanguageCode === "am" ? "am" : "en",
            history: messages
              .filter((m) => m.role === "user" || m.role === "assistant")
              .map((m) => ({
                role: m.role as "user" | "assistant",
                content: m.content,
              })),
          }),
        });
        const data = (await response.json()) as {
          assessment?: Assessment;
          interviewAssessment?: InterviewAssessment | null;
          error?: string;
        };
        if (!response.ok || !data.assessment) {
          setError(data.error ?? "Unable to generate preview reflection.");
          return;
        }
        setConversation((prev) => ({ ...prev, status: "completed" }));
        setAssessment(data.assessment);
        if (data.interviewAssessment) {
          setInterviewAssessment(data.interviewAssessment);
        }
        return;
      }

      const elapsedSeconds = Math.max(
        60,
        Math.round(
          (Date.now() - new Date(conversation.startedAt).getTime()) / 1000
        )
      );

      const response = await fetch(
        `/api/conversations/${conversation.id}/end`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ durationSeconds: elapsedSeconds }),
        }
      );

      const data = (await response.json()) as {
        assessment?: Assessment;
        interviewAssessment?: InterviewAssessment | null;
        error?: string;
      };

      if (!response.ok || !data.assessment) {
        setError(data.error ?? "Unable to generate session reflection.");
        return;
      }

      setConversation((prev) => ({
        ...prev,
        status: "completed",
      }));
      setAssessment(data.assessment);
      if (data.interviewAssessment) {
        setInterviewAssessment(data.interviewAssessment);
      }
    } catch {
      setError("Network error ending conversation.");
    } finally {
      setEnding(false);
    }
  }

  async function handleRestartScenario() {
    setError(null);
    stopListening({ sendOnStop: false });
    stopSpeakingAudio();

    if (previewMode) {
      setConversation((prev) => ({
        ...prev,
        status: "active",
        startedAt: new Date().toISOString(),
      }));
      setMessages(initialMessages.slice(0, 1));
      setAssessment(null);
      setSuggestedVocab([]);
      setConfidenceScore(null);
      setConfidenceSaved(false);
      return;
    }

    setRestarting(true);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioSlug,
          difficultyLevel: conversation.difficultyLevel,
          explanationLanguageCode:
            conversation.explanationLanguageCode === "am" ? "am" : "en",
          personaSlug: activePartnerSlug,
        }),
      });
      const data = (await response.json()) as {
        conversationId?: string;
        error?: string;
      };
      if (!response.ok || !data.conversationId) {
        setError(data.error ?? "Unable to restart this scenario.");
        return;
      }
      router.push(`/practice/${data.conversationId}?mode=${conversationMode}`);
    } catch {
      setError("Network error restarting conversation.");
    } finally {
      setRestarting(false);
    }
  }

  async function handleSaveVocab(item: SuggestedVocabularyItem) {
    if (savedTerms[item.term]) return;
    if (previewMode) {
      setSavedTerms((prev) => ({ ...prev, [item.term]: true }));
      return;
    }
    try {
      const response = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: item.term,
          definition: item.definition,
          exampleSentence: item.exampleSentence,
          explanationLanguageCode: conversation.explanationLanguageCode,
          explanationTranslation: item.explanationNote || null,
          languageCode: conversation.targetLanguageCode,
          sourceConversationId: conversation.id,
        }),
      });

      if (response.ok) {
        setSavedTerms((prev) => ({ ...prev, [item.term]: true }));
      }
    } catch {
      // Non-blocking save
    }
  }

  async function handleSaveConfidence(score: number) {
    setConfidenceScore(score);
    if (previewMode) {
      setConfidenceSaved(true);
      return;
    }
    setSavingConfidence(true);
    try {
      const response = await fetch("/api/progress/confidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score,
          note: `After ${conversation.title}`,
        }),
      });
      if (response.ok) {
        setConfidenceSaved(true);
      }
    } finally {
      setSavingConfidence(false);
    }
  }

  const recommendedExercises = assessment
    ? [
      assessment.recommendedNextActivity,
      assessment.betterExpressions[0]
        ? `Say aloud twice: "${assessment.betterExpressions[0].naturalPhrase}"`
        : null,
      assessment.newVocabulary[0]
        ? `Use "${assessment.newVocabulary[0].term}" in a sentence about your own week.`
        : null,
    ].filter((item): item is string => Boolean(item))
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {previewMode ? (
        <div className="rounded-2xl border border-[#DDD4F6] bg-white/90 px-4 py-2.5 text-xs text-[#432C9E]">
          <strong>Preview session:</strong> Practise live with Lingora&apos;s local guided
          coach. Connect Supabase to save transcripts, vocabulary, and progress.
        </div>
      ) : null}

      {/* Header with Live Session Controls */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/practice"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E6E0F8] bg-[#FAF9FF] text-[#432C9E] hover:bg-[#EFEBF9]"
              aria-label="Back to scenarios"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>

            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#E6E0F8] bg-[#EFEBF9]">
              <Image
                src={activeAvatarUrl}
                alt={`${activePartnerName} avatar`}
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold text-[#1E1740]">
                  {conversation.title}
                </h1>
                <span className="rounded-full bg-[#EFEBF9] px-2.5 py-0.5 text-[11px] font-semibold text-[#432C9E]">
                  {formatLevelLabel(conversation.difficultyLevel)}
                </span>
              </div>
              <p className="text-xs text-[#5C567A]">
                {activePartnerName} · {activePartnerRole}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher: Text / Voice / Video */}
            <div
              className="inline-flex items-center rounded-full border border-[#E6E0F8] bg-[#FAF9FF] p-0.5 text-[11px] font-semibold"
              role="group"
              aria-label="Conversation mode"
            >
              {(
                [
                  { id: "text", label: "Text", icon: MessageSquare },
                  { id: "voice", label: "Voice", icon: Mic },
                  { id: "video", label: "Video", icon: Video },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = conversationMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleModeChange(item.id)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${active
                      ? "bg-[#653AE4] text-white"
                      : "text-[#5C567A] hover:text-[#1E1740]"
                      }`}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {isSpeaking ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={stopSpeakingAudio}
              >
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                Stop audio
              </Button>
            ) : null}

            {!isCompleted ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleEndConversation}
                disabled={ending}
              >
                <StopCircle className="h-3.5 w-3.5 text-[#6B4CE6]" aria-hidden="true" />
                {ending ? "Wrapping up..." : "End session"}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRestartScenario}
                disabled={restarting}
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#6B4CE6]" aria-hidden="true" />
                {restarting ? "Restarting..." : "Restart"}
              </Button>
            )}
          </div>
        </div>

        {/* Adjustable Difficulty, Tutor Personality & Voice Auto-speak */}
        {!isCompleted ? (
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#F1ECFD] pt-3 text-xs">
            <label className="inline-flex items-center gap-1.5 text-[#5C567A]">
              <span>Level:</span>
              <select
                aria-label="Adjust conversation difficulty"
                disabled={updatingConfig}
                value={conversation.difficultyLevel}
                onChange={(e) =>
                  void handleConfigUpdate({
                    difficultyLevel: e.target.value as ProficiencyLevel,
                  })
                }
                className="rounded-full border border-[#E6E0F8] bg-[#FAF9FF] px-2.5 py-1 text-xs font-semibold text-[#1E1740]"
              >
                {PROFICIENCY_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[#5C567A]">
              <span>Avatar:</span>
              <select
                aria-label="Select AI avatar"
                disabled={updatingConfig}
                value={activePartnerSlug}
                onChange={(e) =>
                  void handleConfigUpdate({ personaSlug: e.target.value })
                }
                className="rounded-full border border-[#E6E0F8] bg-[#FAF9FF] px-2.5 py-1 text-xs font-semibold text-[#1E1740]"
              >
                {DEFAULT_PERSONAS.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            {ttsSupported ? (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E0F8] bg-[#FAF9FF] px-3 py-1 font-semibold text-[#432C9E]">
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#6B4CE6]"
                />
                <span>Auto-speak AI replies</span>
              </label>
            ) : null}

            {learningObjectives.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowObjectives((prev) => !prev)}
                className="ml-auto inline-flex cursor-pointer items-center gap-1 font-semibold text-[#653AE4] hover:underline"
              >
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
                {showObjectives ? "Hide goals" : "Session goals"}
              </button>
            ) : null}
          </div>
        ) : null}

        {showObjectives && learningObjectives.length > 0 ? (
          <ul className="mt-3 space-y-1 rounded-2xl bg-[#FAF9FF] px-4 py-3 text-xs text-[#453E63]">
            {learningObjectives.map((obj) => (
              <li key={obj} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#653AE4]"
                  aria-hidden="true"
                />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-3.5 flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFEBF9]"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Conversation session progress"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6B4CE6] to-[#8C6FF7] transition-all duration-300"
              style={{ width: `${Math.max(8, progressPercent)}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold text-[#5C567A]">
            {isCompleted
              ? "Reflected"
              : `${userTurnCount} / ${gentleTurnGoal} turns`}
          </span>
        </div>
      </Card>

      {/* Animated Avatar Stage for Voice & Video Conversation Modes */}
      {!isCompleted ? (
        <AvatarStage
          mode={conversationMode}
          partnerSlug={activePartnerSlug}
          partnerName={activePartnerName}
          partnerGender={activePartnerGender}
          partnerRole={activePartnerRole}
          avatarUrl={activeAvatarUrl}
          latestPartnerText={
            [...messages].reverse().find((m) => m.role === "assistant")?.content ??
            ""
          }
          isListening={isListening}
          isSpeaking={isSpeaking}
          isThinking={sending}
          speechBoundaryTick={speechBoundaryTick}
          interimTranscript={interimTranscript}
          sttSupported={sttSupported}
          ttsSupported={ttsSupported}
          micDenied={micPermission === "denied"}
          onStartListening={startListening}
          onStopListening={stopListening}
          onReplayLast={() => {
            const lastAi = [...messages]
              .reverse()
              .find((m) => m.role === "assistant");
            if (lastAi) speakText(lastAi.content);
          }}
          onStopAudio={stopSpeakingAudio}
        />
      ) : null}

      {/* Chat Messages */}
      <Card className="rounded-[26px] p-4 sm:p-6">
        <div
          className="max-h-[480px] space-y-4 overflow-y-auto pr-1"
          aria-live="polite"
          aria-label="Conversation messages"
        >
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`flex max-w-[90%] items-end gap-2 sm:max-w-[80%] ${isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                >
                  {isUser ? (
                    <UserAvatarBadge
                      sizeClass="h-8 w-8"
                      textClass="text-[11px]"
                      pxSize={32}
                      fallbackText="You"
                      alt="Your profile picture"
                    />
                  ) : (
                    <span
                      className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#E6E0F8] bg-[#EFEBF9]"
                      aria-hidden="true"
                    >
                      <Image
                        src={activeAvatarUrl}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-cover"
                      />
                    </span>
                  )}

                  <div
                    className={`min-w-0 break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed sm:px-4 sm:py-3 ${isUser
                      ? "rounded-br-xs bg-gradient-to-r from-[#6B4CE6] to-[#7D5FF0] text-white shadow-xs"
                      : "rounded-bl-xs bg-[#EFEBF9] text-[#1E1740]"
                      }`}
                  >
                    {msg.content}
                    {isUser && msg.modality === "voice" ? (
                      <span className="mt-1 block text-[10px] text-[#E6DDFC]">
                        Spoken via voice
                      </span>
                    ) : null}
                  </div>

                  {!isUser && ttsSupported ? (
                    <button
                      type="button"
                      onClick={() => speakText(msg.content)}
                      aria-label={`Listen to ${activePartnerName}'s message`}
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F4EFFE] text-[#653AE4] transition-colors hover:bg-[#E7DDFC]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                {!isUser &&
                (interviewCoachingByMsg[msg.id] ||
                  msg.gentleCorrection ||
                  msg.explanationNote) ? (
                  (() => {
                    const coaching = interviewCoachingByMsg[msg.id];
                    if (
                      isInterview &&
                      coaching &&
                      (coaching.technicalNote ||
                        coaching.betterExpression ||
                        coaching.technicalScore ||
                        coaching.englishScore)
                    ) {
                      return (
                        <div className="ml-0 mt-2.5 grid w-full gap-2 rounded-2xl border border-[#DCD2FA] bg-[#FAF8FF] p-3 text-xs sm:ml-10 sm:w-auto sm:max-w-[88%] sm:grid-cols-2">
                          {coaching.technicalNote || coaching.technicalScore ? (
                            <div className="rounded-xl bg-white p-2.5 border border-[#EFEBF9]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#432C9E]">
                                  Technical Check
                                </span>
                                {coaching.technicalScore ? (
                                  <span className="rounded-full bg-[#EFEBF9] px-2 py-0.5 text-[10px] font-bold text-[#432C9E]">
                                    {coaching.technicalScore}/5
                                  </span>
                                ) : null}
                              </div>
                              {coaching.technicalNote ? (
                                <p className="mt-1 leading-relaxed text-[#453E63]">
                                  {coaching.technicalNote}
                                </p>
                              ) : null}
                            </div>
                          ) : null}

                          {coaching.betterExpression ||
                          coaching.englishScore ||
                          msg.gentleCorrection ? (
                            <div className="rounded-xl bg-white p-2.5 border border-[#EFEBF9]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#653AE4]">
                                  Professional English
                                </span>
                                {coaching.englishScore ? (
                                  <span className="rounded-full bg-[#F3EFFF] px-2 py-0.5 text-[10px] font-bold text-[#653AE4]">
                                    {coaching.englishScore}/5
                                  </span>
                                ) : null}
                              </div>
                              {coaching.originalPhrase ? (
                                <p className="mt-1 text-[11px] text-[#7A7299] line-through">
                                  &ldquo;{coaching.originalPhrase}&rdquo;
                                </p>
                              ) : null}
                              <p className="mt-0.5 font-semibold text-[#1E1740]">
                                {coaching.betterExpression || msg.gentleCorrection}
                              </p>
                              {coaching.whyItHelps ? (
                                <p className="mt-1 text-[11px] text-[#5C567A]">
                                  {coaching.whyItHelps}
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      );
                    }

                    return (
                      <div className="ml-0 mt-2 w-full max-w-full rounded-2xl border border-[#DDD4F6] bg-[#FAF9FF] px-3.5 py-2.5 text-xs leading-relaxed text-[#432C9E] sm:ml-10 sm:w-auto sm:max-w-[85%]">
                        {msg.gentleCorrection ? (
                          <p className="font-semibold">{msg.gentleCorrection}</p>
                        ) : null}
                        {msg.explanationNote ? (
                          <p className="mt-1 flex items-start gap-1.5 text-[#5C567A]">
                            <span>{msg.explanationNote}</span>
                          </p>
                        ) : null}
                      </div>
                    );
                  })()
                ) : null}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Suggested vocabulary */}
        {suggestedVocab.length > 0 && !isCompleted ? (
          <div className="mt-5 border-t border-[#EFEBF9] pt-4">
            <p className="text-xs font-semibold text-[#6B4CE6]">
              Useful phrases from this turn
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {suggestedVocab.map((item) => {
                const isSaved = Boolean(savedTerms[item.term]);
                return (
                  <div
                    key={item.term}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#1E1740]">{item.term}</p>
                      <p className="mt-0.5 text-[#5C567A]">{item.definition}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveVocab(item)}
                      disabled={isSaved}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${isSaved
                        ? "bg-[#EFEBF9] text-[#6B4CE6]"
                        : "border border-[#DCD4F4] bg-white text-[#1E1740] hover:bg-[#EFEBF9]"
                        }`}
                    >
                      {isSaved ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Saved
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-3 w-3" aria-hidden="true" />
                          Save
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Interview Field Personalization Quick Picks (Interview scenario only) */}
        {isInterview && !isCompleted && userTurnCount === 0 ? (
          <div className="mt-5 space-y-3 border-t border-[#EFEBF9] pt-4">
            <div>
              <p className="text-xs font-bold text-[#432C9E]">
                Choose a field to practice (or just speak / type your role):
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {INTERVIEW_FIELDS.map((field) => {
                  const active = selectedFieldId === field.id;
                  return (
                    <button
                      key={field.id}
                      type="button"
                      onClick={() => {
                        setSelectedFieldId(field.id);
                        const expLabel = INTERVIEW_EXPERIENCE_LEVELS.find(
                          (e) => e.id === selectedExperienceId
                        )?.label;
                        const text =
                          field.id === "other"
                            ? field.starterReply
                            : expLabel
                            ? `I would like to practice a ${field.label} interview. My experience level is ${expLabel}.`
                            : field.starterReply;
                        setDraft(text);
                        setLastInputModality("text");
                      }}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#653AE4] bg-[#653AE4] text-white"
                          : "border-[#DCD4F4] bg-white text-[#432C9E] hover:bg-[#EFEBF9]"
                      }`}
                    >
                      {field.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-[#5C567A]">
                Experience level (optional):
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {INTERVIEW_EXPERIENCE_LEVELS.map((exp) => {
                  const active = selectedExperienceId === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        setSelectedExperienceId(exp.id);
                        const field = INTERVIEW_FIELDS.find(
                          (f) => f.id === selectedFieldId
                        );
                        if (field && field.id !== "other") {
                          setDraft(
                            `I would like to practice a ${field.label} interview. My experience level is ${exp.label}.`
                          );
                          setLastInputModality("text");
                        }
                      }}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? "border-[#653AE4] bg-[#EFEBF9] text-[#432C9E]"
                          : "border-[#E6E0F8] bg-[#FAF9FF] text-[#5C567A] hover:bg-[#EFEBF9]"
                      }`}
                    >
                      {exp.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : !isCompleted && messages.length <= 2 && suggestedStarters.length > 0 ? (
          <div className="mt-5 border-t border-[#EFEBF9] pt-4">
            <p className="text-xs font-medium text-[#5C567A]">
              Suggested starters:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedStarters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => {
                    setDraft(starter);
                    setLastInputModality("text");
                  }}
                  className="cursor-pointer rounded-full border border-[#DCD4F4] bg-white px-3.5 py-1.5 text-left text-xs font-semibold text-[#432C9E] transition-colors hover:bg-[#EFEBF9]"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Composer with Voice + Text Fallback */}
        {!isCompleted ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="mt-5 border-t border-[#EFEBF9] pt-4"
          >
            {error ? (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-2xl border border-[#D94A4A]/30 bg-[#D94A4A]/8 p-3 text-xs text-[#9B2C2C]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            {voiceNotice ? (
              <div className="mb-3 rounded-2xl border border-[#DDD4F6] bg-[#FAF9FF] px-3.5 py-2.5 text-xs text-[#432C9E]">
                {voiceNotice}
              </div>
            ) : null}

            {isListening ? (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-[#CBB9FA] bg-[#F4EFFE] px-4 py-2.5 text-xs text-[#432C9E]">
                <span className="font-semibold">
                  Listening...{" "}
                  {interimTranscript
                    ? `"${interimTranscript}"`
                    : `Speak naturally in ${targetLangName}`}
                </span>
                <button
                  type="button"
                  onClick={() => stopListening()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1 font-bold text-[#653AE4]"
                >
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  Stop speaking
                </button>
              </div>
            ) : null}

            <div className="flex items-end gap-2 rounded-[26px] border border-[#DDD4F6] bg-[#FAF9FF] p-2">
              <button
                type="button"
                onClick={() => (isListening ? stopListening() : startListening())}
                disabled={sending || micPermission === "denied"}
                title={
                  !sttSupported
                    ? "Speech recognition unavailable in this browser — type below"
                    : micPermission === "denied"
                      ? "Microphone permission denied in browser settings"
                      : isListening
                        ? "Stop speaking"
                        : "Start speaking"
                }
                aria-label={isListening ? "Stop speaking" : "Start speaking"}
                className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all disabled:cursor-not-allowed disabled:opacity-45 ${isListening
                  ? "bg-[#D94A4A] text-white shadow-sm"
                  : sttSupported
                    ? "bg-[#EFEBF9] text-[#653AE4] hover:bg-[#E2D9FA]"
                    : "bg-[#EFEBF9] text-[#8E87AB]"
                  }`}
              >
                {isListening ? (
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : sttSupported && micPermission !== "denied" ? (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <label htmlFor="message-input" className="sr-only">
                Write your reply in {targetLangName}
              </label>
              <textarea
                id="message-input"
                rows={2}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setLastInputModality("text");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={
                  sttSupported && micPermission !== "denied"
                    ? `Speak or type in ${targetLangName}...`
                    : `Type in ${targetLangName}...`
                }
                className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-[#1E1740] placeholder:text-[#8E87AB] focus:outline-none"
              />

              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#6B4CE6] to-[#7D5FF0] text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-45"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#5C567A]">
                <input
                  type="checkbox"
                  checked={requestExplanation}
                  onChange={(e) => setRequestExplanation(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#6B4CE6]"
                />
                <HelpCircle className="h-3.5 w-3.5 text-[#6B4CE6]" aria-hidden="true" />
                Explain this turn in {explanationLangName}
              </label>

              {sending ? (
                <span className="text-xs font-medium text-[#6B4CE6]">
                  {activePartnerName} is replying...
                </span>
              ) : null}
            </div>
          </form>
        ) : null}
      </Card>

      {/* End-of-Session Reflection */}
      {assessment ? (
        <Card tone="sand" className="p-6 sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-[#6B4CE6]" aria-hidden="true" />
              <div>
                <h2 className="text-2xl font-bold text-[#1E1740]">
                  Session Reflection
                </h2>
                <p className="text-sm text-[#5C567A]">
                  {assessment.encouragementSummary}
                </p>
              </div>
            </div>
            <LinkButton href="/vocabulary" variant="outline" size="sm">
              Vocabulary notebook
            </LinkButton>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Conversation strengths
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#453E63]">
                {assessment.whatWentWell.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B4CE6]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Better alternative expressions
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                {assessment.betterExpressions.map((expr, idx) => (
                  <li key={idx} className="rounded-xl bg-[#FAF9FF] p-3">
                    <p className="text-xs font-semibold text-[#6B4CE6]">
                      {expr.context}
                    </p>
                    <p className="mt-1 font-bold text-[#1E1740]">
                      “{expr.naturalPhrase}”
                    </p>
                    <p className="mt-1 text-xs text-[#5C567A]">
                      {expr.whyItHelps}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Areas to strengthen &amp; corrections
              </h3>
              {assessment.importantMistakes.length === 0 ? (
                <p className="mt-3 text-sm text-[#5C567A]">
                  Nothing stood out as blocking understanding—your ideas came through
                  clearly.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5 text-sm">
                  {assessment.importantMistakes.map((mistake, idx) => (
                    <li key={idx} className="rounded-xl bg-[#FAF9FF] p-3">
                      <p className="text-xs text-[#5C567A]">
                        You wrote: <span className="italic">{mistake.original}</span>
                      </p>
                      <p className="mt-1 font-bold text-[#1E1740]">
                        {mistake.gentleNote}
                      </p>
                      <p className="mt-1 text-xs text-[#5C567A]">
                        {mistake.explanation}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 rounded-xl bg-[#FAF9FF] p-3 text-xs text-[#5C567A]">
                <p className="font-bold text-[#1E1740]">
                  Pronunciation &amp; speaking clarity
                </p>
                <p className="mt-1 leading-relaxed">
                  {voiceTurnsUsed
                    ? "You practised spoken turns via speech recognition. Replay any tutor message with the Listen button and shadow the rhythm at your own pace."
                    : sttSupported
                      ? "This session used text input, so acoustic pronunciation wasn't measured. Tap the microphone in your next session to practise speaking aloud."
                      : "Acoustic pronunciation scoring isn't supported in this browser; use the Listen buttons on tutor replies to shadow natural rhythm."}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Grammar tips &amp; recommended exercises
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#453E63]">
                {assessment.grammarSuggestions.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB020]" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl bg-[#EFEBF9] p-3.5 text-xs text-[#432C9E]">
                <p className="font-bold">Recommended exercises</p>
                <ul className="mt-1.5 space-y-1.5 leading-relaxed">
                  {recommendedExercises.map((exercise, idx) => (
                    <li key={idx}>• {exercise}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {isInterview && interviewAssessment ? (
            <div className="mt-5 space-y-4 rounded-2xl border border-[#D8CCF9] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#1E1740]">
                  Personalized Mock Interview Assessment
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[#EFEBF9] px-2.5 py-0.5 text-[11px] font-bold text-[#432C9E]">
                    {interviewAssessment.fieldDetected}
                  </span>
                  <span className="rounded-full bg-[#FAF9FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#5C567A] border border-[#E6E0F8]">
                    {interviewAssessment.experienceDetected}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 text-xs">
                {[
                  { label: "Technical Knowledge", text: interviewAssessment.technicalKnowledge },
                  { label: "English Grammar", text: interviewAssessment.englishGrammar },
                  { label: "Professional Vocabulary", text: interviewAssessment.professionalVocabulary },
                  { label: "Communication Clarity", text: interviewAssessment.communicationClarity },
                  { label: "Answer Structure", text: interviewAssessment.answerStructure },
                ]
                  .filter((item) => Boolean(item.text))
                  .map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[#EFEBF9] bg-[#FAF9FF] p-3"
                    >
                      <p className="font-bold text-[#432C9E]">{item.label}</p>
                      <p className="mt-1 leading-relaxed text-[#453E63]">
                        {item.text}
                      </p>
                    </div>
                  ))}
              </div>

              {interviewAssessment.topicsToStudy.length > 0 ? (
                <div>
                  <p className="text-xs font-bold text-[#1E1740]">
                    Technical topics to study next
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {interviewAssessment.topicsToStudy.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-full border border-[#DCD4F4] bg-[#F6F4FF] px-3 py-1 text-[11px] font-semibold text-[#432C9E]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {interviewAssessment.weakAnswerRewrites.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#1E1740]">
                    Improved examples of your answers
                  </p>
                  {interviewAssessment.weakAnswerRewrites.map((rw, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#E6E0F8] bg-[#FAF9FF] p-3.5 text-xs"
                    >
                      <p className="text-[#7A7299] line-through">
                        &ldquo;{rw.originalAnswer}&rdquo;
                      </p>
                      <p className="mt-1 font-semibold text-[#1E1740]">
                        &ldquo;{rw.improvedAnswer}&rdquo;
                      </p>
                      <p className="mt-1 text-[11px] text-[#5C567A]">
                        {rw.whyItIsStronger}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {interviewAssessment.practicalExercises.length > 0 ? (
                <div className="rounded-xl bg-[#EFEBF9] p-3.5 text-xs text-[#432C9E]">
                  <p className="font-bold">Practical exercises</p>
                  <ul className="mt-1.5 space-y-1">
                    {interviewAssessment.practicalExercises.map((ex, idx) => (
                      <li key={idx}>• {ex}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {assessment.newVocabulary.length > 0 ? (
            <div className="mt-5 rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                New vocabulary to keep
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {assessment.newVocabulary.map((vocab) => {
                  const isSaved = Boolean(savedTerms[vocab.term]);
                  return (
                    <div
                      key={vocab.term}
                      className="flex flex-col justify-between rounded-2xl border border-[#E8E2FA] bg-[#FAF9FF] p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#1E1740]">
                          {vocab.term}
                        </p>
                        <p className="mt-1 text-xs text-[#453E63]">
                          {vocab.definition}
                        </p>
                        <p className="mt-1.5 text-xs italic text-[#5C567A]">
                          “{vocab.exampleSentence}”
                        </p>
                        {vocab.explanationNote ? (
                          <p className="mt-1.5 text-xs font-medium text-[#6B4CE6]">
                            {vocab.explanationNote}
                          </p>
                        ) : null}
                      </div>
                      <div className="mt-3">
                        <Button
                          type="button"
                          variant={isSaved ? "secondary" : "outline"}
                          size="sm"
                          disabled={isSaved}
                          onClick={() => handleSaveVocab(vocab)}
                        >
                          {isSaved ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Saved
                            </>
                          ) : (
                            <>
                              <BookmarkPlus
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Save word
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Quick Confidence Self-Assessment */}
          <div className="mt-5 rounded-2xl border border-[#E6E0F8] bg-white p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#1E1740]">
                  How confident did you feel in this conversation?
                </h3>
                <p className="mt-0.5 text-xs text-[#5C567A]">
                  Self-check-ins help track your speaking comfort over time.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    disabled={savingConfidence}
                    onClick={() => void handleSaveConfidence(score)}
                    className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border text-xs font-bold transition-colors ${confidenceScore === score
                      ? "border-[#653AE4] bg-[#653AE4] text-white"
                      : "border-[#E6E0F8] bg-[#FAF9FF] text-[#1E1740] hover:bg-[#EFEBF9]"
                      }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>
            {confidenceSaved ? (
              <p className="mt-2 text-xs font-semibold text-[#653AE4]">
                Confidence check-in saved ({confidenceScore}/5).
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
            <Link href="/dashboard" className="font-semibold text-[#6B4CE6] hover:underline">
              ← Return to Home
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleRestartScenario}
                disabled={restarting}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {restarting ? "Restarting..." : "Restart this scenario"}
              </Button>
              <LinkButton href="/practice">Start a new topic</LinkButton>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
