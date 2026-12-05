import ZAI from 'z-ai-web-dev-sdk'

let zaiInstance: ZAI | null = null
let zaiInitError: string | null = null

export async function getZAI(): Promise<ZAI> {
  if (zaiInstance) return zaiInstance
  if (zaiInitError) throw new Error(zaiInitError)
  try {
    zaiInstance = await ZAI.create()
    return zaiInstance
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    zaiInitError = `LLM_UNAVAILABLE: The Z.ai SDK could not initialize (${msg}). ` +
      `To enable LLM features (resume analysis, recommendations, skill gap), create a ` +
      `.z-ai-config file in your project root with your Z.ai API credentials. ` +
      `See .z-ai-config.example for the format. ` +
      `The app will still work without the LLM — the custom Python ML model ` +
      `(port 8001) handles skill extraction and role classification independently.`
    throw new Error(zaiInitError)
  }
}

/**
 * Check if the LLM is available (config file exists and SDK initialised).
 * Use this to decide whether to attempt LLM calls or skip them.
 */
export async function isLlmAvailable(): Promise<boolean> {
  try {
    await getZAI()
    return true
  } catch {
    return false
  }
}

export interface ParsedJSONResult<T = unknown> {
  ok: boolean
  data?: T
  raw?: string
  error?: string
}

/**
 * Calls the LLM and asks it to return strict JSON. Tolerates common wrapper
 * artifacts (markdown code fences, leading prose, etc.).
 */
export async function llmJson<T = unknown>(
  systemPrompt: string,
  userPrompt: string,
  opts: { temperature?: number } = {}
): Promise<ParsedJSONResult<T>> {
  try {
    const zai = await getZAI()
    const res = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: opts.temperature ?? 0.3,
      stream: false,
    })
    const content: string =
      res?.choices?.[0]?.message?.content ??
      (res as { message?: { content?: string } })?.message?.content ??
      (typeof res === 'string' ? res : '') ??
      ''
    if (!content) return { ok: false, error: 'Empty LLM response' }
    const parsed = extractJson<T>(content)
    return { ok: true, data: parsed.data, raw: content, error: parsed.error }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export function extractJson<T>(text: string): ParsedJSONResult<T> {
  if (!text) return { ok: false, error: 'empty' }
  let t = text.trim()
  // strip code fences
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
  if (fence) t = fence[1].trim()
  // try direct parse
  try {
    return { ok: true, data: JSON.parse(t) as T }
  } catch {
    // fall through
  }
  // find first { or [ and last } or ]
  const firstObj = t.indexOf('{')
  const firstArr = t.indexOf('[')
  let start = -1
  let end = -1
  if (firstObj >= 0 && (firstArr < 0 || firstObj < firstArr)) {
    start = firstObj
    end = t.lastIndexOf('}')
  } else if (firstArr >= 0) {
    start = firstArr
    end = t.lastIndexOf(']')
  }
  if (start >= 0 && end > start) {
    const slice = t.slice(start, end + 1)
    try {
      return { ok: true, data: JSON.parse(slice) as T }
    } catch (e) {
      return { ok: false, raw: t, error: e instanceof Error ? e.message : 'parse fail' }
    }
  }
  return { ok: false, raw: t, error: 'no JSON object found' }
}

/**
 * Plain (non-JSON) LLM call for free-form text generation.
 */
export async function llmText(
  systemPrompt: string,
  userPrompt: string,
  opts: { temperature?: number } = {}
): Promise<string> {
  const zai = await getZAI()
  const res = await zai.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: opts.temperature ?? 0.5,
    stream: false,
  })
  return (
    res?.choices?.[0]?.message?.content ??
    (res as { message?: { content?: string } })?.message?.content ??
    (typeof res === 'string' ? res : '') ??
    ''
  )
}
