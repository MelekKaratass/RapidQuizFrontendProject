<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { api, errorMessage, type Category, type LeaderboardEntry, type QuizQuestion, type QuizResult } from "../api"

type Mode = "categories" | "loading" | "playing" | "result"
const mode = ref<Mode>("loading")
const categories = ref<Category[]>([])
const selectedCategory = ref<Category | null>(null)
const question = ref<QuizQuestion | null>(null)
const result = ref<QuizResult | null>(null)
const leaderboard = ref<LeaderboardEntry[]>([])
const playerName = ref("")
const scoreSaved = ref(false)
const selectedOption = ref<"A" | "B" | "C" | "D" | null>(null)
const busy = ref(false)
const error = ref("")
const remainingSeconds = ref(5)
const serverOffset = ref(0)
const optionLetters = ["A", "B", "C", "D"] as const
let timer: ReturnType<typeof setInterval> | undefined

const progress = computed(() => question.value
  ? Math.round(((question.value.question_number - 1) / question.value.total_questions) * 100)
  : 0)

function stopTimer() {
  if (timer) clearInterval(timer)
  timer = undefined
}

function updateTimer() {
  if (!question.value) return
  const ms = Date.parse(question.value.deadline_at) - (Date.now() + serverOffset.value)
  remainingSeconds.value = Math.max(0, Math.ceil(ms / 1000))
  if (ms <= 0 && !busy.value) void submitAnswer("A")
}

function showQuestion(next: QuizQuestion) {
  question.value = next
  selectedOption.value = null
  serverOffset.value = Date.parse(next.server_time) - Date.now()
  mode.value = "playing"
  updateTimer()
  stopTimer()
  timer = setInterval(updateTimer, 100)
}

async function loadCategories() {
  mode.value = "loading"
  error.value = ""
  try {
    const response = await api.get<Category[]>("/categories/")
    categories.value = response.data
    mode.value = "categories"
  } catch (cause) {
    mode.value = "categories"
    error.value = errorMessage(cause)
  }
}

async function startQuiz(category: Category) {
  if (busy.value) return
  busy.value = true
  error.value = ""
  selectedCategory.value = category
  try {
    const started = await api.post<{ session_id: string }>("/quizzes/start/", { category_id: category.id })
    const first = await api.get<QuizQuestion>(`/quizzes/${started.data.session_id}/question/`)
    showQuestion(first.data)
  } catch (cause) {
    error.value = errorMessage(cause)
    mode.value = "categories"
  } finally {
    busy.value = false
  }
}

async function submitAnswer(option: "A" | "B" | "C" | "D") {
  if (!question.value || busy.value) return
  busy.value = true
  selectedOption.value = option
  stopTimer()
  error.value = ""
  try {
    const response = await api.post<{
      completed: boolean
      next_question?: QuizQuestion
    }>(`/quizzes/${question.value.session_id}/answer/`, {
      question_number: question.value.question_number,
      selected_option: option,
    })
    if (response.data.completed) {
      await loadResult(question.value.session_id)
    } else if (response.data.next_question) {
      showQuestion(response.data.next_question)
    } else {
      throw new Error("Sıradaki soru yanıtı alınamadı.")
    }
  } catch (cause) {
    error.value = errorMessage(cause)
    if (cause && typeof cause === "object" && "response" in cause) {
      mode.value = "categories"
      question.value = null
    } else if (question.value) {
      updateTimer()
      timer = setInterval(updateTimer, 100)
    }
  } finally {
    busy.value = false
  }
}

async function loadResult(sessionId: string) {
  stopTimer()
  const response = await api.get<QuizResult>(`/quizzes/${sessionId}/result/`)
  result.value = response.data
  mode.value = "result"
  await loadLeaderboard()
}

async function loadLeaderboard() {
  try {
    const response = await api.get<LeaderboardEntry[]>("/leaderboard/")
    leaderboard.value = response.data
  } catch {
    leaderboard.value = []
  }
}

async function saveScore() {
  if (!result.value || !playerName.value.trim() || busy.value || scoreSaved.value) return
  busy.value = true
  error.value = ""
  try {
    await api.post("/scores/", {
      quiz_session_id: result.value.session_id,
      player_name: playerName.value.trim(),
    })
    scoreSaved.value = true
    await loadLeaderboard()
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    busy.value = false
  }
}

function reset() {
  stopTimer()
  selectedCategory.value = null
  question.value = null
  result.value = null
  playerName.value = ""
  scoreSaved.value = false
  error.value = ""
  mode.value = "categories"
}

