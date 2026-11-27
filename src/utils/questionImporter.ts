import type { QuizQuestion } from "../types/game.ts";

export interface ImportResult {
  questions: QuizQuestion[];
  warnings: string[];
  error?: string;
}

export const PROMPT_PLACEHOLDERS = {
  count: "[NHẬP SỐ LƯỢNG CÂU, VD: 10]",
  topic: "[NHẬP CHỦ ĐỀ MONG MUỐN]",
  audience: "[NHẬP ĐỐI TƯỢNG / LỚP / ĐỘ TUỔI]",
  difficulty: "[NHẬP MỨC ĐỘ: Dễ / Trung bình / Nâng cao]",
} as const;

export interface PromptTemplateOptions {
  topic: string;
  count: string;
  audience: string;
  difficulty: string;
}

export const DEFAULT_PROMPT_OPTIONS: PromptTemplateOptions = {
  topic: "",
  count: "",
  audience: "",
  difficulty: "",
};

export function resolvePromptFields(
  options?: Partial<PromptTemplateOptions>,
): {
  count: { value: string; isCustom: boolean };
  topic: { value: string; isCustom: boolean };
  audience: { value: string; isCustom: boolean };
  difficulty: { value: string; isCustom: boolean };
} {
  const countVal = options?.count?.trim() || "";
  const topicVal = options?.topic?.trim() || "";
  const audienceVal = options?.audience?.trim() || "";
  const difficultyVal = options?.difficulty?.trim() || "";

  return {
    count: {
      value: countVal || PROMPT_PLACEHOLDERS.count,
      isCustom: Boolean(countVal),
    },
    topic: {
      value: topicVal || PROMPT_PLACEHOLDERS.topic,
      isCustom: Boolean(topicVal),
    },
    audience: {
      value: audienceVal || PROMPT_PLACEHOLDERS.audience,
      isCustom: Boolean(audienceVal),
    },
    difficulty: {
      value: difficultyVal || PROMPT_PLACEHOLDERS.difficulty,
      isCustom: Boolean(difficultyVal),
    },
  };
}

export function buildThirdPartyPrompt(
  options?: Partial<PromptTemplateOptions>,
): string {
  const fields = resolvePromptFields(options);

  return [
    `Hãy đóng vai giáo viên tạo giúp tôi đúng ${fields.count.value} câu hỏi trắc nghiệm tiếng Việt về chủ đề "${fields.topic.value}", dành cho đối tượng "${fields.audience.value}", mức độ "${fields.difficulty.value}".`,
    "",
    "Yêu cầu bắt buộc về định dạng để trò chơi đọc được tự động:",
    "- Mỗi câu hỏi ngắn gọn, rõ ràng, có đúng 4 lựa chọn A, B, C, D (mỗi lựa chọn dưới 15 từ) và chỉ có 1 đáp án đúng duy nhất.",
    "- Phân bổ đều vị trí đáp án đúng (A, B, C, D), không dồn vào một chữ cái.",
    "- Không viết lời mở đầu, không viết lời kết, không kẻ bảng Markdown, chỉ xuất danh sách câu hỏi theo đúng mẫu sau:",
    "",
    "Câu 1: [Nội dung câu hỏi]",
    "Chủ đề: [Tên chủ đề ngắn]",
    "A. [Lựa chọn A]",
    "B. [Lựa chọn B]",
    "C. [Lựa chọn C]",
    "D. [Lựa chọn D]",
    "Đáp án: [Chỉ ghi 1 chữ cái A, B, C hoặc D]",
    "Giải thích: [Giải thích ngắn gọn 1–2 câu dễ hiểu]",
  ].join("\n");
}

export const THIRD_PARTY_AI_PROMPT_TEMPLATE = buildThirdPartyPrompt();

export const SAMPLE_PASTE_TEMPLATE = `Câu 1: Trí tuệ nhân tạo (AI) giúp ích gì cho nông trại thông minh?
Chủ đề: Nông nghiệp thông minh
A. Phát hiện cây thiếu nước hoặc sâu bệnh qua hình ảnh
B. Làm trời tự đổ mưa bất cứ lúc nào
C. Biến sỏi đá thành hạt giống
D. Tự nấu cơm cho cả gia đình
Đáp án: A
Giải thích: Drone gắn camera AI phân tích màu sắc lá cây để phát hiện cây khô héo và tưới nước đúng chỗ.

Câu 2: Để AI phân biệt được quả táo và quả cam, chúng ta cần làm gì trước?
Chủ đề: Cách AI học tập
- [ ] Tắt màn hình máy tính suốt một tuần
- [x] Cho AI xem nhiều hình ảnh mẫu có gắn nhãn quả táo và quả cam
- [ ] Đặt quả táo lên bàn phím máy tính
- [ ] Đổi tên máy tính thành "Quả cam"
Giải thích: AI học từ dữ liệu! Càng có nhiều hình ảnh mẫu chính xác, AI nhận diện càng giỏi.

Câu 3: Khi trò chuyện với chatbot AI, thông tin nào em KHÔNG nên chia sẻ?
Chủ đề: An toàn AI
A. Bài tập toán lớp 4
B. Địa chỉ nhà riêng, số điện thoại và mật khẩu (đúng)
C. Câu hỏi vì sao bầu trời màu xanh
D. Yêu cầu kể chuyện cổ tích
Giải thích: Luôn giữ bí mật thông tin cá nhân như địa chỉ, số điện thoại và mật khẩu khi dùng các công cụ trực tuyến.`;

