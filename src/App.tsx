import { useCallback, useEffect, useRef, useState } from "react";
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
  FLIGHT_SECONDS_CORRECT,
  QUIZ_CORRECT_BONUS,
  TEAM_PRESETS,
  type FlightHudState,
  type GameMode,
  type GamePhase,
  type QuestionSource,
  type QuizQuestion,
  type Team,
  type TurnSummaryData,
} from "./types/game.ts";

const BEST_SCORE_STORAGE_KEY = "nong_trai_ai_best_solo_score";
const CUSTOM_QUESTIONS_STORAGE_KEY = "nong_trai_ai_custom_questions_v1";

function buildInitialTeams(): Team[] {
  return TEAM_PRESETS.map((preset, idx) => ({
    id: idx + 1,
    name: preset.defaultName,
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

function readSavedCustomQuestions(): QuizQuestion[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUESTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (q): q is QuizQuestion =>
        Boolean(q) &&
        typeof q.id === "string" &&
        typeof q.question === "string" &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        typeof q.correctIndex === "number" &&
        q.correctIndex >= 0 &&
        q.correctIndex < q.options.length,
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>("setup");
  const [mode, setMode] = useState<GameMode>("teams");
  const [teamCount, setTeamCount] = useState<number>(4);
  const [roundsPerTeam, setRoundsPerTeam] = useState<number>(2);
  const [customQuestions, setCustomQuestions] = useState<QuizQuestion[]>(
    readSavedCustomQuestions,
  );
  const [questionSource, setQuestionSource] = useState<QuestionSource>("builtin");
  const [isQuestionManagerOpen, setIsQuestionManagerOpen] = useState<boolean>(false);
  const [teams, setTeams] = useState<Team[]>(buildInitialTeams);
  const [savedBestSoloScore, setSavedBestSoloScore] = useState<number>(readSavedBestScore);

  useEffect(() => {
    try {
      localStorage.setItem(
        CUSTOM_QUESTIONS_STORAGE_KEY,
        JSON.stringify(customQuestions),
      );
    } catch {
      // ignore storage errors
    }
  }, [customQuestions]);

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

  const handleTeamNameChange = (teamId: number, name: string) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, name } : t)),
    );
  };

  const handleResetTeamNames = () => {
    setTeams((prev) =>
      prev.map((t, idx) => ({
        ...t,
        name: TEAM_PRESETS[idx]?.defaultName ?? `Đội ${idx + 1}`,
      })),
    );
  };

  const handleImportQuestions = (
    imported: QuizQuestion[],
    importMode: "append" | "replace",
  ) => {
    setCustomQuestions((prev) =>
      importMode === "replace" ? imported : [...prev, ...imported],
    );
    if (questionSource === "builtin" && imported.length > 0) {
      setQuestionSource("custom");
    }
  };

  const handleRemoveCustomQuestion = (id: string) => {
    setCustomQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleClearCustomQuestions = () => {
    setCustomQuestions([]);
  };

  const resetScoresForSession = useCallback(() => {
    setTeams((prev) =>
      prev.map((t, idx) => ({
        ...t,
        name:
          t.name.trim() ||
          (mode === "solo" && idx === 0
            ? "Phi công nhí"
            : TEAM_PRESETS[idx]?.defaultName ?? `Đội ${idx + 1}`),
        score: 0,
        plantsWatered: 0,
        correctAnswers: 0,
        totalAnswers: 0,
      })),
    );
  }, [mode]);

  const startSession = useCallback(() => {
    if (questionSource === "custom" && customQuestions.length === 0) {
      setIsQuestionManagerOpen(true);
      return;
    }

    const pool =
      questionSource === "builtin"
        ? OFFLINE_ELEMENTARY_AI_QUESTIONS
        : questionSource === "custom"
          ? customQuestions
          : [...customQuestions, ...OFFLINE_ELEMENTARY_AI_QUESTIONS];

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
    activeTeamCount,
    customQuestions,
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
          customQuestions={customQuestions}
          builtInCount={OFFLINE_ELEMENTARY_AI_QUESTIONS.length}
          teams={teams}
          savedBestSoloScore={savedBestSoloScore}
          onModeChange={(nextMode) => {
            setMode(nextMode);
            if (nextMode === "solo" && teams[0]?.name === TEAM_PRESETS[0].defaultName) {
              handleTeamNameChange(1, "Phi công nhí");
            } else if (nextMode === "teams" && teams[0]?.name === "Phi công nhí") {
              handleTeamNameChange(1, TEAM_PRESETS[0].defaultName);
            }
          }}
          onTeamCountChange={setTeamCount}
          onRoundsChange={setRoundsPerTeam}
          onQuestionSourceChange={setQuestionSource}
          onOpenQuestionManager={() => setIsQuestionManagerOpen(true)}
          onTeamNameChange={handleTeamNameChange}
          onResetTeamNames={handleResetTeamNames}
          onStartGame={startSession}
        />
      )}

      {/* Question Import & Settings Modal (.md / .js) */}
      {phase === "setup" && isQuestionManagerOpen && (
        <QuestionManagerModal
          customQuestions={customQuestions}
          onImportQuestions={handleImportQuestions}
          onRemoveQuestion={handleRemoveCustomQuestion}
          onClearAll={handleClearCustomQuestions}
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