onMounted(loadCategories)
onBeforeUnmount(stopTimer)
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <button class="brand" type="button" aria-label="Rapid Quiz ana sayfa" @click="reset">
        <span class="brand-mark">R</span><span>rapid<span class="brand-accent">quiz</span></span>
      </button>
      <span class="top-note">Bilgini sına, hızını göster</span>
    </header>

    <section v-if="mode === 'categories' || mode === 'loading'" class="landing">
      <div class="hero-copy">
        <p class="eyebrow"><span class="sparkle">✦</span> 5 saniyede bir soru</p>
        <h1>Hazır mısın?<br><span>Bilgini konuştur.</span></h1>
        <p class="hero-description">Bir kategori seç, 20 soruluk hızlı bir tura başla. Her saniye önemli.</p>
        <div class="hero-facts"><span>◷ &nbsp;Soru başına 5 saniye</span><span>✧ &nbsp;20 soru</span><span>↗ &nbsp;İlk 10'a gir</span></div>
      </div>

      <div class="category-panel">
        <div class="section-heading"><div><p class="eyebrow">TURUNU SEÇ</p><h2>Kategoriler</h2></div><span class="category-count">{{ categories.length }} kategori</span></div>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <div v-if="mode === 'loading'" class="loading-state"><span class="spinner"></span>Kategoriler yükleniyor…</div>
        <div v-else class="category-grid">
          <button v-for="(category, index) in categories" :key="category.id" class="category-card" type="button" :disabled="busy" @click="startQuiz(category)">
            <span class="category-icon" :class="`tone-${index % 5}`">{{ ["⌘", "✳", "▦", "◎", "◉"][index % 5] }}</span>
            <span class="category-copy"><strong>{{ category.name }}</strong><small>{{ category.description || '20 soruluk hızlı tur' }}</small></span>
            <span class="card-arrow">↗</span>
          </button>
          <p v-if="!categories.length && !error" class="empty-state">Henüz kategori eklenmemiş.</p>
        </div>
        <p v-if="busy" class="subtle center-text">Tur hazırlanıyor…</p>
      </div>
    </section>

    <section v-else-if="mode === 'playing' && question" class="game-layout">
      <div class="game-topline"><button class="text-button" type="button" @click="reset">← Kategorilere dön</button><span>{{ selectedCategory?.name }}</span></div>
      <div class="game-card">
        <div class="question-meta"><span>SORU {{ question.question_number }} <i>/</i> {{ question.total_questions }}</span><span class="timer-chip" :class="{ urgent: remainingSeconds <= 2 }">◷ &nbsp;{{ remainingSeconds }} sn</span></div>
        <div class="progress-track"><span :style="{ width: `${progress}%` }"></span></div>
        <p class="question-label">Cevabını seç</p>
        <h1 class="question-title">{{ question.question_text }}</h1>
        <div class="answer-grid">
          <button v-for="letter in optionLetters" :key="letter" class="answer-option" :class="{ chosen: selectedOption === letter }" type="button" :disabled="busy" @click="submitAnswer(letter)">
            <span class="option-letter">{{ letter }}</span><span>{{ question.options[letter] }}</span>
          </button>
        </div>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <p class="game-footnote">Süre dolduğunda soru otomatik geçilir.</p>
      </div>
    </section>

    <section v-else-if="mode === 'result' && result" class="result-layout">
      <div class="result-card">
        <p class="eyebrow">TUR TAMAMLANDI</p>
        <h1>Harika iş çıkardın<span class="period">.</span></h1>
        <p class="result-category">{{ result.category }} turu</p>
        <div class="score-orb"><strong>{{ result.score }}</strong><span>PUAN</span></div>
        <div class="result-stats">
          <div><strong>{{ result.correct_answers }}</strong><span>Doğru</span></div>
          <div><strong>{{ result.wrong_answers }}</strong><span>Yanlış</span></div>
          <div><strong>{{ result.unanswered }}</strong><span>Boş</span></div>
          <div><strong>%{{ result.success_percentage }}</strong><span>Başarı</span></div>
        </div>
        <form v-if="!scoreSaved" class="score-form" @submit.prevent="saveScore">
          <label for="player-name">Skorunu listeye ekle</label>
          <div class="name-row"><input id="player-name" v-model="playerName" maxlength="30" placeholder="Adın" required><button class="primary-button" type="submit" :disabled="busy || !playerName.trim()">{{ busy ? 'Kaydediliyor…' : 'Skoru kaydet' }} <span>↗</span></button></div>
        </form>
        <p v-else class="saved-note">✓ Skorun listeye eklendi</p>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <button class="text-button play-again" type="button" @click="reset">Yeni bir tur oyna →</button>
      </div>
      <aside class="leaderboard-card"><div class="section-heading"><div><p class="eyebrow">EN İYİLER</p><h2>Liderlik tablosu</h2></div><span class="trophy">♛</span></div>
        <ol v-if="leaderboard.length" class="leader-list"><li v-for="(entry, index) in leaderboard" :key="`${entry.player_name}-${entry.created_at}`"><span class="rank">{{ String(index + 1).padStart(2, '0') }}</span><span class="leader-name"><strong>{{ entry.player_name }}</strong><small>{{ entry.category }}</small></span><strong class="leader-score">{{ entry.score }}<small> puan</small></strong></li></ol>
        <p v-else class="empty-state">Henüz skor yok. İlk sıraya sen yerleş!</p>
      </aside>
    </section>

    <footer class="page-footer"><span>© 2026 Rapid Quiz</span><span>Hızlı düşün. Doğru cevapla.</span></footer>
  </main>
</template>
