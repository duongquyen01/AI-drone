import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { soundEngine } from "./audio/soundEngine.ts";
import { DroneArenaCanvas, type JoystickVector } from "./components/DroneArenaCanvas.tsx";
import { FlightHUD } from "./components/FlightHUD.tsx";
import { LeaderboardModal } from "./components/LeaderboardModal.tsx";
import { LobbySetup } from "./components/LobbySetup.tsx";
import { QuestionManagerModal } from "./components/QuestionManagerModal.tsx";
import { QuizModal } from "./components/QuizModal.tsx";
import { VirtualJoystick } from "./components/VirtualJoystick.tsx";
import {
  OFFLINE_ELEMENTARY_AI_QUESTIONS,
  pickQuestionsFromPool,
} from "./data/offlineQuestions.ts";
import {
  CHARACTER_PRESETS,
  FLIGHT_SECONDS_CORRECT,
  QUIZ_CORRECT_BONUS,
  type CustomQuestionSet,
  type FlightHudState,
  type GameMode,
  type GamePhase,
  type QuestionSource,
  type QuizQuestion,
  type Team,
  type TurnSummaryData,
} from "./types/game.ts";

const BEST_SCORE_STORAGE_KEY = "nong_trai_ai_best_solo_score";
const LEGACY_CUSTOM_QUESTIONS_STORAGE_KEY = "nong_trai_ai_custom_questions_v1";
const CUSTOM_SETS_STORAGE_KEY = "nong_trai_ai_custom_question_sets_v2";
const SELECTED_SET_STORAGE_KEY = "nong_trai_ai_selected_set_id_v2";

function buildInitialTeams(): Team[] {
  return CHARACTER_PRESETS.slice(0, 9).map((preset, idx) => ({
    id: idx + 1,
    characterId: preset.id,
    name: preset.name,
    avatar: preset.avatar,
    color: preset.color,
    badgeTextColor: preset.badgeTextColor,
    score: 0,
    plantsWatered: 0,
    correctAnswers: 0,
    totalAnswers: 0,
  }));
}

function readSavedBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

function isValidQuizQuestion(q: unknown): q is QuizQuestion {
  if (!q || typeof q !== "object") return false;
  const rec = q as Record<string, unknown>;
  return (
    typeof rec.id === "string" &&
    typeof rec.question === "string" &&
    Array.isArray(rec.options) &&
    rec.options.length >= 2 &&
    typeof rec.correctIndex === "number" &&
    rec.correctIndex >= 0 &&
    rec.correctIndex < rec.options.length
  );
}