export const SAMPLE_MARKDOWN_TEMPLATE = SAMPLE_PASTE_TEMPLATE;

export const SAMPLE_JS_TEMPLATE = `export default [
  {
    topic: "Khái niệm AI",
    question: "Trí tuệ nhân tạo (AI) là gì?",
    options: [
      "Một loại phân bón cho cây trồng",
      "Chương trình máy tính có thể học hỏi từ dữ liệu để hỗ trợ con người",
      "Một chiếc điều khiển tivi thông thường",
      "Một trò chơi xếp hình bằng gỗ",
    ],
    correctIndex: 1,
    explanation:
      "AI giúp máy tính học từ dữ liệu, nhận biết hình ảnh, âm thanh và giải quyết nhiều vấn đề hữu ích.",
  },
];
`;

const DEFAULT_TOPIC = "Câu hỏi tự nhập";
const DEFAULT_EXPLANATION =
  "Đáp án chính xác! Hãy ghi nhớ kiến thức này nhé.";

const DECORATIVE_EMOJI_RE = /[❓📌🎯🔸🔹👉💡✅✔✓✔️]/gu;
const CORRECT_EMOJI_RE = /[✅✔✓✔️]/u;

function stripOuterBold(text: string): string {
  const trimmed = text.trim();
  if (
    trimmed.startsWith("**") &&
    trimmed.endsWith("**") &&
    trimmed.length > 4 &&
    !trimmed.slice(2, -2).includes("**")
  ) {
    return trimmed.slice(2, -2).trim();
  }
  return trimmed;
}

function stripDecorativeEmojis(text: string): string {
  return text.replace(DECORATIVE_EMOJI_RE, "").trim();
}

function cleanQuestionHeading(rawLine: string): string {
  let line = stripDecorativeEmojis(rawLine);
  line = line.replace(/^#{1,6}\s+/, "");
  line = stripOuterBold(line);
  line = line.replace(
    /^(?:Câu(?:\s+hỏi)?|Question|Q)\s*\d+\s*[:.)\-–]?\s*/i,
    "",
  );
  line = line.replace(/^\d+\s*[.)]\s+/, "");
  return stripOuterBold(line);
}

function parseAnswerToken(token: string, optionCount: number): number | null {
  const cleaned = stripOuterBold(stripDecorativeEmojis(token))
    .replace(/^(?:là|la)\s+/i, "")
    .replace(/^[.:)\s]+|[.\s]+$/g, "")
    .trim();
  if (!cleaned) return null;

  const letterMatch = cleaned.match(/^([A-Da-d])(?:[.)\s]|$)/);
  if (letterMatch) {
    const idx = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < optionCount) return idx;
  }

  const numMatch = cleaned.match(/^(\d+)$/);
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= optionCount) return n - 1;
    if (n === 0 && optionCount > 0) return 0;
  }

  return null;
}

function cleanOptionMarkers(rawOption: string): {
  text: string;
  markedCorrect: boolean;
} {
  let markedCorrect = CORRECT_EMOJI_RE.test(rawOption);
  let text = stripDecorativeEmojis(rawOption);

  // Check whole option wrapped in **...**
  if (
    text.startsWith("**") &&
    text.endsWith("**") &&
    text.length > 4 &&
    !text.slice(2, -2).includes("**")
  ) {
    markedCorrect = true;
    text = text.slice(2, -2).trim();
  }

  // Strip optional leading A./B./C./D. if present inside checkbox/bullet
  text = text.replace(/^(?:\*\*)?[A-Da-d](?:\*\*)?\s*[.)]\s+/, "");

  // Check trailing markers like (đúng), [đúng], (correct), or trailing *
  const trailingMarkerRegex =
    /\s*(?:\((?:đúng|correct|true)\)|\[(?:đúng|correct|true)\]|\*)\s*$/i;
  if (trailingMarkerRegex.test(text)) {
    markedCorrect = true;
    text = text.replace(trailingMarkerRegex, "").trim();
  }

  // Re-check outer bold after stripping prefixes/suffixes
  if (
    text.startsWith("**") &&
    text.endsWith("**") &&
    text.length > 4 &&
    !text.slice(2, -2).includes("**")
  ) {
    markedCorrect = true;
    text = text.slice(2, -2).trim();
  }

  return { text, markedCorrect };
}

