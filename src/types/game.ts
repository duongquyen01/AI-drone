export type GameMode = "solo" | "teams";

export type QuestionSource = "ai" | "offline";

export type GamePhase =
  | "setup"
  | "loading_quiz"
  | "quiz"
  | "flight"
  | "turn_summary"
  | "podium";

export interface Team {
  id: number;
  name: string;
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

export interface TurnSummaryData {
  teamId: number;
  teamName: string;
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

export interface TeamPreset {
  defaultName: string;
  color: string;
  badgeTextColor: string;
}

export const TEAM_PRESETS: TeamPreset[] = [
  { defaultName: "Đội Mặt Trời", color: "#F59E0B", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Sóng Xanh", color: "#0284C7", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Mầm Non", color: "#16A34A", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Dâu Tây", color: "#E11D48", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Hoa Tím", color: "#7C3AED", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Cam Ngọt", color: "#EA580C", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Ngọc Lam", color: "#0D9488", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Sao Băng", color: "#4F46E5", badgeTextColor: "#FFFFFF" },
  { defaultName: "Đội Cánh Én", color: "#DB2777", badgeTextColor: "#FFFFFF" },
];

export const FLIGHT_SECONDS_CORRECT = 30;
export const FLIGHT_SECONDS_WRONG = 15;
export const QUIZ_CORRECT_BONUS = 5;
