import { Sparkles } from 'lucide-react'

/** The small orange "Claude" badge on AI screens. */
export function ClaudeChip() {
  return <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[#FFF1E6] px-2.5 text-xs font-semibold text-[#B4470C]"><Sparkles className="h-3 w-3" /> Claude</span>
}
