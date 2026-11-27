import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  HelpCircle,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { QuizQuestion } from "../types/game.ts";
import {
  DEFAULT_PROMPT_OPTIONS,
  SAMPLE_PASTE_TEMPLATE,
  buildThirdPartyPrompt,
  parseQuestionsFromPastedText,
  resolvePromptFields,
} from "../utils/questionImporter.ts";

interface QuestionManagerModalProps {
  customQuestions: QuizQuestion[];
  onImportQuestions: (questions: QuizQuestion[], mode: "append" | "replace") => void;
  onRemoveQuestion: (id: string) => void;
  onClearAll: () => void;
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
  customQuestions,
  onImportQuestions,
  onRemoveQuestion,
  onClearAll,
  onClose,
}: QuestionManagerModalProps) {
  const [importMode, setImportMode] = useState<"append" | "replace">("append");
  const [pasteText, setPasteText] = useState<string>("");
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [showPromptBox, setShowPromptBox] = useState<boolean>(true);
  const [promptTopic, setPromptTopic] = useState<string>(DEFAULT_PROMPT_OPTIONS.topic);
  const [promptCount, setPromptCount] = useState<string>(DEFAULT_PROMPT_OPTIONS.count);
  const [promptAudience, setPromptAudience] = useState<string>(
    DEFAULT_PROMPT_OPTIONS.audience,
  );
  const [promptDifficulty, setPromptDifficulty] = useState<string>(
    DEFAULT_PROMPT_OPTIONS.difficulty,
  );
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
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

  const promptOptions = {
    topic: promptTopic,
    count: promptCount,
    audience: promptAudience,
    difficulty: promptDifficulty,
  };
  const resolvedFields = resolvePromptFields(promptOptions);
  const generatedPrompt = buildThirdPartyPrompt(promptOptions);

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

    onImportQuestions(result.questions, importMode);
    setFeedback({
      type: "success",
      message: `Đã nhập thành công ${result.questions.length} câu hỏi.`,
      warnings: result.warnings,
    });
    setPasteText("");
  };

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-slate-900/55 p-4 sm:items-center sm:p-6">
      <div className="my-auto w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4 sm:px-8">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              Nhập câu hỏi bằng Copy - Paste
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Dán đoạn văn câu hỏi từ ChatGPT, Gemini, Word, Google Docs, Markdown hoặc JS — hệ thống tự nhận diện.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ cài đặt câu hỏi"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12">
          {/* Left Column: Standard Prompt + Direct Copy-Paste Input */}
          <div className="space-y-4 lg:col-span-6">
            {/* Standard Prompt Template Card */}
            <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
              <div>
                <p className="text-xs font-extrabold text-indigo-950 sm:text-sm">
                  Chưa có sẵn bộ câu hỏi? Dùng Prompt mẫu chuẩn
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-indigo-800">
                  Điền nhanh các ô bên dưới hoặc copy Prompt rồi tự sửa phần tô vàng trước khi gửi cho ChatGPT / Gemini.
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
                  <span>{showPromptBox ? "Thu gọn" : "Tùy chỉnh & Xem Prompt"}</span>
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
                        placeholder="VD: Toán lớp 4, Lịch sử, Tiếng Anh..."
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
                        placeholder="VD: Dễ / Trung bình / Nâng cao"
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
                  <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg border border-indigo-100 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700 select-text">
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

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setImportMode("append")}
                  className={`rounded-md px-2.5 py-1.5 transition-colors ${
                    importMode === "append"
                      ? "bg-white text-sky-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Thêm vào danh sách
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode("replace")}
                  className={`rounded-md px-2.5 py-1.5 transition-colors ${
                    importMode === "replace"
                      ? "bg-white text-amber-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Thay thế toàn bộ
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
                  <span>{showGuide ? "Ẩn ví dụ" : "Xem ví dụ định dạng"}</span>
                </button>
              </div>
            </div>

            <div>
              <textarea
                rows={6}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Dán đoạn văn câu hỏi từ công cụ thứ 3 vào đây, ví dụ:\n\nCâu 1: Nội dung câu hỏi?\nA. Lựa chọn A\nB. Lựa chọn B\nC. Lựa chọn C\nD. Lựa chọn D\nĐáp án: B\nGiải thích: ...`}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-800 outline-none focus:border-sky-500 focus:bg-white sm:text-sm"
              />
            </div>

            <button
              type="button"
              disabled={!pasteText.trim()}
              onClick={handlePasteImport}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ClipboardPaste className="h-4 w-4" />
              <span>Nhập câu hỏi</span>
            </button>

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
                className={`rounded-xl border p-3.5 text-xs ${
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

          {/* Right Column: Imported Questions Preview */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-800">
                  Danh sách câu hỏi đã nhập ({customQuestions.length})
                </h3>
                {customQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa tất cả</span>
                  </button>
                )}
              </div>

              {customQuestions.length === 0 ? (
                <div className="mt-3 flex h-80 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-6 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    Chưa có câu hỏi tự nhập nào
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Điền chủ đề mong muốn (hoặc sửa phần tô vàng trong Prompt mẫu), gửi cho ChatGPT / Gemini rồi dán kết quả vào ô bên trái.
                  </p>
                </div>
              ) : (
                <div className="mt-3 max-h-96 space-y-2.5 overflow-y-auto pr-1">
                  {customQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-slate-500">
                              #{idx + 1}
                            </span>
                            <span className="truncate rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-semibold text-sky-800">
                              {q.topic}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-bold text-slate-900 sm:text-sm">
                            {q.question}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveQuestion(q.id)}
                          aria-label={`Xóa câu hỏi ${idx + 1}`}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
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

            <div className="mt-5">
              <button
                type="button"
                onClick={onClose}
                className="flex w-full items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
              >
                Hoàn tất cài đặt
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
