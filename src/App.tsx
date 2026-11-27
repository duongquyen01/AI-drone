import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { soundEngine } from "./audio/soundEngine.ts";
import { DroneArenaCanvas, type JoystickVector } from "./components/DroneArenaCanvas.tsx";
import { FlightHUD } from "./components/FlightHUD.tsx";
import { LeaderboardModal } from "./components/LeaderboardModal.tsx";
import { LobbySetup } from "./components/LobbySetup.tsx";
import { QuizModal } from "./components/QuizModal.tsx";
import { VirtualJoystick } from "./components/VirtualJoystick.tsx";
import { pickOfflineQuestions } from "./data/offlineQuestions.ts";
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

export default function App() {
  const [phase, setPhase] = useState<GamePhase>("setup");
  const [mode, setMode] = useState<GameMode>("teams");
  const [teamCount, setTeamCount] = useState<number>(4);
  const [roundsPerTeam, setRoundsPerTeam] = useState<number>(2);
  const [questionSource, setQuestionSource] = useState<QuestionSource>("ai");
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [teams, setTeams] = useState<Team[]>(buildInitialTeams);
  const [savedBestSoloScore, setSavedBestSoloScore] = useState<number>(readSavedBestScore);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { aiConfigured?: boolean }) => {
        if (!active) return;
        const configured = Boolean(data.aiConfigured);
        setAiConfigured(configured);
        if (!configured) {
          setQuestionSource("offline");
        }
      })
      .catch(() => {
        if (!active) return;
        setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [quizError, setQuizError] = useState<string | null>(null);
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

  const startSessionWithSource = useCallback(
    async (sourceOverride?: QuestionSource) => {
      const chosenSource = sourceOverride ?? questionSource;
      if (sourceOverride) {
        setQuestionSource(sourceOverride);
      }
      resetScoresForSession();
      setTurnIndex(0);
      setTurnSummary(null);
      setQuizError(null);

      const neededQuestions = activeTeamCount * roundsPerTeam;

      if (chosenSource === "offline") {
        setQuestions(pickOfflineQuestions(neededQuestions));
        setPhase("quiz");
        return;
      }

      setPhase("loading_quiz");
      try {
        const res = await fetch("/api/questions/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            count: neededQuestions,
            sessionSeed: `${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          }),
        });
        const data = (await res.json()) as {
          questions?: QuizQuestion[];
          error?: string;
        };
        if (!res.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
          throw new Error(
            data.error || "Không thể kết nối máy chủ tạo câu hỏi AI.",
          );
        }
        setQuestions(data.questions);
        setPhase("quiz");
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Đã xảy ra lỗi khi tạo câu hỏi AI.";
        setQuizError(msg);
      }
    },
    [activeTeamCount, questionSource, resetScoresForSession, roundsPerTeam],
  );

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

      setTeams((prev) =>
        prev.map((t) => {
          if (t.id !== activeId) return t;
          const updatedScore = t.score + stats.waterPoints;
          if (mode === "solo" && updatedScore > savedBestSoloScore) {
            setSavedBestSoloScore(updatedScore);
            try {
              localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(updatedScore));
            } catch {
              // ignore storage errors
            }
          }
          return {
            ...t,
            score: updatedScore,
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
          aiConfigured={aiConfigured}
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
          onTeamNameChange={handleTeamNameChange}
          onResetTeamNames={handleResetTeamNames}
          onStartGame={() => void startSessionWithSource()}
        />
      )}

      {/* Phase 2: Generating Fresh AI Questions */}
      {phase === "loading_quiz" && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl sm:p-8">
            {!quizError ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
                <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                  Đang tạo bộ câu hỏi AI mới...
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Gemini đang chuẩn bị {totalTurns} câu hỏi trắc nghiệm kiến thức AI cấp tiểu học cho ván chơi này.
                </p>
              </>
            ) : (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                  Chưa thể tạo câu hỏi từ AI
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {quizError}
                </p>
                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void startSessionWithSource("ai")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white hover:bg-sky-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Thử tạo lại câu hỏi AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void startSessionWithSource("offline")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    <span>Dùng bộ câu hỏi ngoại tuyến có sẵn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizError(null);
                      setPhase("setup");
                    }}
                    className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Quay lại sảnh thiết lập
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Phase 3: Elementary AI Quiz Gate */}
      {phase === "quiz" && currentQuestion && currentTeam && (
        <QuizModal
          team={currentTeam}
          roundNumber={currentRoundNumber}
          totalRounds={roundsPerTeam}
          question={currentQuestion}
          onAnswerSelected={handleAnswerSelected}
          onTakeOff={handleTakeOff}
        />
      )}

      {/* Phase 4: Active 3D Drone Flight HUD + Virtual Joystick */}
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

      {/* Phase 5 & 6: Turn Summary & Final Podium Leaderboard */}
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
          onPlayAgain={() => void startSessionWithSource()}
          onBackToLobby={() => setPhase("setup")}
        />
      )}
    </main>
  );
}