function isOptionLine(line: string): boolean {
  const cleaned = stripDecorativeEmojis(line);
  if (/^[-*+]\s*\[([ xX✓✔])\]\s*(.+)$/.test(cleaned)) return true;
  if (/^(?:[-*+]\s+)?(\*)?\s*(?:\*\*)?[A-Da-d](?:\*\*)?\s*[.)]\s+(.+)$/.test(cleaned)) {
    return true;
  }
  return false;
}

function isMetadataLine(line: string): boolean {
  const cleaned = stripDecorativeEmojis(line)
    .replace(/^>\s*/, "")
    .replace(/^[-*+]\s+/, "")
    .replace(/^(?:->|=>)\s*/, "")
    .trim();

  return (
    /^(?:\*\*)?(?:Chủ đề|Chu de|Topic|Category)(?:\*\*)?\s*:/i.test(cleaned) ||
    /^(?:\*\*)?(?:Giải thích|Giai thich|Explanation|Explain|Note)(?:\*\*)?\s*:/i.test(
      cleaned,
    ) ||
    /^(?:\*\*)?(?:Đáp án đúng|Dap an dung|Đáp án|Dap an|Answer|Correct)(?:\*\*)?(?:\s+(?:là|la))?\s*:/i.test(
      cleaned,
    ) ||
    /^(?:Đáp án đúng|Dap an dung|Đáp án|Answer)\s+(?:là|la)\s+[A-Da-d1-4]\b/i.test(
      cleaned,
    ) ||
    /^(?:->|=>)\s*(?:Đáp án(?:\s+đúng)?\s*[:\s]*)?[A-Da-d1-4]\b/i.test(
      stripDecorativeEmojis(line),
    )
  );
}

/**
 * Splits inline multi-column options (e.g., "A. X   B. Y   C. Z   D. W") onto separate lines.
 */
function expandInlineOptions(lines: string[]): string[] {
  const expanded: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const startsWithOption =
      /^(?:[-*+]\s+)?(?:[✅✔✓✔️*]\s*)?(?:\*\*)?[ACac](?:\*\*)?\s*[.)]\s+/.test(
        line,
      );
    if (
      startsWithOption &&
      /\s+(?=(?:[✅✔✓✔️*]\s*)?(?:\*\*)?[B-Db-d](?:\*\*)?\s*[.)]\s+\S)/.test(line)
    ) {
      const parts = line.split(
        /\s+(?=(?:[✅✔✓✔️*]\s*)?(?:\*\*)?[B-Db-d](?:\*\*)?\s*[.)]\s+\S)/,
      );
      if (parts.length >= 2) {
        expanded.push(...parts.map((p) => p.trim()).filter(Boolean));
        continue;
      }
    }
    expanded.push(rawLine);
  }
  return expanded;
}

/**
 * Extracts a trailing "Đáp án / Answer key" section (common in ChatGPT / Word exports).
 */
function extractTrailingAnswerKey(lines: string[]): {
  contentLines: string[];
  answerKeyMap: Map<number, string>;
} {
  const answerKeyMap = new Map<number, string>();
  const lastOptionIdx = lines.reduce(
    (acc, l, idx) => (isOptionLine(l.trim()) ? idx : acc),
    -1,
  );
  if (lastOptionIdx === -1) {
    return { contentLines: lines, answerKeyMap };
  }

  let keyStartIdx = -1;
  for (let i = lastOptionIdx + 1; i < lines.length; i++) {
    const cleaned = stripOuterBold(stripDecorativeEmojis(lines[i]))
      .replace(/^#{1,6}\s+/, "")
      .replace(/^>\s*/, "")
      .trim();
    if (
      /^(?:Bảng\s+đáp\s+án|Đáp\s+án(?:\s+đúng)?|Answer\s*key|Key)\s*:?\s*$/i.test(
        cleaned,
      )
    ) {
      keyStartIdx = i;
      break;
    }
  }

  if (keyStartIdx !== -1) {
    const keyLines = lines.slice(keyStartIdx + 1);
    for (const kl of keyLines) {
      const cleaned = stripOuterBold(stripDecorativeEmojis(kl));
      if (!cleaned) continue;
      const pairs = cleaned.matchAll(
        /(?:Câu\s*)?(\d+)\s*[:.\-–)]*\s*([A-Da-d1-4])\b/gi,
      );
      for (const m of pairs) {
        answerKeyMap.set(Number(m[1]), m[2].toUpperCase());
      }
    }
    if (answerKeyMap.size > 0) {
      return {
        contentLines: lines.slice(0, keyStartIdx),
        answerKeyMap,
      };
    }
  }

  return { contentLines: lines, answerKeyMap };
}

