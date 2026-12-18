import axios from "axios"

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1",
  timeout: 10_000,
})

export type Category = { id: number; name: string; slug: string; description: string }
export type QuizQuestion = {
  session_id: string
  question_id: number
  question_number: number
  total_questions: number
  question_text: string
  options: Record<"A" | "B" | "C" | "D", string>
  deadline_at: string
  server_time: string
}
export type QuizResult = {
  session_id: string
  category: string
  score: number
  correct_answers: number
  wrong_answers: number
  unanswered: number
  total_questions: number
  success_percentage: number
  duration_seconds: number
}
export type LeaderboardEntry = {
  player_name: string
  score: number
  category: string
  created_at: string
}

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.detail) return String(error.response.data.detail)
    if (error.response?.status === 410) return "Bu quiz oturumunun süresi doldu. Yeni bir quiz başlatabilirsin."
    if (!error.response) return "Sunucuya ulaşılamadı. Backend'in çalıştığını kontrol edip tekrar dene."
  }
  return "Bir sorun oluştu. Lütfen tekrar dene."
}
