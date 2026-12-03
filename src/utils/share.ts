import { strings } from '../strings'

/**
 * Shares the given text via the Web Share API when available, falling back to
 * the clipboard otherwise. Resolves when the share (or copy) is complete.
 */
export async function shareText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({
        title: strings.appName,
        text,
      })
      return
    } catch {
      // User cancelled or sharing failed; fall through to clipboard.
    }
  }

  await navigator.clipboard.writeText(text)
}

/** Builds the shareable text for a restaurant: name and address. */
export function restaurantShareText(name: string, address?: string): string {
  const parts = [name]

  if (address) {
    parts.push(address, strings.city)
  }

  return parts.join(' · ')
}