function splitMarkdownIntoBlocks(content: string): {
  blocks: string[][];
  answerKeyMap: Map<number, string>;
} {
  const rawLines = content.replace(/\r\n?/g, "\n").split("\n");
  const normalizedLines = expandInlineOptions(rawLines);
  const { contentLines, answerKeyMap } = extractTrailingAnswerKey(normalizedLines);

  const blocks: string[][] = [];
  let current: string[] = [];
  let currentHasOptions = false;
  let currentHasMetadataAfterOptions = false;
  let prevBlank = true;

  const flush = () => {
    while (current.length > 0 && current[0].trim() === "") current.shift();
    while (current.length > 0 && current[current.length - 1].trim() === "") {
      current.pop();
    }
    if (current.length > 0) {
      blocks.push(current);
      current = [];
    }
    currentHasOptions = false;
    currentHasMetadataAfterOptions = false;
  };

  for (const line of contentLines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (current.length > 0) current.push(line);
      prevBlank = true;
      continue;
    }

    if (/^-{3,}\s*$/.test(trimmed)) {
      flush();
      prevBlank = true;
      continue;
    }

    const stripped = stripDecorativeEmojis(trimmed);
    const isHeading = /^#{1,6}\s+/.test(stripped);
    const isExplicitQuestion =
      /^(?:\*\*)?(?:Câu(?:\s+hỏi)?|Question|Q)\s*\d+\s*[:.)\-–]/i.test(stripped);
    const isNumberedQuestion = /^\d+\s*[.)]\s+\S/.test(stripped);
    const lineIsOption = isOptionLine(trimmed);
    const lineIsBulletOption = /^[-*+]\s+/.test(stripped);
    const lineIsMeta = isMetadataLine(trimmed);
    const hasContent = current.some((l) => l.trim() !== "");

    const startsPlainNewQuestion =
      currentHasOptions &&
      !lineIsOption &&
      !lineIsBulletOption &&
      !lineIsMeta &&
      (prevBlank || !currentHasMetadataAfterOptions);

    if (
      hasContent &&
      (isHeading ||
        isExplicitQuestion ||
        (isNumberedQuestion && (currentHasOptions || prevBlank)) ||
        startsPlainNewQuestion)
    ) {
      flush();
    }

    current.push(line);
    if (lineIsOption || (lineIsBulletOption && !lineIsMeta)) {
      currentHasOptions = true;
    } else if (currentHasOptions && lineIsMeta) {
      currentHasMetadataAfterOptions = true;
    }
    prevBlank = false;
  }

  flush();
  return { blocks, answerKeyMap };
}

