// ============================================================================
// Client for the Python resume-model FastAPI service (port 8001).
// The custom ML model is trained on the Kaggle synthetic-resume dataset.
// ============================================================================

const RESUME_MODEL_PORT = 8001

export interface ResumeModelResult {
  predicted_role: string
  role_confidence: number
  role_top3: Array<[string, number]>
  predicted_level: string
  level_confidence: number
  skills: string[]
  sections: Record<string, string>
  contact: { name: string; email: string; phone: string }
  education: Array<{ degree: string; institution: string; year: string }>
  years_experience: number
  model_info: {
    model_type: string
    dataset: string
    dataset_size: number
    role_accuracy: number
    level_accuracy: number
  }
}

/**
 * Call the Python resume-model service to analyze resume text with the
 * custom-trained ML model. Falls back gracefully if the service is down.
 *
 * Uses the gateway's XTransformPort mechanism so the request is routed
 * to the correct mini-service port.
 */
export async function callResumeModel(text: string, timeoutMs = 15000): Promise<{
  ok: boolean
  data?: ResumeModelResult
  error?: string
}> {
  if (!text || text.trim().length < 20) {
    return { ok: false, error: 'Text too short for model analysis' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`http://localhost:${RESUME_MODEL_PORT}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 50000) }),
      signal: controller.signal,
    })
    if (!res.ok) {
      const errBody = await res.text().catch(() => '')
      return { ok: false, error: `Model service returned ${res.status}: ${errBody.slice(0, 200)}` }
    }
    const data = (await res.json()) as ResumeModelResult
    return { ok: true, data }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ok: false, error: `Model service unavailable: ${msg}` }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Check whether the Python resume-model service is running.
 */
export async function isResumeModelAvailable(timeoutMs = 2000): Promise<boolean> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`http://localhost:${RESUME_MODEL_PORT}/`, {
      signal: controller.signal,
    })
    return res.ok
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

export { RESUME_MODEL_PORT }
