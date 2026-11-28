import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, PlaneTakeoff, Sparkles, AlertCircle } from "lucide-react";
import {
  FLIGHT_SECONDS_CORRECT,
  FLIGHT_SECONDS_WRONG,
  QUIZ_CORRECT_BONUS,
  type QuizQuestion,
  type Team,
} from "../types/game.ts";

interface QuizModalProps {
  team: Team;
  roundNumber: number;
  totalRounds: number;
  question: QuizQuestion;
  onAnswerSelected: (isCorrect: boolean) => void;
  onTakeOff: (flightDuration: number, isCorrect: boolean) => void;
}

const OPTION_LABELS = ["A", "B", "C", "D"];

export function QuizModal({
  team,
  roundNumber,
  totalRounds,
  question,
  onAnswerSelected,
  onTakeOff,
}: QuizModalProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const takenOffRef = useRef(false);

  const hasAnswered = selectedIndex !== null;
  const isCorrect = selectedIndex === question.correctIndex;
  const unlockedSeconds = isCorrect ? FLIGHT_SECONDS_CORRECT : FLIGHT_SECONDS_WRONG;

  const chooseOption = useCallback(
    (idx: number) => {
      if (hasAnswered) return;
      setSelectedIndex(idx);
      onAnswerSelected(idx === question.correctIndex);
    },
    [hasAnswered, onAnswerSelected, question.correctIndex],
  );

  const triggerTakeOff = useCallback(() => {
    if (takenOffRef.current) return;
    takenOffRef.current = true;
    onTakeOff(unlockedSeconds, isCorrect);
  }, [isCorrect, onTakeOff, unlockedSeconds]);

  useEffect(() => {
    setSelectedIndex(null);
    takenOffRef.current = false;
  }, [question.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hasAnswered) {
        if (e.key === "1" || e.key.toLowerCase() === "a") chooseOption(0);
        if (e.key === "2" || e.key.toLowerCase() === "b") chooseOption(1);
        if (e.key === "3" || e.key.toLowerCase() === "c") chooseOption(2);
        if (e.key === "4" || e.key.toLowerCase() === "d") chooseOption(3);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerTakeOff();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chooseOption, hasAnswered, triggerTakeOff]);

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 sm:items-center sm:p-6">
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Turn & Topic Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm shadow-xs"
              style={{ backgroundColor: team.color }}
            >
              {team.avatar}
            </span>
            <span className="text-base font-bold text-slate-900">{team.name}</span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
              Lượt {roundNumber}/{totalRounds}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{question.topic}</span>
          </div>
        </div>

        {/* Question Body */}
        <div className="p-6 sm:p-8">
          <h2 className="text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
            {question.question}
          </h2>

          <div className="mt-6 grid gap-3">
            {question.options.map((optionText, idx) => {
              const isOptionCorrect = idx === question.correctIndex;
              const isOptionPicked = idx === selectedIndex;

              let cardClasses =
                "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-sky-400 hover:bg-sky-50";
              let badgeClasses = "bg-white border border-slate-300 text-slate-700";

              if (hasAnswered) {
                if (isOptionCorrect) {
                  cardClasses = "border-emerald-500 bg-emerald-50 text-emerald-950";
                  badgeClasses = "bg-emerald-600 text-white border-emerald-600";
                } else if (isOptionPicked && !isOptionCorrect) {
                  cardClasses = "border-amber-500 bg-amber-50 text-amber-950";
                  badgeClasses = "bg-amber-500 text-white border-amber-500";
                } else {
                  cardClasses = "border-slate-200 bg-slate-50/40 text-slate-400";
                  badgeClasses = "bg-slate-100 text-slate-400 border-slate-200";
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={hasAnswered}
                  onClick={() => chooseOption(idx)}
                  className={`flex min-h-[56px] w-full items-center gap-3.5 rounded-xl border-2 px-4 py-3 text-left transition-colors ${cardClasses}`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold ${badgeClasses}`}
                  >
                    {OPTION_LABELS[idx]}
                  </span>
                  <span className="text-sm font-semibold leading-snug sm:text-base">
                    {optionText}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Feedback & Takeoff CTA */}
          {hasAnswered && (
            <div
              className={`mt-6 rounded-xl border p-4 sm:p-5 ${
                isCorrect
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <div className="flex items-start gap-3">
                {isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
                )}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={`text-base font-bold ${
                        isCorrect ? "text-emerald-900" : "text-amber-900"
                      }`}
                    >
                      {isCorrect
                        ? `Chính xác! +${QUIZ_CORRECT_BONUS} điểm kiến thức`
                        : "Chưa đúng rồi, mình cùng ghi nhớ nhé!"}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${
                        isCorrect ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      <Clock className="h-4 w-4" />
                      {unlockedSeconds} giây bay
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {question.explanation}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={triggerTakeOff}
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-base font-bold text-white shadow-sm transition-colors ${
                  isCorrect
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                <PlaneTakeoff className="h-5 w-5" />
                <span>Cất cánh ngay ({unlockedSeconds} giây)!</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