export function parseQuestionsFromMarkdown(
  content: string,
  sourceLabel = "đoạn văn",
): ImportResult {
  const trimmed = content.trim();
  if (!trimmed) {
    return {
      questions: [],
      warnings: [],
      error: "Nội dung đang trống. Vui lòng dán đoạn văn câu hỏi.",
    };
  }

  const { blocks, answerKeyMap } = splitMarkdownIntoBlocks(trimmed);
  const questions: QuizQuestion[] = [];
  const warnings: string[] = [];
  const seed = Date.now();

  blocks.forEach((blockLines) => {
    let topic = "";
    let explanation = "";
    let explicitAnswerToken = "";
    const questionLines: string[] = [];
    const options: string[] = [];
    let markedCorrectIdx: number | null = null;

    for (const rawLine of blockLines) {
      const line = rawLine.trim();
      if (!line) continue;

      const metaCandidate = stripDecorativeEmojis(line)
        .replace(/^>\s*/, "")
        .replace(/^[-*+]\s+/, "")
        .replace(/^(?:->|=>)\s*/, "")
        .trim();

      const topicMatch = metaCandidate.match(
        /^(?:\*\*)?(?:Chủ đề|Chu de|Topic|Category)(?:\*\*)?\s*:\s*(.+)$/i,
      );
      if (topicMatch) {
        topic = stripOuterBold(topicMatch[1]);
        continue;
      }

      const expMatch = metaCandidate.match(
        /^(?:\*\*)?(?:Giải thích|Giai thich|Explanation|Explain|Note)(?:\*\*)?\s*:\s*(.+)$/i,
      );
      if (expMatch) {
        explanation = stripOuterBold(expMatch[1]);
        continue;
      }

      const ansMatch = metaCandidate.match(
        /^(?:\*\*)?(?:Đáp án đúng|Dap an dung|Đáp án|Dap an|Answer|Correct)(?:\*\*)?(?:\s+(?:là|la))?\s*[:\s]\s*(.+)$/i,
      );
      if (ansMatch) {
        explicitAnswerToken = ansMatch[1].trim();
        continue;
      }

      const arrowAnsMatch = stripDecorativeEmojis(line).match(
        /^(?:->|=>)\s*([A-Da-d1-4])(?:[.)\s]|$)/,
      );
      if (arrowAnsMatch) {
        explicitAnswerToken = arrowAnsMatch[1];
        continue;
      }

      // 1. Checkbox option: - [x] ... or * [ ] ...
      const checkboxMatch = line.match(
        /^(?:[✅✔✓✔️]\s*)?[-*+]\s*\[([ xX✓✔])\]\s*(.+)$/,
      );
      if (checkboxMatch) {
        const isChecked = checkboxMatch[1] !== " ";
        const cleaned = cleanOptionMarkers(checkboxMatch[2]);
        if (cleaned.text) {
          const idx = options.length;
          options.push(cleaned.text);
          if (
            (isChecked || cleaned.markedCorrect) &&
            markedCorrectIdx === null
          ) {
            markedCorrectIdx = idx;
          }
        }
        continue;
      }

      // 2. Lettered option: A. ..., - A) ..., ✅ A. ..., *A. ..., **A.** ...
      const strippedCheck = line.replace(/^[✅✔✓✔️]+\s*/, "");
      const hasLeadingCheck = strippedCheck !== line;
      const letterOptionMatch = strippedCheck.match(
        /^(?:[-*+]\s+)?(\*)?\s*(?:\*\*)?([A-Da-d])(?:\*\*)?\s*[.)]\s+(.+)$/,
      );
      if (letterOptionMatch) {
        const leadingStar = Boolean(letterOptionMatch[1]);
        const cleaned = cleanOptionMarkers(letterOptionMatch[3]);
        if (cleaned.text) {
          const idx = options.length;
          options.push(cleaned.text);
          if (
            (hasLeadingCheck || leadingStar || cleaned.markedCorrect) &&
            markedCorrectIdx === null
          ) {
            markedCorrectIdx = idx;
          }
        }
        continue;
      }

      // 3. Plain bullet option: - ... or * ...
      const bulletMatch = strippedCheck.match(/^[-*+]\s+(.+)$/);
      if (bulletMatch) {
        const cleaned = cleanOptionMarkers(bulletMatch[1]);
        if (cleaned.text) {
          const idx = options.length;
          options.push(cleaned.text);
          if (
            (hasLeadingCheck || cleaned.markedCorrect) &&
            markedCorrectIdx === null
          ) {
            markedCorrectIdx = idx;
          }
        }
        continue;
      }

      if (options.length === 0) {
        questionLines.push(line);
      }
    }

    // Ignore conversational AI intro/outro lines or pure document headings with 0 options
    if (options.length === 0 && !explicitAnswerToken) {
      return;
    }

    const questionText = cleanQuestionHeading(questionLines.join(" "));
    if (questionText.length < 3) {
      warnings.push("Có 1 khối thiếu nội dung câu hỏi, đã bỏ qua.");
      return;
    }

    if (options.length < 2) {
      warnings.push(
        `Câu "${questionText.slice(0, 40)}...": cần ít nhất 2 đáp án, đã bỏ qua.`,
      );
      return;
    }

    let finalOptions = options;
    if (finalOptions.length > 4) {
      warnings.push(
        `Câu "${questionText.slice(0, 40)}...": có ${finalOptions.length} đáp án, chỉ giữ 4 đáp án đầu.`,
      );
      finalOptions = finalOptions.slice(0, 4);
    }

    let correctIndex = markedCorrectIdx;
    if (explicitAnswerToken) {
      const parsedIdx = parseAnswerToken(explicitAnswerToken, finalOptions.length);
      if (parsedIdx !== null) {
        correctIndex = parsedIdx;
      }
    }
    if (correctIndex === null) {
      const keyToken = answerKeyMap.get(questions.length + 1);
      if (keyToken) {
        const parsedIdx = parseAnswerToken(keyToken, finalOptions.length);
        if (parsedIdx !== null) {
          correctIndex = parsedIdx;
        }
      }
    }

    if (
      correctIndex === null ||
      correctIndex < 0 ||
      correctIndex >= finalOptions.length
    ) {
      warnings.push(
        `Câu "${questionText.slice(0, 40)}...": chưa rõ đáp án đúng (thêm "Đáp án: A", [x], **in đậm** hoặc (đúng)), đã bỏ qua.`,
      );
      return;
    }

    questions.push({
      id: `paste-${seed}-${questions.length + 1}`,
      topic: topic || DEFAULT_TOPIC,
      question: questionText,
      options: finalOptions,
      correctIndex,
      explanation: explanation || DEFAULT_EXPLANATION,
    });
  });

  if (questions.length === 0) {
    return {
      questions: [],
      warnings,
      error: `Không tìm thấy câu hỏi hợp lệ trong ${sourceLabel}. Hãy kiểm tra mỗi câu có ít nhất 2 lựa chọn (A/B/C/D hoặc gạch đầu dòng) và chỉ rõ đáp án đúng.`,
    };
  }

  return { questions, warnings };
}

