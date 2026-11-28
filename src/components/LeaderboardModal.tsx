import { ArrowRight, Award, RotateCcw, Settings2, Sprout, Trophy } from "lucide-react";
import type { GameMode, Team, TurnSummaryData } from "../types/game.ts";

interface LeaderboardModalProps {
  isFinalPodium: boolean;
  mode: GameMode;
  teams: Team[];
  turnSummary: TurnSummaryData | null;
  nextTeam: Team | null;
  nextRoundNumber: number;
  totalRounds: number;
  onNextTurn: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export function LeaderboardModal({
  isFinalPodium,
  mode,
  teams,
  turnSummary,
  nextTeam,
  nextRoundNumber,
  totalRounds,
  onNextTurn,
  onPlayAgain,
  onBackToLobby,
}: LeaderboardModalProps) {
  const sortedTeams = [...teams].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.plantsWatered - a.plantsWatered;
  });

  const winner = sortedTeams[0];

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 sm:items-center sm:p-6">
      <div className="my-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
          {isFinalPodium ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                  <Trophy className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {mode === "solo"
                      ? `${winner?.avatar ?? ""} ${winner?.name ?? "Hoàn thành nhiệm vụ!"}`
                      : `Quán quân: ${winner?.avatar ?? ""} ${winner?.name ?? ""}`}
                  </h2>
                  <p className="text-sm text-slate-600">
                    Tổng kết {totalRounds} lượt bay tưới cây ·{" "}
                    <span className="font-mono font-bold text-slate-800 tabular-nums">
                      {winner?.score ?? 0} điểm
                    </span>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            turnSummary && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg shadow-xs"
                    style={{ backgroundColor: turnSummary.teamColor }}
                  >
                    {turnSummary.teamAvatar}
                  </span>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                      Tổng kết lượt: {turnSummary.teamName}
                    </h2>
                    <p className="text-xs text-slate-500 sm:text-sm">
                      Lượt {turnSummary.roundNumber}/{turnSummary.totalRounds} · Thời gian bay{" "}
                      {turnSummary.flightDuration}s
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
                    +{turnSummary.turnTotalPoints} điểm
                  </span>
                </div>
              </div>
            )
          )}
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {/* Turn Breakdown Strip */}
          {!isFinalPodium && turnSummary && (
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <div>
                <p className="text-xs font-medium text-slate-500">Cây đã tưới</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                  {turnSummary.plantsWatered} cây
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Điểm tưới cây</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-sky-700 tabular-nums">
                  +{turnSummary.waterPoints}đ
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Thưởng AI & Chuỗi</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-amber-600 tabular-nums">
                  +{turnSummary.quizBonus}đ · x{Math.max(1, turnSummary.maxCombo)}
                </p>
              </div>
            </div>
          )}

          {/* Live / Final Leaderboard Table (up to 9 teams) */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <Award className="h-4 w-4 text-amber-500" />
                <span>
                  {mode === "solo" ? "Thành tích của bạn" : `Bảng xếp hạng ${teams.length} đội`}
                </span>
              </h3>
              <span className="text-xs text-slate-500">Điểm · Số cây · Câu AI đúng</span>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Hạng</th>
                    <th className="px-4 py-2.5">Đội</th>
                    <th className="px-4 py-2.5 text-right">Cây tưới</th>
                    <th className="px-4 py-2.5 text-right">AI đúng</th>
                    <th className="px-4 py-2.5 text-right">Tổng điểm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedTeams.map((t, index) => {
                    const isActiveTurnTeam =
                      !isFinalPodium && turnSummary?.teamId === t.id;
                    return (
                      <tr
                        key={t.id}
                        className={isActiveTurnTeam ? "bg-sky-50/80" : "bg-white"}
                      >
                        <td className="px-4 py-2.5 font-mono font-bold text-slate-700 tabular-nums">
                          #{index + 1}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs shadow-xs"
                              style={{ backgroundColor: t.color }}
                            >
                              {t.avatar}
                            </span>
                            <span className="font-bold text-slate-900">{t.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-emerald-700 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Sprout className="h-3.5 w-3.5" />
                            {t.plantsWatered}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                          {t.correctAnswers}/{t.totalAnswers}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-base font-extrabold text-slate-900 tabular-nums">
                          {t.score}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Buttons */}
          {isFinalPodium ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3.5 text-base font-bold text-white shadow-sm hover:bg-sky-700"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Chơi ván mới (Trộn lại câu hỏi)</span>
              </button>
              <button
                type="button"
                onClick={onBackToLobby}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <Settings2 className="h-4 w-4" />
                <span>Đổi đội / Luật chơi</span>
              </button>
            </div>
          ) : (
            nextTeam && (
              <button
                type="button"
                onClick={onNextTurn}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-sky-600 px-6 py-4 text-base font-bold text-white shadow-md hover:bg-sky-700"
              >
                <span>
                  Lượt tiếp theo: {nextTeam.avatar} {nextTeam.name} (Lượt {nextRoundNumber}/{totalRounds})
                </span>
                <ArrowRight className="h-5 w-5" />
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
