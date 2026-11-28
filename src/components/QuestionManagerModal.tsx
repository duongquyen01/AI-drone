import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  FolderOpen,
  HelpCircle,
  Layers,
  Pencil,
  PlusCircle,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { CustomQuestionSet } from "../types/game.ts";
import type { QuizQuestion } from "../types/game.ts";
import {
  DEFAULT_PROMPT_OPTIONS,
  SAMPLE_PASTE_TEMPLATE,
  buildThirdPartyPrompt,
  parseQuestionsFromPastedText,
  resolvePromptFields,
} from "../utils/questionImporter.ts";

interface QuestionManagerModalProps {
  customSets: CustomQuestionSet[];
  selectedSetId: string;
  onSelectSetId: (setId: string) => void;
  onCreateSet: (name: string, questions: QuizQuestion[]) => void;
  onAppendToSet: (setId: string, questions: QuizQuestion[]) => void;
  onRenameSet: (setId: string, nextName: string) => void;
  onDeleteSet: (setId: string) => void;
  onRemoveQuestion: (setId: string, questionId: string) => void;
  onClearAllSets: () => void;
  onClose: () => void;
}

const OPTION_LABELS = ["A", "B", "C", "D"];

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function formatSavedTime(ts: number): string {
  try {
    const d = new Date(ts);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  } catch {
    return "";
  }
}

function HighlightedPromptField({
  value,
  isCustom,
}: {
  value: string;
  isCustom: boolean;
}) {
  return (
    <mark
      className={
        isCustom
          ? "rounded bg-emerald-100 px-1 py-0.5 font-bold text-emerald-900 ring-1 ring-emerald-300"
          : "rounded bg-amber-200 px-1 py-0.5 font-bold text-amber-950 ring-1 ring-amber-400"
      }
    >
      {value}
    </mark>
  );
}