/**
 * Safe recursive-descent parser for JS/JSON array/object literals (no eval/Function).
 */
class JsLiteralParser {
  private readonly src: string;
  private pos = 0;

  constructor(src: string) {
    this.src = src;
  }

  public parseRoot(): unknown {
    this.skipToRootValue();
    const val = this.parseValue();
    this.skipWhitespaceAndComments();
    return val;
  }

  private skipWhitespaceAndComments() {
    while (this.pos < this.src.length) {
      const ch = this.src[this.pos];
      if (/\s/.test(ch)) {
        this.pos++;
        continue;
      }
      if (ch === "/" && this.src[this.pos + 1] === "/") {
        this.pos += 2;
        while (this.pos < this.src.length && this.src[this.pos] !== "\n") {
          this.pos++;
        }
        continue;
      }
      if (ch === "/" && this.src[this.pos + 1] === "*") {
        this.pos += 2;
        while (
          this.pos < this.src.length &&
          !(this.src[this.pos] === "*" && this.src[this.pos + 1] === "/")
        ) {
          this.pos++;
        }
        if (this.pos >= this.src.length) {
          throw new Error("Chú thích /* ... */ chưa được đóng.");
        }
        this.pos += 2;
        continue;
      }
      break;
    }
  }

  private skipToRootValue() {
    this.skipWhitespaceAndComments();
    const slice = this.src.slice(this.pos);
    const prefixMatch = slice.match(
      /^(?:export\s+default\s+|export\s+(?:const|let|var)\s+[A-Za-z_$][A-Za-z0-9_$]*(?:\s*:\s*[^=]+)?\s*=\s*|module\.exports\s*=\s*|exports\.[A-Za-z_$][A-Za-z0-9_$]*\s*=\s*|(?:const|let|var)\s+[A-Za-z_$][A-Za-z0-9_$]*(?:\s*:\s*[^=]+)?\s*=\s*)/,
    );
    if (prefixMatch) {
      this.pos += prefixMatch[0].length;
      this.skipWhitespaceAndComments();
    }
  }

  private parseValue(): unknown {
    this.skipWhitespaceAndComments();
    if (this.pos >= this.src.length) {
      throw new Error("Dữ liệu JavaScript kết thúc đột ngột.");
    }

    const ch = this.src[this.pos];
    if (ch === "[") return this.parseArray();
    if (ch === "{") return this.parseObject();
    if (ch === '"' || ch === "'" || ch === "`") return this.parseString(ch);
    if (ch === "-" || ch === "+" || (ch >= "0" && ch <= "9")) {
      return this.parseNumber();
    }

    const rest = this.src.slice(this.pos);
    const kwMatch = rest.match(/^(true|false|null|undefined)\b/);
    if (kwMatch) {
      this.pos += kwMatch[1].length;
      if (kwMatch[1] === "true") return true;
      if (kwMatch[1] === "false") return false;
      return null;
    }

    throw new Error(
      `Không hỗ trợ cú pháp động tại vị trí ${this.pos + 1} ("${this.src.slice(this.pos, this.pos + 24)}").`,
    );
  }

  private parseArray(): unknown[] {
    this.pos++;
    const arr: unknown[] = [];
    while (this.pos < this.src.length) {
      this.skipWhitespaceAndComments();
      if (this.src[this.pos] === "]") {
        this.pos++;
        return arr;
      }
      arr.push(this.parseValue());
      this.skipWhitespaceAndComments();
      if (this.src[this.pos] === ",") {
        this.pos++;
        continue;
      }
      if (this.src[this.pos] === "]") {
        this.pos++;
        return arr;
      }
      throw new Error(`Thiếu dấu phẩy ',' hoặc ']' trong mảng tại vị trí ${this.pos + 1}.`);
    }
    throw new Error("Mảng '[' chưa được đóng bằng ']'.");
  }

  private parseObject(): Record<string, unknown> {
    this.pos++;
    const obj: Record<string, unknown> = {};
    while (this.pos < this.src.length) {
      this.skipWhitespaceAndComments();
      if (this.src[this.pos] === "}") {
        this.pos++;
        return obj;
      }

      let key: string;
      const ch = this.src[this.pos];
      if (ch === '"' || ch === "'") {
        key = this.parseString(ch);
      } else {
        const idMatch = this.src.slice(this.pos).match(/^[A-Za-z_$][A-Za-z0-9_$]*/);
        if (!idMatch) {
          throw new Error(`Tên thuộc tính không hợp lệ tại vị trí ${this.pos + 1}.`);
        }
        key = idMatch[0];
        this.pos += key.length;
      }

      this.skipWhitespaceAndComments();
      if (this.src[this.pos] !== ":") {
        throw new Error(`Thiếu dấu ':' sau thuộc tính "${key}".`);
      }
      this.pos++;
      obj[key] = this.parseValue();

      this.skipWhitespaceAndComments();
      if (this.src[this.pos] === ",") {
        this.pos++;
        continue;
      }
      if (this.src[this.pos] === "}") {
        this.pos++;
        return obj;
      }
      throw new Error(`Thiếu dấu phẩy ',' hoặc '}' trong object tại vị trí ${this.pos + 1}.`);
    }
    throw new Error("Object '{' chưa được đóng bằng '}'.");
  }