function readSavedCustomSets(): CustomQuestionSet[] {
  try {
    const rawV2 = localStorage.getItem(CUSTOM_SETS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is CustomQuestionSet => {
            if (!item || typeof item !== "object") return false;
            const rec = item as Record<string, unknown>;
            return (
              typeof rec.id === "string" &&
              typeof rec.name === "string" &&
              Array.isArray(rec.questions)
            );
          })
          .map((set) => ({
            id: set.id,
            name: set.name.trim() || "Bộ câu hỏi đã lưu",
            createdAt:
              typeof set.createdAt === "number" ? set.createdAt : Date.now(),
            questions: set.questions.filter(isValidQuizQuestion),
          }))
          .filter((set) => set.questions.length > 0);
      }
    }

    // One-time migration from legacy v1 flat array
    const rawLegacy = localStorage.getItem(LEGACY_CUSTOM_QUESTIONS_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy);
      if (Array.isArray(parsedLegacy)) {
        const valid = parsedLegacy.filter(isValidQuizQuestion);
        if (valid.length > 0) {
          return [
            {
              id: "migrated-legacy",
              name: "Bộ câu hỏi đã lưu",
              createdAt: Date.now(),
              questions: valid,
            },
          ];
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function readSavedSelectedSetId(initialSets: CustomQuestionSet[]): string {
  try {
    const raw = localStorage.getItem(SELECTED_SET_STORAGE_KEY);
    if (raw === "all") return "all";
    if (raw && initialSets.some((s) => s.id === raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return initialSets[0]?.id ?? "all";
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>("setup");
  const [mode, setMode] = useState<GameMode>("teams");
  const [teamCount, setTeamCount] = useState<number>(4);
  const [roundsPerTeam, setRoundsPerTeam] = useState<number>(2);
  const [customSets, setCustomSets] = useState<CustomQuestionSet[]>(
    readSavedCustomSets,
  );
  const [selectedSetId, setSelectedSetId] = useState<string>(() =>
    readSavedSelectedSetId(readSavedCustomSets()),
  );
  const [questionSource, setQuestionSource] = useState<QuestionSource>("builtin");
  const [isQuestionManagerOpen, setIsQuestionManagerOpen] = useState<boolean>(false);
  const [teams, setTeams] = useState<Team[]>(buildInitialTeams);
  const [savedBestSoloScore, setSavedBestSoloScore] = useState<number>(readSavedBestScore);

  const effectiveSelectedSetId = useMemo(() => {
    if (selectedSetId === "all") return "all";
    if (customSets.some((s) => s.id === selectedSetId)) return selectedSetId;
    return customSets[0]?.id ?? "all";
  }, [customSets, selectedSetId]);

  const activeCustomQuestions = useMemo(() => {
    if (customSets.length === 0) return [];
    if (effectiveSelectedSetId === "all") {
      return customSets.flatMap((s) => s.questions);
    }
    return (
      customSets.find((s) => s.id === effectiveSelectedSetId)?.questions ??
      customSets[0]?.questions ??
      []
    );
  }, [customSets, effectiveSelectedSetId]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_SETS_STORAGE_KEY, JSON.stringify(customSets));
    } catch {
      // ignore storage errors
    }
  }, [customSets]);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTED_SET_STORAGE_KEY, effectiveSelectedSetId);
    } catch {
      // ignore storage errors
    }
  }, [effectiveSelectedSetId]);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [turnKey, setTurnKey] = useState<number>(0);
  const [flightDuration, setFlightDuration] = useState<number>(FLIGHT_SECONDS_CORRECT);
  const [lastQuizCorrect, setLastQuizCorrect] = useState<boolean>(true);
  const [turnSummary, setTurnSummary] = useState<TurnSummaryData | null>(null);
  const [muted, setMuted] = useState<boolean>(false);

  const [hud, setHud] = useState<FlightHudState>({
    timeRemaining: FLIGHT_SECONDS_CORRECT,
    totalDuration: FLIGHT_SECONDS_CORRECT,
    plantsWatered: 0,
    waterPoints: 0,
    combo: 0,
    maxCombo: 0,
    isSpraying: false,
    speedPercent: 0,
    nearbyThirstyCount: 0,
  });

  // Refs shared with 60fps Three.js loop
  const joystickRef = useRef<JoystickVector>({ x: 0, y: 0 });
  const touchSprayRef = useRef<boolean>(false);

  const activeTeamCount = mode === "solo" ? 1 : teamCount;
  const activeTeams = teams.slice(0, activeTeamCount);
  const totalTurns = activeTeamCount * roundsPerTeam;

  const currentTeamIdx = turnIndex % activeTeamCount;
  const currentTeam = activeTeams[currentTeamIdx] ?? activeTeams[0];
  const currentRoundNumber = Math.floor(turnIndex / activeTeamCount) + 1;
  const currentQuestion = questions[turnIndex] ?? questions[0];

  const handleSelectCharacter = useCallback(
    (teamId: number, characterId: string) => {
      const targetPreset = CHARACTER_PRESETS.find((p) => p.id === characterId);
      if (!targetPreset) return;

      setTeams((prev) => {
        const currentTeamSlot = prev.find((t) => t.id === teamId);
        if (!currentTeamSlot || currentTeamSlot.characterId === characterId) {
          return prev;
        }
        const holder = prev.find(
          (t) => t.id !== teamId && t.characterId === characterId,
        );

        return prev.map((t) => {
          if (t.id === teamId) {
            return {
              ...t,
              characterId: targetPreset.id,
              name: targetPreset.name,
              avatar: targetPreset.avatar,
              color: targetPreset.color,
              badgeTextColor: targetPreset.badgeTextColor,
            };
          }
          if (holder && t.id === holder.id) {
            return {
              ...t,
              characterId: currentTeamSlot.characterId,
              name: currentTeamSlot.name,
              avatar: currentTeamSlot.avatar,
              color: currentTeamSlot.color,
              badgeTextColor: currentTeamSlot.badgeTextColor,
            };
          }
          return t;
        });
      });
    },
    [],
  );

  const handleRandomizeCharacters = useCallback(() => {
    const pool = [...CHARACTER_PRESETS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setTeams((prev) =>
      prev.map((t, idx) => {
        const preset = pool[idx];
        return {
          ...t,
          characterId: preset.id,
          name: preset.name,
          avatar: preset.avatar,
          color: preset.color,
          badgeTextColor: preset.badgeTextColor,
        };
      }),
    );
  }, []);

  const handleCreateQuestionSet = useCallback(
    (rawName: string, imported: QuizQuestion[]) => {
      if (imported.length === 0) return;
      const newSetId = `set-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      setCustomSets((prev) => {
        const cleanName =
          rawName.trim() ||
          `Bộ ${prev.length + 1} · ${imported[0]?.topic || "Tự nhập"}`;
        const nextSet: CustomQuestionSet = {
          id: newSetId,
          name: cleanName,
          createdAt: Date.now(),
          questions: imported,
        };
        return [nextSet, ...prev];
      });
      setSelectedSetId(newSetId);
      if (questionSource === "builtin") {
        setQuestionSource("custom");
      }
    },
    [questionSource],
  );

  const handleAppendToQuestionSet = useCallback(
    (targetSetId: string, imported: QuizQuestion[]) => {
      if (imported.length === 0) return;
      const exists = customSets.some((s) => s.id === targetSetId);
      if (!exists || targetSetId === "all") {
        handleCreateQuestionSet("", imported);
        return;
      }

      setCustomSets((prev) =>
        prev.map((s) =>
          s.id === targetSetId
            ? { ...s, questions: [...s.questions, ...imported] }
            : s,
        ),
      );
      setSelectedSetId(targetSetId);
      if (questionSource === "builtin") {
        setQuestionSource("custom");
      }
    },
    [customSets, handleCreateQuestionSet, questionSource],
  );

  const handleRenameQuestionSet = useCallback((setId: string, nextName: string) => {
    const trimmed = nextName.trim();
    if (!trimmed) return;
    setCustomSets((prev) =>
      prev.map((s) => (s.id === setId ? { ...s, name: trimmed } : s)),
    );
  }, []);

  const handleDeleteQuestionSet = useCallback(
    (setId: string) => {
      setCustomSets((prev) => {
        const remaining = prev.filter((s) => s.id !== setId);
        if (effectiveSelectedSetId === setId) {
          setSelectedSetId(remaining[0]?.id ?? "all");
        }
        return remaining;
      });
    },
    [effectiveSelectedSetId],
  );

  const handleRemoveQuestionFromSet = useCallback(
    (setId: string, questionId: string) => {
      setCustomSets((prev) => {
        const updated = prev
          .map((s) =>
            s.id === setId
              ? { ...s, questions: s.questions.filter((q) => q.id !== questionId) }
              : s,
          )
          .filter((s) => s.questions.length > 0);
        if (
          effectiveSelectedSetId !== "all" &&
          !updated.some((s) => s.id === effectiveSelectedSetId)
        ) {
          setSelectedSetId(updated[0]?.id ?? "all");
        }
        return updated;
      });
    },
    [effectiveSelectedSetId],
  );

  const handleClearAllSets = useCallback(() => {
    setCustomSets([]);
    setSelectedSetId("all");
  }, []);

  const resetScoresForSession = useCallback(() => {
    setTeams((prev) =>
      prev.map((t) => ({
        ...t,
        score: 0,
        plantsWatered: 0,
        correctAnswers: 0,
        totalAnswers: 0,
      })),
    );
  }, []);

  const startSession = useCallback(() => {
    if (questionSource === "custom" && activeCustomQuestions.length === 0) {
      setIsQuestionManagerOpen(true);
      return;
    }

    const pool =
      questionSource === "builtin"
        ? OFFLINE_ELEMENTARY_AI_QUESTIONS
        : questionSource === "custom"
          ? activeCustomQuestions
          : [...activeCustomQuestions, ...OFFLINE_ELEMENTARY_AI_QUESTIONS];

    if (pool.length === 0) {
      setIsQuestionManagerOpen(true);
      return;
    }

    resetScoresForSession();
    setTurnIndex(0);
    setTurnSummary(null);

    const neededQuestions = activeTeamCount * roundsPerTeam;
    setQuestions(pickQuestionsFromPool(pool, neededQuestions));
    setPhase("quiz");
  }, [
    activeCustomQuestions,
    activeTeamCount,
    questionSource,
    resetScoresForSession,
    roundsPerTeam,
  ]);

  const handleAnswerSelected = (isCorrect: boolean) => {
    setLastQuizCorrect(isCorrect);
    if (isCorrect) {
      soundEngine.playCorrectAnswer();
    } else {
      soundEngine.playWrongAnswer();
    }

    const activeId = currentTeam.id;
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== activeId) return t;
        return {
          ...t,
          totalAnswers: t.totalAnswers + 1,
          correctAnswers: t.correctAnswers + (isCorrect ? 1 : 0),
          score: t.score + (isCorrect ? QUIZ_CORRECT_BONUS : 0),
        };
      }),
    );
  };

  const handleTakeOff = (duration: number, isCorrect: boolean) => {
    joystickRef.current = { x: 0, y: 0 };
    touchSprayRef.current = false;
    setFlightDuration(duration);
    setLastQuizCorrect(isCorrect);
    setHud({
      timeRemaining: duration,
      totalDuration: duration,
      plantsWatered: 0,
      waterPoints: 0,
      combo: 0,
      maxCombo: 0,
      isSpraying: false,
      speedPercent: 0,
      nearbyThirstyCount: 0,
    });
    setTurnKey((k) => k + 1);
    setPhase("flight");
  };

  const handleFlightComplete = useCallback(
    (stats: { plantsWatered: number; waterPoints: number; maxCombo: number }) => {
      joystickRef.current = { x: 0, y: 0 };
      touchSprayRef.current = false;

      const activeId = currentTeam.id;
      const quizBonus = lastQuizCorrect ? QUIZ_CORRECT_BONUS : 0;
      const turnTotalPoints = stats.waterPoints + quizBonus;
      const updatedScore = currentTeam.score + stats.waterPoints;

      if (mode === "solo" && updatedScore > savedBestSoloScore) {
        setSavedBestSoloScore(updatedScore);
        try {
          localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(updatedScore));
        } catch {
          // ignore storage errors
        }
      }

      setTeams((prev) =>
        prev.map((t) => {
          if (t.id !== activeId) return t;
          return {
            ...t,
            score: t.score + stats.waterPoints,
            plantsWatered: t.plantsWatered + stats.plantsWatered,
          };
        }),
      );

      setTurnSummary({
        teamId: currentTeam.id,
        teamName: currentTeam.name,
        teamAvatar: currentTeam.avatar,
        teamColor: currentTeam.color,
        roundNumber: currentRoundNumber,
        totalRounds: roundsPerTeam,
        wasQuizCorrect: lastQuizCorrect,
        quizBonus,
        flightDuration,
        plantsWatered: stats.plantsWatered,
        waterPoints: stats.waterPoints,
        maxCombo: stats.maxCombo,
        turnTotalPoints,
      });

      const isLastTurn = turnIndex + 1 >= totalTurns;
      setPhase(isLastTurn ? "podium" : "turn_summary");
    },
    [
      currentRoundNumber,
      currentTeam.avatar,
      currentTeam.color,
      currentTeam.id,
      currentTeam.name,
      currentTeam.score,
      flightDuration,
      lastQuizCorrect,
      mode,
      roundsPerTeam,
      savedBestSoloScore,
      totalTurns,
      turnIndex,
    ],
  );

  const handleNextTurn = () => {
    setTurnIndex((idx) => idx + 1);
    setPhase("quiz");
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const nextTurnIdx = turnIndex + 1;
  const nextTeam =
    nextTurnIdx < totalTurns
      ? activeTeams[nextTurnIdx % activeTeamCount] ?? null
      : null;
  const nextRoundNumber = Math.floor(nextTurnIdx / activeTeamCount) + 1;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-200 select-none">
      {/* Persistent Full-Viewport 3D World */}
      <DroneArenaCanvas
        phase={phase}
        turnKey={turnKey}
        flightDuration={flightDuration}
        teamColor={currentTeam?.color ?? "#0284C7"}
        joystickRef={joystickRef}
        touchSprayRef={touchSprayRef}
        onHudUpdate={setHud}
        onFlightComplete={handleFlightComplete}
      />

      {/* Phase 1: Lobby & Team Setup */}
      {phase === "setup" && (
        <LobbySetup
          mode={mode}
          teamCount={teamCount}
          roundsPerTeam={roundsPerTeam}
          questionSource={questionSource}
          customSets={customSets}
          selectedSetId={effectiveSelectedSetId}
          activeCustomQuestions={activeCustomQuestions}
          builtInCount={OFFLINE_ELEMENTARY_AI_QUESTIONS.length}
          teams={teams}
          savedBestSoloScore={savedBestSoloScore}
          onModeChange={setMode}
          onTeamCountChange={setTeamCount}
          onRoundsChange={setRoundsPerTeam}
          onQuestionSourceChange={setQuestionSource}
          onSelectSetId={setSelectedSetId}
          onOpenQuestionManager={() => setIsQuestionManagerOpen(true)}
          onSelectCharacter={handleSelectCharacter}
          onRandomizeCharacters={handleRandomizeCharacters}
          onStartGame={startSession}
        />
      )}

      {/* Question Import & Saved Sets Manager Modal */}
      {phase === "setup" && isQuestionManagerOpen && (
        <QuestionManagerModal
          customSets={customSets}
          selectedSetId={effectiveSelectedSetId}
          onSelectSetId={setSelectedSetId}
          onCreateSet={handleCreateQuestionSet}
          onAppendToSet={handleAppendToQuestionSet}
          onRenameSet={handleRenameQuestionSet}
          onDeleteSet={handleDeleteQuestionSet}
          onRemoveQuestion={handleRemoveQuestionFromSet}
          onClearAllSets={handleClearAllSets}
          onClose={() => setIsQuestionManagerOpen(false)}
        />
      )}

      {/* Phase 2: Quiz Gate */}
      {phase === "quiz" && currentQuestion && currentTeam && (
        <QuizModal
          key={turnIndex}
          team={currentTeam}
          roundNumber={currentRoundNumber}
          totalRounds={roundsPerTeam}
          question={currentQuestion}
          onAnswerSelected={handleAnswerSelected}
          onTakeOff={handleTakeOff}
        />
      )}

      {/* Phase 3: Active 3D Drone Flight HUD + Virtual Joystick */}
      {phase === "flight" && currentTeam && (
        <>
          <FlightHUD
            team={currentTeam}
            roundNumber={currentRoundNumber}
            totalRounds={roundsPerTeam}
            hud={hud}
            muted={muted}
            onToggleMute={handleToggleMute}
          />
          <VirtualJoystick
            joystickRef={joystickRef}
            touchSprayRef={touchSprayRef}
            isSpraying={hud.isSpraying}
          />
        </>
      )}

      {/* Phase 4 & 5: Turn Summary & Final Podium Leaderboard */}
      {(phase === "turn_summary" || phase === "podium") && (
        <LeaderboardModal
          isFinalPodium={phase === "podium"}
          mode={mode}
          teams={activeTeams}
          turnSummary={turnSummary}
          nextTeam={nextTeam}
          nextRoundNumber={nextRoundNumber}
          totalRounds={roundsPerTeam}
          onNextTurn={handleNextTurn}
          onPlayAgain={startSession}
          onBackToLobby={() => setPhase("setup")}
        />
      )}
    </main>
  );
}
