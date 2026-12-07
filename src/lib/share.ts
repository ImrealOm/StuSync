export interface ShareResourceInput {
  title: string
  subjectCode: string
  subjectName: string
  url: string
}

export type ShareResourceOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'

/**
 * Shares a safe StuSync route URL using the native mobile Web Share sheet when
 * supported, falling back cleanly to the system Clipboard API.
 */
export async function shareStudyResource(
  input: ShareResourceInput,
): Promise<ShareResourceOutcome> {
  const shareText = `${input.title} (${input.subjectCode} · ${input.subjectName}) on StuSync`

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: input.title,
        text: shareText,
        url: input.url,
      })
      return 'shared'
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled'
      }
      // Fall through to clipboard fallback if share failed due to gesture/desktop quirks.
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(input.url)
      return 'copied'
    } catch {
      return 'failed'
    }
  }

  return 'failed'
}