  private parseString(quote: string): string {
    this.pos++;
    let out = "";
    while (this.pos < this.src.length) {
      const ch = this.src[this.pos];
      if (ch === quote) {
        this.pos++;
        return out;
      }
      if (quote === "`" && ch === "$" && this.src[this.pos + 1] === "{") {
        throw new Error("Không hỗ trợ biểu thức nội suy ${...} trong chuỗi template.");
      }
      if (ch === "\\") {
        this.pos++;
        if (this.pos >= this.src.length) break;
        const esc = this.src[this.pos];
        this.pos++;
        switch (esc) {
          case "n":
            out += "\n";
            break;
          case "r":
            out += "\r";
            break;
          case "t":
            out += "\t";
            break;
          case "\\":
            out += "\\";
            break;
          case "'":
            out += "'";
            break;
          case '"':
            out += '"';
            break;
          case "`":
            out += "`";
            break;
          case "u": {
            const hex = this.src.slice(this.pos, this.pos + 4);
            if (/^[0-9a-fA-F]{4}$/.test(hex)) {
              out += String.fromCharCode(parseInt(hex, 16));
              this.pos += 4;
            }
            break;
          }
          default:
            out += esc;
        }
        continue;
      }
      out += ch;
      this.pos++;
    }
    throw new Error("Chuỗi ký tự chưa được đóng dấu ngoặc.");
  }

  private parseNumber(): number {
    const match = this.src
      .slice(this.pos)
      .match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (!match) {
      throw new Error(`Số không hợp lệ tại vị trí ${this.pos + 1}.`);
    }
    this.pos += match[0].length;
    return Number(match[0]);
  }
}

export function parseQuestionsFromJs(
  content: string,
  sourceLabel = "javascript",
): ImportResult {
  const trimmed = content.trim();
  if (!trimmed) {
    return {
      questions: [],
      warnings: [],
      error: "Nội dung JavaScript đang trống.",
    };
  }

  let parsed: unknown;
  try {
    const parser = new JsLiteralParser(trimmed);
    parsed = parser.parseRoot();
  } catch (err: unknown) {
    return {
      questions: [],
      warnings: [],
      error:
        err instanceof Error
          ? `Lỗi đọc ${sourceLabel}: ${err.message}`
          : `Không thể phân tích ${sourceLabel}.`,
    };
  }

  let rawList: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.questions)) rawList = obj.questions;
    else if (Array.isArray(obj.data)) rawList = obj.data;
    else if (Array.isArray(obj.items)) rawList = obj.items;
  }

  if (!rawList) {
    return {
      questions: [],
      warnings: [],
      error: `Dữ liệu ${sourceLabel} cần là một mảng câu hỏi [...] hoặc object { questions: [...] }.`,
    };
  }

  const questions: QuizQuestion[] = [];
  const warnings: string[] = [];
  const seed = Date.now();

  rawList.forEach((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      warnings.push(`Mục #${idx + 1}: không phải object câu hỏi hợp lệ, đã bỏ qua.`);
      return;
    }

    const rec = item as Record<string, unknown>;
    const questionText = String(
      rec.question ?? rec.q ?? rec.prompt ?? rec.title ?? rec.text ?? "",
    ).trim();

    if (questionText.length < 3) {
      warnings.push(`Mục #${idx + 1}: thiếu trường "question", đã bỏ qua.`);
      return;
    }

    const rawOptionsField = rec.options ?? rec.choices ?? rec.answers;
    let options: string[] = [];
    if (Array.isArray(rawOptionsField)) {
      options = rawOptionsField.map((o) => String(o ?? "").trim()).filter(Boolean);
    } else if (rawOptionsField && typeof rawOptionsField === "object") {
      const optMap = rawOptionsField as Record<string, unknown>;
      options = ["A", "B", "C", "D"]
        .map((k) => optMap[k] ?? optMap[k.toLowerCase()])
        .map((v) => String(v ?? "").trim())
        .filter(Boolean);
    }

    if (options.length < 2) {
      warnings.push(
        `Câu "${questionText.slice(0, 40)}...": cần ít nhất 2 lựa chọn trong "options", đã bỏ qua.`,
      );
      return;
    }
    if (options.length > 4) {
      warnings.push(
        `Câu "${questionText.slice(0, 40)}...": chỉ giữ 4 đáp án đầu tiên.`,
      );
      options = options.slice(0, 4);
    }

    let correctIndex: number | null = null;
    const rawIdxCandidate = rec.correctIndex ?? rec.answerIndex;
    if (typeof rawIdxCandidate === "number" && Number.isInteger(rawIdxCandidate)) {
      correctIndex = rawIdxCandidate;
    } else {
      const rawAnswer = rec.correct ?? rec.answer ?? rec.correctAnswer;
      if (typeof rawAnswer === "number" && Number.isInteger(rawAnswer)) {
        correctIndex = rawAnswer;
      } else if (typeof rawAnswer === "string") {
        const token = rawAnswer.trim();
        const byToken = parseAnswerToken(token, options.length);
        if (byToken !== null) {
          correctIndex = byToken;
        } else {
          const exactIdx = options.findIndex(
            (opt) => opt.toLowerCase() === token.toLowerCase(),
          );
          if (exactIdx !== -1) {
            correctIndex = exactIdx;
          }
        }
      }
    }

    if (
      correctIndex === null ||
      correctIndex < 0 ||
      correctIndex >= options.length
    ) {
      warnings.push(
        `Câu "${questionText.slice(0, 40)}...": "correctIndex" / "answer" không hợp lệ, đã bỏ qua.`,
      );
      return;
    }

    const topic =
      String(rec.topic ?? rec.category ?? DEFAULT_TOPIC).trim() || DEFAULT_TOPIC;
    const explanation =
      String(
        rec.explanation ?? rec.explain ?? rec.note ?? DEFAULT_EXPLANATION,
      ).trim() || DEFAULT_EXPLANATION;

    questions.push({
      id: `js-${seed}-${questions.length + 1}`,
      topic,
      question: questionText,
      options,
      correctIndex,
      explanation,
    });
  });

  if (questions.length === 0) {
    return {
      questions: [],
      warnings,
      error: `Không trích xuất được câu hỏi hợp lệ từ ${sourceLabel}.`,
    };
  }

  return { questions, warnings };
}

