import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

interface GenerateQuestionsBody {
  count?: number;
  sessionSeed?: string;
}

interface GeneratedQuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function generateElementaryAIQuestions(
  count: number,
  sessionSeed: string,
): Promise<GeneratedQuizQuestion[]> {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error(
      "Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa API trong mục Settings > Secrets hoặc chọn bộ câu hỏi ngoại tuyến.",
    );
    (err as Error & { statusCode?: number; code?: string }).statusCode = 503;
    (err as Error & { statusCode?: number; code?: string }).code = "MISSING_API_KEY";
    throw err;
  }

  const clampedCount = Math.max(1, Math.min(30, Math.floor(count)));

  const systemInstruction = [
    "Bạn là giáo viên Tin học và Trí tuệ nhân tạo (AI) vui tính đang dạy học sinh tiểu học Việt Nam (lớp 1 đến lớp 5, độ tuổi 6–11 tuổi).",
    "Hãy tạo bộ câu hỏi trắc nghiệm tiếng Việt hoàn toàn mới, chính xác, gần gũi và dễ hiểu cho lứa tuổi tiểu học.",
    "Các chủ đề cần đa dạng: (1) Khái niệm AI là gì và khác máy móc thông thường thế nào, (2) AI học từ dữ liệu ví dụ ra sao, (3) AI nhận diện hình ảnh, khuôn mặt, giọng nói và dịch ngôn ngữ, (4) Robot & drone thông minh trong nông nghiệp, đời sống, (5) Quy tắc an toàn, bảo mật thông tin cá nhân và sử dụng AI trung thực ở trường học.",
    "Mỗi câu hỏi có đúng 4 đáp án ngắn gọn (dưới 15 từ mỗi đáp án), chỉ có 1 đáp án đúng duy nhất.",
    "Trộn đều vị trí đáp án đúng (correctIndex từ 0 đến 3), không để toàn bộ đáp án đúng ở cùng một vị trí.",
    "Phần explanation giải thích thật dễ thương, rõ ràng trong 1–2 câu ngắn để học sinh hiểu ngay vì sao đáp án đó đúng.",
  ].join(" ");

  const prompt = `Hãy tạo ${clampedCount} câu hỏi trắc nghiệm tiếng Việt về kiến thức AI cấp tiểu học cho ván chơi mới (mã phiên: ${sessionSeed}). Đảm bảo không trùng lặp ý giữa các câu.`;

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            topic: {
              type: Type.STRING,
              description:
                "Chủ đề ngắn của câu hỏi (ví dụ: Nhận diện hình ảnh, Robot nông nghiệp, An toàn AI, Dữ liệu học tập).",
            },
            question: {
              type: Type.STRING,
              description: "Nội dung câu hỏi trắc nghiệm ngắn gọn, rõ ràng cho học sinh tiểu học.",
            },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Đúng 4 lựa chọn trả lời ngắn gọn bằng tiếng Việt.",
            },
            correctIndex: {
              type: Type.INTEGER,
              description: "Chỉ số của đáp án đúng trong mảng options (0, 1, 2 hoặc 3).",
            },
            explanation: {
              type: Type.STRING,
              description: "Giải thích thân thiện 1-2 câu vì sao đáp án đó đúng.",
            },
          },
          required: ["topic", "question", "options", "correctIndex", "explanation"],
        },
      },
    },
  });

  const rawText = (response.text ?? "[]").trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("Dữ liệu câu hỏi trả về từ AI không đúng định dạng JSON.");
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("AI chưa tạo được danh sách câu hỏi hợp lệ.");
  }

  const normalized: GeneratedQuizQuestion[] = parsed
    .slice(0, clampedCount)
    .map((item, idx) => {
      const record = item as Record<string, unknown>;
      const rawOptions = Array.isArray(record.options)
        ? record.options.map((o) => String(o).trim()).filter(Boolean)
        : [];
      while (rawOptions.length < 4) {
        rawOptions.push(`Lựa chọn ${rawOptions.length + 1}`);
      }
      const options = rawOptions.slice(0, 4);
      const rawCorrect = Number(record.correctIndex);
      const correctIndex =
        Number.isInteger(rawCorrect) && rawCorrect >= 0 && rawCorrect < 4 ? rawCorrect : 0;

      return {
        id: `ai-${sessionSeed}-${idx + 1}`,
        topic: String(record.topic || "Kiến thức AI").trim(),
        question: String(record.question || "").trim(),
        options,
        correctIndex,
        explanation: String(
          record.explanation || "AI giúp con người giải quyết công việc nhanh và thông minh hơn.",
        ).trim(),
      };
    })
    .filter((q) => q.question.length > 4);

  if (normalized.length === 0) {
    throw new Error("Không trích xuất được câu hỏi hợp lệ từ phản hồi AI.");
  }

  return normalized;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(getGeminiClient()) });
  });

  app.post("/api/questions/generate", async (req, res) => {
    const body = (req.body ?? {}) as GenerateQuestionsBody;
    const count = typeof body.count === "number" ? body.count : 9;
    const sessionSeed =
      typeof body.sessionSeed === "string" && body.sessionSeed.trim()
        ? body.sessionSeed.trim().slice(0, 40)
        : String(Date.now());

    try {
      const questions = await generateElementaryAIQuestions(count, sessionSeed);
      res.json({ questions, source: "gemini-4-hydrogen" });
    } catch (error: unknown) {
      const errObj = error as { statusCode?: number; status?: number; code?: string; message?: string };
      const status = errObj.statusCode || errObj.status || 500;
      const code = errObj.code || "GEMINI_GENERATE_FAILED";
      let message =
        errObj.message || "Không thể tạo câu hỏi từ Gemini AI vào lúc này.";

      if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
        message =
          "Khóa GEMINI_API_KEY chưa hợp lệ hoặc chưa có quyền truy cập. Vui lòng kiểm tra lại trong mục Settings > Secrets.";
      } else if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
        message =
          "Hệ thống AI đang quá tải hoặc hết hạn mức tạm thời. Vui lòng thử lại sau ít giây hoặc dùng bộ câu hỏi có sẵn.";
      }

      if (code !== "MISSING_API_KEY") {
        console.error("[/api/questions/generate] error:", message);
      }
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
        code,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*all", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
