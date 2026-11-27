import { BookOpen, ClipboardPaste, Layers, Play, RotateCcw, Trophy, User, Users } from "lucide-react";
import type { GameMode, QuestionSource, QuizQuestion, Team } from "../types/game.ts";

interface LobbySetupProps {
  mode: GameMode;
  teamCount: number;
  roundsPerTeam: number;
  questionSource: QuestionSource;
  customQuestions: QuizQuestion[];
  builtInCount: number;
  teams: Team[];
  savedBestSoloScore: number;
  onModeChange: (mode: GameMode) => void;
  onTeamCountChange: (count: number) => void;
  onRoundsChange: (rounds: number) => void;
  onQuestionSourceChange: (source: QuestionSource) => void;
  onOpenQuestionManager: () => void;
  onTeamNameChange: (teamId: number, name: string) => void;
  onResetTeamNames: () => void;
  onStartGame: () => void;
}

export function LobbySetup({
  mode,
  teamCount,
  roundsPerTeam,
  questionSource,
  customQuestions,
  builtInCount,
  teams,
  savedBestSoloScore,
  onModeChange,
  onTeamCountChange,
  onRoundsChange,
  onQuestionSourceChange,
  onOpenQuestionManager,
  onTeamNameChange,
  onResetTeamNames,
  onStartGame,
}: LobbySetupProps) {
  const activeTeams = mode === "solo" ? teams.slice(0, 1) : teams.slice(0, teamCount);
  const customCount = customQuestions.length;
  const isCustomEmpty = questionSource === "custom" && customCount === 0;
  const activePoolCount =
    questionSource === "builtin"
      ? builtInCount
      : questionSource === "custom"
        ? customCount
        : builtInCount + customCount;

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-slate-900/35 p-4 sm:items-center sm:p-6">
      <div className="my-auto w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Nông Trại AI 3D
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Trả lời trắc nghiệm từ bộ đề có sẵn hoặc tự dán câu hỏi · Mở khóa 30 giây lái drone tưới cây
            </p>
          </div>
          {savedBestSoloScore > 0 && (
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span className="tabular-nums">Kỷ lục cá nhân: {savedBestSoloScore} điểm</span>
            </div>
          )}
        </div>

        {/* Main Configuration Grid */}
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12">
          {/* Left Column: Game Settings */}
          <div className="space-y-6 lg:col-span-6">
            {/* Mode Switcher */}
            <div>
              <label className="block text-sm font-bold text-slate-800">
                1. Chế độ chơi
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => onModeChange("solo")}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === "solo"
                      ? "bg-white text-sky-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <User className="h-4 w-4" />
                  <span>Chơi đơn</span>
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange("teams")}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === "teams"
                      ? "bg-white text-sky-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>Chia đội (2–9 đội)</span>
                </button>
              </div>
            </div>

            {/* Team Count Selector */}
            {mode === "teams" && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-slate-800">
                    Số lượng đội thi đấu
                  </label>
                  <span className="font-mono text-sm font-bold text-sky-700 tabular-nums">
                    {teamCount} đội
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-8 gap-1.5">
                  {[2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onTeamCountChange(num)}
                      className={`h-10 rounded-lg font-mono text-sm font-bold transition-colors tabular-nums ${
                        teamCount === num
                          ? "bg-sky-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Rounds Per Team */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-slate-800">
                  Số lượt bay mỗi {mode === "solo" ? "ván" : "đội"}
                </label>
                <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                  {roundsPerTeam} lượt
                </span>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onRoundsChange(r)}
                    className={`h-10 rounded-lg font-mono text-sm font-bold transition-colors tabular-nums ${
                      roundsPerTeam === r
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Question Bank Settings (Built-in + Copy-Paste) */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-bold text-slate-800">
                  Bộ câu hỏi trò chơi
                </label>
                <button
                  type="button"
                  onClick={onOpenQuestionManager}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 hover:bg-sky-100"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  <span>Nhập / Cài đặt câu hỏi</span>
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => onQuestionSourceChange("builtin")}
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    questionSource === "builtin"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>Có sẵn ({builtInCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onQuestionSourceChange("custom")}
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    questionSource === "custom"
                      ? "bg-white text-sky-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ClipboardPaste className="h-3.5 w-3.5 shrink-0" />
                  <span>Tự nhập ({customCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onQuestionSourceChange("mixed")}
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    questionSource === "mixed"
                      ? "bg-white text-emerald-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span>Kết hợp ({builtInCount + customCount})</span>
                </button>
              </div>
              {isCustomEmpty ? (
                <p className="mt-2 text-xs leading-relaxed text-amber-700">
                  Chưa có câu hỏi tự nhập. Hãy nhấn &ldquo;Nhập / Cài đặt câu hỏi&rdquo; để dán câu hỏi từ công cụ bên ngoài trước khi bắt đầu.
                </p>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  Đang sẵn sàng <span className="font-mono font-bold text-slate-700">{activePoolCount}</span> câu hỏi sẽ được xáo trộn ngẫu nhiên cho ván chơi.
                </p>
              )}
            </div>

            {/* Clear Rule Summary */}
            <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-4 text-xs leading-relaxed text-slate-700 sm:text-sm">
              <p className="font-bold text-slate-900">Luật chơi nhanh</p>
              <ul className="mt-1.5 space-y-1">
                <li>• Trả lời đúng câu hỏi: Mở khóa đủ 30 giây bay (+5 điểm thưởng).</li>
                <li>• Trả lời sai: Vẫn được bay nhưng thời gian rút còn 15 giây.</li>
                <li>• Tưới nở hoa mỗi cây nhận 10 điểm, tưới liên tiếp nhận thêm điểm chuỗi.</li>
              </ul>
            </div>
          </div>

          {/* Right Column: Team Roster / Player Name */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-slate-800">
                  {mode === "solo" ? "2. Tên phi công nhí" : `2. Danh sách ${teamCount} đội`}
                </label>
                {mode === "teams" && (
                  <button
                    type="button"
                    onClick={onResetTeamNames}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Tên mặc định</span>
                  </button>
                )}
              </div>

              <div className="mt-2 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
                {activeTeams.map((team, idx) => (
                  <div
                    key={team.id}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2"
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold text-white"
                      style={{ backgroundColor: team.color }}
                    >
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={team.name}
                      maxLength={24}
                      onChange={(e) => onTeamNameChange(team.id, e.target.value)}
                      placeholder={mode === "solo" ? "Phi công nhí" : `Đội ${idx + 1}`}
                      className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                disabled={isCustomEmpty}
                onClick={onStartGame}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-sky-600 px-6 py-4 text-base font-bold text-white shadow-md transition-colors hover:bg-sky-700 active:bg-sky-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>
                  Bắt đầu ván mới ({activeTeams.length * roundsPerTeam} lượt bay)
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