function looksLikeJsData(text: string): boolean {
  return /^(\[|\{|export\s+default|export\s+(?:const|let|var)|module\.exports|(?:const|let|var)\s+)/.test(
    text.trim(),
  );
}

/**
 * Auto-detects and parses pasted text from ChatGPT, Gemini, Word, Google Docs, Markdown, or JS/JSON.
 */
export function parseQuestionsFromPastedText(content: string): ImportResult {
  const trimmed = content.trim();
  if (!trimmed) {
    return {
      questions: [],
      warnings: [],
      error: "Vui lòng dán đoạn văn chứa câu hỏi trước khi nhập.",
    };
  }

  // 1. Check for a fenced JS/JSON code block inside pasted AI output
  const fenceMatch = trimmed.match(
    /```(js|javascript|json|ts|md|markdown|txt|text)?[ \t]*\r?\n([\s\S]*?)```/i,
  );
  if (fenceMatch) {
    const lang = (fenceMatch[1] || "").toLowerCase();
    const inner = fenceMatch[2].trim();
    if (
      ["js", "javascript", "json", "ts"].includes(lang) ||
      (lang === "" && looksLikeJsData(inner))
    ) {
      const jsRes = parseQuestionsFromJs(inner, "đoạn mã JS/JSON");
      if (jsRes.questions.length > 0 || ["js", "javascript", "json"].includes(lang)) {
        return jsRes;
      }
    }
    if (["md", "markdown", "txt", "text", ""].includes(lang)) {
      return parseQuestionsFromMarkdown(inner, "đoạn văn đã dán");
    }
  }

  // 2. Direct JS/JSON paste
  if (looksLikeJsData(trimmed)) {
    const jsRes = parseQuestionsFromJs(trimmed, "dữ liệu JS/JSON");
    if (jsRes.questions.length > 0) {
      return jsRes;
    }
    // Only return JS error directly if it doesn't look like regular A./B./Câu text
    if (!/\b(?:Câu|Question)\s*\d+/i.test(trimmed)) {
      return jsRes;
    }
  }

  // 3. Universal text / Markdown / ChatGPT / Word copy-paste
  return parseQuestionsFromMarkdown(trimmed, "đoạn văn đã dán");
}

export function parseQuestionsByFormat(
  content: string,
  formatOrFilename: "md" | "js" | string,
): ImportResult {
  const lower = formatOrFilename.toLowerCase().trim();
  if (lower === "js" || /\.(?:js|mjs|cjs)$/.test(lower)) {
    return parseQuestionsFromJs(content, formatOrFilename);
  }
  if (lower === "md" || /\.(?:md|markdown)$/.test(lower)) {
    return parseQuestionsFromMarkdown(content, formatOrFilename);
  }
  return parseQuestionsFromPastedText(content);
}