export function QuestionManagerModal({
  customSets,
  selectedSetId,
  onSelectSetId,
  onCreateSet,
  onAppendToSet,
  onRenameSet,
  onDeleteSet,
  onRemoveQuestion,
  onClearAllSets,
  onClose,
}: QuestionManagerModalProps) {
  const activeSpecificSet =
    selectedSetId !== "all"
      ? customSets.find((s) => s.id === selectedSetId) ?? null
      : null;

  const [importTarget, setImportTarget] = useState<"new_set" | "append_set">(
    "new_set",
  );
  const [newSetName, setNewSetName] = useState<string>("");
  const [pasteText, setPasteText] = useState<string>("");
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [showPromptBox, setShowPromptBox] = useState<boolean>(false);
  const [promptTopic, setPromptTopic] = useState<string>(DEFAULT_PROMPT_OPTIONS.topic);
  const [promptCount, setPromptCount] = useState<string>(DEFAULT_PROMPT_OPTIONS.count);
  const [promptAudience, setPromptAudience] = useState<string>(
    DEFAULT_PROMPT_OPTIONS.audience,
  );
  const [promptDifficulty, setPromptDifficulty] = useState<string>(
    DEFAULT_PROMPT_OPTIONS.difficulty,
  );
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [renamingSetId, setRenamingSetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>("");
  const copyTimerRef = useRef<number | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
    warnings: string[];
  } | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!activeSpecificSet && importTarget === "append_set") {
      setImportTarget("new_set");
    }
  }, [activeSpecificSet, importTarget]);

  const promptOptions = {
    topic: promptTopic,
    count: promptCount,
    audience: promptAudience,
    difficulty: promptDifficulty,
  };
  const resolvedFields = resolvePromptFields(promptOptions);
  const generatedPrompt = buildThirdPartyPrompt(promptOptions);

  const totalSavedQuestions = customSets.reduce(
    (sum, set) => sum + set.questions.length,
    0,
  );

  const previewItems: Array<{ setId: string; setName: string; question: QuizQuestion }> =
    selectedSetId === "all"
      ? customSets.flatMap((s) =>
          s.questions.map((q) => ({ setId: s.id, setName: s.name, question: q })),
        )
      : activeSpecificSet
        ? activeSpecificSet.questions.map((q) => ({
            setId: activeSpecificSet.id,
            setName: activeSpecificSet.name,
            question: q,
          }))
        : [];

  const handleCopyPrompt = async () => {
    const ok = await copyTextToClipboard(generatedPrompt);
    if (ok) {
      setCopiedPrompt(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedPrompt(false);
      }, 2000);
    } else {
      setShowPromptBox(true);
      setFeedback({
        type: "error",
        message:
          "Không thể tự động copy vào clipboard. Hãy bôi đen và copy trực tiếp trong khung Prompt bên dưới.",
        warnings: [],
      });
    }
  };

  const handlePasteImport = () => {
    const result = parseQuestionsFromPastedText(pasteText);

    if (result.error || result.questions.length === 0) {
      setFeedback({
        type: "error",
        message:
          result.error ||
          "Không tìm thấy câu hỏi hợp lệ trong đoạn văn đã dán.",
        warnings: result.warnings,
      });
      return;
    }

    if (importTarget === "append_set" && activeSpecificSet) {
      onAppendToSet(activeSpecificSet.id, result.questions);
      setFeedback({
        type: "success",
        message: `Đã thêm ${result.questions.length} câu hỏi vào "${activeSpecificSet.name}".`,
        warnings: result.warnings,
      });
    } else {
      const targetName = newSetName.trim();
      onCreateSet(targetName, result.questions);
      setFeedback({
        type: "success",
        message: `Đã tạo bộ câu hỏi mới${targetName ? ` "${targetName}"` : ""} với ${result.questions.length} câu hỏi.`,
        warnings: result.warnings,
      });
      setNewSetName("");
    }
    setPasteText("");
  };

  const commitRename = (setId: string) => {
    if (renameDraft.trim()) {
      onRenameSet(setId, renameDraft.trim());
    }
    setRenamingSetId(null);
    setRenameDraft("");
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/55 p-3 sm:p-6">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-5 py-3.5 sm:px-7">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              Quản lý & Nhập bộ câu hỏi (Copy - Paste)
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Mỗi lần nhập có thể lưu thành một bộ câu hỏi riêng để tái sử dụng hoặc thêm nối tiếp vào bộ đang có.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ cài đặt câu hỏi"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Middle Grid */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 sm:p-7 lg:grid-cols-12">
          {/* Left Column: Standard Prompt + New/Append Copy-Paste */}
          <div className="space-y-4 lg:col-span-6">
            {/* Standard Prompt Template Card */}
            <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
              <div>
                <p className="text-xs font-extrabold text-indigo-950 sm:text-sm">
                  Chưa có sẵn bộ câu hỏi? Dùng Prompt mẫu chuẩn
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-indigo-800">
                  Mở khung tùy chỉnh để điền nhanh hoặc sửa phần tô vàng `[NHẬP ...]` rồi gửi cho ChatGPT / Gemini.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt()}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors ${
                    copiedPrompt
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-indigo-600 hover:bg-indigo-700"
                  }`}
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Đã copy!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Prompt mẫu</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPromptBox((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100/60"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>
                    {showPromptBox
                      ? "Thu gọn Prompt"
                      : "Tùy chỉnh & Xem Prompt (có highlight)"}
                  </span>
                </button>
              </div>

              {showPromptBox && (
                <div className="space-y-2.5 border-t border-indigo-200/80 pt-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold text-indigo-950">
                        Chủ đề cần tạo
                      </label>
                      <input
                        type="text"
                        value={promptTopic}
                        onChange={(e) => setPromptTopic(e.target.value)}
                        placeholder="VD: Toán lớp 4, Lịch sử..."
                        className="mt-1 w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-indigo-950">
                        Số lượng câu hỏi
                      </label>
                      <input
                        type="text"
                        value={promptCount}
                        onChange={(e) => setPromptCount(e.target.value)}
                        placeholder="VD: 10"
                        className="mt-1 w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-indigo-950">
                        Đối tượng / Lớp
                      </label>
                      <input
                        type="text"
                        value={promptAudience}
                        onChange={(e) => setPromptAudience(e.target.value)}
                        placeholder="VD: Học sinh lớp 5"
                        className="mt-1 w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-indigo-950">
                        Mức độ
                      </label>
                      <input
                        type="text"
                        value={promptDifficulty}
                        onChange={(e) => setPromptDifficulty(e.target.value)}
                        placeholder="VD: Dễ / Trung bình"
                        className="mt-1 w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Highlight Legend */}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-indigo-900">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="rounded bg-amber-200 px-1.5 py-0.5 font-bold text-amber-950 ring-1 ring-amber-400">
                        [NHẬP ...]
                      </span>
                      <span>Phần cần sửa / thay thế</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-900 ring-1 ring-emerald-300">
                        Đã điền
                      </span>
                      <span>Thông tin của bạn</span>
                    </span>
                  </div>

                  {/* Highlighted Live Prompt Preview */}
                  <div className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-indigo-100 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700 select-text">
                    {"Hãy đóng vai giáo viên tạo giúp tôi đúng "}
                    <HighlightedPromptField
                      value={resolvedFields.count.value}
                      isCustom={resolvedFields.count.isCustom}
                    />
                    {' câu hỏi trắc nghiệm tiếng Việt về chủ đề "'}
                    <HighlightedPromptField
                      value={resolvedFields.topic.value}
                      isCustom={resolvedFields.topic.isCustom}
                    />
                    {'", dành cho đối tượng "'}
                    <HighlightedPromptField
                      value={resolvedFields.audience.value}
                      isCustom={resolvedFields.audience.isCustom}
                    />
                    {'", mức độ "'}
                    <HighlightedPromptField
                      value={resolvedFields.difficulty.value}
                      isCustom={resolvedFields.difficulty.isCustom}
                    />
                    {'".\n\n'}
                    {"Yêu cầu bắt buộc về định dạng để trò chơi đọc được tự động:\n"}
                    {"- Mỗi câu hỏi ngắn gọn, rõ ràng, có đúng 4 lựa chọn A, B, C, D (mỗi lựa chọn dưới 15 từ) và chỉ có 1 đáp án đúng duy nhất.\n"}
                    {"- Phân bổ đều vị trí đáp án đúng (A, B, C, D), không dồn vào một chữ cái.\n"}
                    {"- Không viết lời mở đầu, không viết lời kết, không kẻ bảng Markdown, chỉ xuất danh sách câu hỏi theo đúng mẫu sau:\n\n"}
                    {"Câu 1: [Nội dung câu hỏi]\nChủ đề: [Tên chủ đề ngắn]\nA. [Lựa chọn A]\nB. [Lựa chọn B]\nC. [Lựa chọn C]\nD. [Lựa chọn D]\nĐáp án: [Chỉ ghi 1 chữ cái A, B, C hoặc D]\nGiải thích: [Giải thích ngắn gọn 1–2 câu dễ hiểu]"}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt()}
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white transition-colors ${
                      copiedPrompt
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-indigo-600 hover:bg-indigo-700"
                    }`}
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Đã copy Prompt!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Prompt này</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Import Target Mode: New Set vs Append to Active Set */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg bg-slate-200/75 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setImportTarget("new_set")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition-colors ${
                      importTarget === "new_set"
                        ? "bg-white text-sky-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Tạo bộ mới</span>
                  </button>
                  <button
                    type="button"
                    disabled={!activeSpecificSet}
                    onClick={() => setImportTarget("append_set")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      importTarget === "append_set"
                        ? "bg-white text-emerald-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>
                      {activeSpecificSet
                        ? `Thêm vào "${activeSpecificSet.name}"`
                        : "Thêm vào bộ đang chọn"}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPasteText(SAMPLE_PASTE_TEMPLATE)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Dán thử mẫu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGuide((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>{showGuide ? "Ẩn ví dụ" : "Ví dụ"}</span>
                  </button>
                </div>
              </div>

              {importTarget === "new_set" && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700">
                    Tên bộ câu hỏi mới
                  </label>
                  <input
                    type="text"
                    maxLength={48}
                    value={newSetName}
                    onChange={(e) => setNewSetName(e.target.value)}
                    placeholder="VD: Toán lớp 4, Lịch sử tuần 3... (để trống tự đặt tên)"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
              )}

              <textarea
                rows={7}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Dán đoạn văn câu hỏi từ công cụ thứ 3 vào đây, ví dụ:\n\nCâu 1: Nội dung câu hỏi?\nA. Lựa chọn A\nB. Lựa chọn B\nC. Lựa chọn C\nD. Lựa chọn D\nĐáp án: B\nGiải thích: ...`}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-sky-500 sm:text-sm"
              />

              <button
                type="button"
                disabled={!pasteText.trim()}
                onClick={handlePasteImport}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ClipboardPaste className="h-4 w-4" />
                <span>
                  {importTarget === "append_set" && activeSpecificSet
                    ? `Thêm vào "${activeSpecificSet.name}"`
                    : "Lưu thành bộ câu hỏi mới"}
                </span>
              </button>
            </div>

            {showGuide && (
              <div className="space-y-2 rounded-xl border border-sky-100 bg-sky-50/70 p-3.5 text-xs text-slate-700">
                <p className="font-bold text-slate-900">
                  Hỗ trợ hầu hết định dạng copy từ ChatGPT, Word, Docs, Markdown, JS:
                </p>
                <pre className="overflow-x-auto rounded-lg bg-white p-2.5 font-mono text-[11px] leading-relaxed text-slate-800">
{`Câu 1: Nội dung câu hỏi?
A. Lựa chọn 1   B. Lựa chọn 2
C. Lựa chọn 3   D. Lựa chọn 4
Đáp án: B
Giải thích: Lời giải (tùy chọn)

Hoặc dùng dấu tích [x] / ✅ / (đúng), bảng đáp án cuối bài, hoặc mảng JSON / JS!`}
                </pre>
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                <div className="flex items-start gap-2">
                  {feedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div className="space-y-1">
                    <p className="font-bold">{feedback.message}</p>
                    {feedback.warnings.length > 0 && (
                      <ul className="list-disc space-y-0.5 pl-4 text-[11px] opacity-90">
                        {feedback.warnings.slice(0, 5).map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                        {feedback.warnings.length > 5 && (
                          <li>...và {feedback.warnings.length - 5} cảnh báo khác.</li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Saved Sets Library + Questions Preview */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            {/* Section A: Saved Sets */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                  <FolderOpen className="h-4 w-4 text-sky-600" />
                  <span>
                    Các bộ câu hỏi đã lưu ({customSets.length} bộ · {totalSavedQuestions} câu)
                  </span>
                </h3>
                {customSets.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAllSets}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa tất cả</span>
                  </button>
                )}
              </div>

              {customSets.length === 0 ? (
                <div className="mt-2.5 flex h-36 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    Chưa có bộ câu hỏi nào được lưu
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Mỗi lần dán và lưu ở cột bên trái sẽ tạo thành một bộ riêng để bạn chọn lại nhanh bất cứ lúc nào.
                  </p>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {customSets.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => onSelectSetId("all")}
                      className={`flex w-full items-center justify-between rounded-xl border-2 px-3 py-2 text-left text-xs transition-colors ${
                        selectedSetId === "all"
                          ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                          : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <Layers className="h-3.5 w-3.5 text-emerald-600" />
                        Dùng tất cả các bộ ({totalSavedQuestions} câu)
                      </span>
                      {selectedSetId === "all" && (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Đang dùng
                        </span>
                      )}
                    </button>
                  )}

                  <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {customSets.map((set) => {
                      const isActive = selectedSetId === set.id;
                      const isRenaming = renamingSetId === set.id;

                      return (
                        <div
                          key={set.id}
                          onClick={() => {
                            if (!isRenaming) onSelectSetId(set.id);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 transition-colors ${
                            isActive
                              ? "border-sky-500 bg-sky-50/80"
                              : "border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            {isRenaming ? (
                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="text"
                                  value={renameDraft}
                                  maxLength={48}
                                  autoFocus
                                  onChange={(e) => setRenameDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitRename(set.id);
                                    if (e.key === "Escape") setRenamingSetId(null);
                                  }}
                                  className="w-full rounded-md border border-sky-300 bg-white px-2 py-1 text-xs font-bold text-slate-900 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => commitRename(set.id)}
                                  aria-label="Lưu tên bộ câu hỏi"
                                  className="rounded-md bg-sky-600 p-1 text-white hover:bg-sky-700"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRenamingSetId(null)}
                                  aria-label="Hủy đổi tên"
                                  className="rounded-md bg-slate-200 p-1 text-slate-700 hover:bg-slate-300"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-2">
                                  <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                    {set.name}
                                  </p>
                                  {isActive && (
                                    <span className="shrink-0 rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                      Đang dùng
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                                  {set.questions.length} câu · {formatSavedTime(set.createdAt)}
                                </p>
                              </>
                            )}
                          </div>

                          {!isRenaming && (
                            <div
                              className="flex shrink-0 items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingSetId(set.id);
                                  setRenameDraft(set.name);
                                }}
                                aria-label={`Đổi tên ${set.name}`}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-sky-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSet(set.id)}
                                aria-label={`Xóa bộ ${set.name}`}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Section B: Questions Preview for Active Set */}
            <div className="flex flex-1 flex-col">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {selectedSetId === "all" && customSets.length > 0
                  ? `Xem trước tất cả câu hỏi (${previewItems.length})`
                  : activeSpecificSet
                    ? `Câu hỏi trong "${activeSpecificSet.name}" (${previewItems.length})`
                    : "Xem trước câu hỏi (0)"}
              </h3>

              {previewItems.length === 0 ? (
                <div className="mt-2 flex flex-1 min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-5 text-center text-xs text-slate-500">
                  Chọn một bộ câu hỏi đã lưu ở trên hoặc dán câu hỏi mới ở cột bên trái để xem chi tiết từng câu tại đây.
                </div>
              ) : (
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {previewItems.map(({ setId, setName, question: q }, idx) => (
                    <div
                      key={`${setId}-${q.id}`}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-slate-500">
                              #{idx + 1}
                            </span>
                            <span className="truncate rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-semibold text-sky-800">
                              {q.topic}
                            </span>
                            {selectedSetId === "all" && (
                              <span className="truncate rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                                {setName}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-bold text-slate-900">
                            {q.question}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveQuestion(setId, q.id)}
                          aria-label={`Xóa câu hỏi ${idx + 1}`}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 grid gap-1 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          const isRight = optIdx === q.correctIndex;
                          return (
                            <div
                              key={optIdx}
                              className={`truncate rounded-md px-2 py-1 text-[11px] ${
                                isRight
                                  ? "bg-emerald-100 font-bold text-emerald-900"
                                  : "bg-white text-slate-600"
                              }`}
                              title={opt}
                            >
                              <span className="font-mono font-bold">
                                {OPTION_LABELS[optIdx]}.
                              </span>{" "}
                              {opt}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-7">
          <p className="text-xs text-slate-600">
            {customSets.length === 0 ? (
              "Chưa có bộ câu hỏi tùy chỉnh nào."
            ) : selectedSetId === "all" ? (
              <>
                Đang chọn:{" "}
                <span className="font-bold text-slate-900">
                  Tất cả các bộ ({totalSavedQuestions} câu)
                </span>
              </>
            ) : (
              <>
                Đang chọn:{" "}
                <span className="font-bold text-slate-900">
                  {activeSpecificSet?.name} ({activeSpecificSet?.questions.length ?? 0} câu)
                </span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            Hoàn tất cài đặt
          </button>
        </div>
      </div>
    </div>
  );
}
