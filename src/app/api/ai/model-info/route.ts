import { NextResponse } from 'next/server'
import { isResumeModelAvailable } from '@/lib/ai/resume-model-client'

// GET /api/ai/model-info — check if the Python resume-model service is running
// and return its metadata (model type, accuracy, dataset size).
export async function GET() {
  const available = await isResumeModelAvailable()
  if (!available) {
    return NextResponse.json({
      available: false,
      message: 'Python resume-model service is not running. Start it with: cd mini-services/resume-model && bun run dev',
    })
  }
  try {
    const res = await fetch('http://localhost:8001/info')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const info = await res.json()
    return NextResponse.json({ available: true, ...info })
  } catch (e) {
    return NextResponse.json({
      available: true,
      error: e instanceof Error ? e.message : 'Failed to fetch model info',
    })
  }
}
