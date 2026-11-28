export type GameMode = "solo" | "teams";

export type QuestionSource = "builtin" | "custom" | "mixed";

export type GamePhase =
  | "setup"
  | "quiz"
  | "flight"
  | "turn_summary"
  | "podium";

export interface CharacterPreset {
  id: string;
  name: string;
  avatar: string;
  color: string;
  badgeTextColor: string;
  tagline: string;
}

export interface Team {
  id: number;
  characterId: string;
  name: string;
  avatar: string;
  color: string;
  badgeTextColor: string;
  score: number;
  plantsWatered: number;
  correctAnswers: number;
  totalAnswers: number;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CustomQuestionSet {
  id: string;
  name: string;
  createdAt: number;
  questions: QuizQuestion[];
}

export interface TurnSummaryData {
  teamId: number;
  teamName: string;
  teamAvatar: string;
  teamColor: string;
  roundNumber: number;
  totalRounds: number;
  wasQuizCorrect: boolean;
  quizBonus: number;
  flightDuration: number;
  plantsWatered: number;
  waterPoints: number;
  maxCombo: number;
  turnTotalPoints: number;
}

export interface FlightHudState {
  timeRemaining: number;
  totalDuration: number;
  plantsWatered: number;
  waterPoints: number;
  combo: number;
  maxCombo: number;
  isSpraying: boolean;
  speedPercent: number;
  nearbyThirstyCount: number;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: "fox",
    name: "Cáo Tinh Ranh",
    avatar: "🦊",
    color: "#EA580C",
    badgeTextColor: "#FFFFFF",
    tagline: "Nhanh trí & linh hoạt",
  },
  {
    id: "puppy",
    name: "Cún Thông Thái",
    avatar: "🐶",
    color: "#0284C7",
    badgeTextColor: "#FFFFFF",
    tagline: "Hiếu học & tận tâm",
  },
  {
    id: "bunny",
    name: "Thỏ Nhanh Nhẹn",
    avatar: "🐰",
    color: "#DB2777",
    badgeTextColor: "#FFFFFF",
    tagline: "Tốc độ & chính xác",
  },
  {
    id: "panda",
    name: "Gấu Trúc Vui Vẻ",
    avatar: "🐼",
    color: "#16A34A",
    badgeTextColor: "#FFFFFF",
    tagline: "Bình tĩnh & khéo léo",
  },
  {
    id: "owl",
    name: "Cú Mèo Bác Học",
    avatar: "🦉",
    color: "#7C3AED",
    badgeTextColor: "#FFFFFF",
    tagline: "Uyên bác & sắc bén",
  },
  {
    id: "cat",
    name: "Mèo Sáng Tạo",
    avatar: "🐱",
    color: "#F59E0B",
    badgeTextColor: "#FFFFFF",
    tagline: "Tò mò & nhiều ý tưởng",
  },
  {
    id: "frog",
    name: "Ếch Xanh Năng Động",
    avatar: "🐸",
    color: "#0D9488",
    badgeTextColor: "#FFFFFF",
    tagline: "Bền bỉ & nhiệt huyết",
  },
  {
    id: "lion",
    name: "Sư Tử Dũng Cảm",
    avatar: "🦁",
    color: "#E11D48",
    badgeTextColor: "#FFFFFF",
    tagline: "Bản lĩnh & dẫn đầu",
  },
  {
    id: "penguin",
    name: "Cánh Cụt Thám Hiểm",
    avatar: "🐧",
    color: "#4F46E5",
    badgeTextColor: "#FFFFFF",
    tagline: "Khám phá không ngại khó",
  },
  {
    id: "bee",
    name: "Ong Chăm Chỉ",
    avatar: "🐝",
    color: "#CA8A04",
    badgeTextColor: "#FFFFFF",
    tagline: "Cần mẫn & tập trung",
  },
  {
    id: "koala",
    name: "Koala Dịu Dàng",
    avatar: "🐨",
    color: "#64748B",
    badgeTextColor: "#FFFFFF",
    tagline: "Điềm đạm & chắc chắn",
  },
  {
    id: "dolphin",
    name: "Cá Heo Siêu Tốc",
    avatar: "🐬",
    color: "#0891B2",
    badgeTextColor: "#FFFFFF",
    tagline: "Thông minh & lướt gió",
  },
];

export const FLIGHT_SECONDS_CORRECT = 30;
export const FLIGHT_SECONDS_WRONG = 15;
export const QUIZ_CORRECT_BONUS = 5;
