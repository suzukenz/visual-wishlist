import type { OccasionId } from './types'

export interface OccasionTheme {
  id: OccasionId
  shortLabel: string
  emoji: string
  badgeEmoji: string
  pageTitle: string
  subtitle: string
  heroHeading: string
  heroEmptyTitle: string
  heroEmptyDescription: string
  pickButtonLabel: string
  pickedButtonLabel: string
  bottomBarCta: string
  reopenLetterLabel: string
  clearSelectionLabel: string
  letterHeader: string
  letterTag: string
  letterMessage: string
  stampTop: string
  stampBottom: string
  dialogCloseLabel: string
  pcHeading: string
  pcSelectedHeading: string
  pcEmptySelectedHint: string
  confettiColors: readonly string[]
}

export const DEFAULT_OCCASION: OccasionId = 'christmas'

export const OCCASIONS: Record<OccasionId, OccasionTheme> = {
  christmas: {
    id: 'christmas',
    shortLabel: 'サンタさん',
    emoji: '🎅',
    badgeEmoji: '🎁',
    pageTitle: 'サンタさんへのおねがい',
    subtitle: 'ほしい じゅんばんに ならべてね',
    heroHeading: 'サンタさんへのおねがい',
    heroEmptyTitle: 'どれを サンタさんにおねがいする？',
    heroEmptyDescription: 'きまったら「これをおねがいする！」をおしてね',
    pickButtonLabel: 'これをおねがいする！',
    pickedButtonLabel: 'サンタさんにおねがいちゅう',
    bottomBarCta: '1ばんを おねがいする！',
    reopenLetterLabel: 'おてがみを みる',
    clearSelectionLabel: 'えらびなおす',
    letterHeader: 'サンタさんへ',
    letterTag: 'おてがみ',
    letterMessage: 'これを ください！',
    stampTop: 'おねがい',
    stampBottom: 'とどいたよ！',
    dialogCloseLabel: 'やったね！とじる',
    pcHeading: 'サンタさんへの プレゼントこうほ',
    pcSelectedHeading: 'サンタさんにおねがいしたもの',
    pcEmptySelectedHint: 'まだ決まっていません。スマホから「これをおねがいする！」を押すとここに表示されます。',
    confettiColors: ['#d62839', '#f4b942', '#2a7b4f', '#fff3d6', '#ff8a5b'],
  },
  birthday: {
    id: 'birthday',
    shortLabel: 'おたんじょうび',
    emoji: '🎂',
    badgeEmoji: '🎉',
    pageTitle: 'おたんじょうびのおねがい',
    subtitle: 'ほしい じゅんばんに ならべてね',
    heroHeading: 'おたんじょうびプレゼント',
    heroEmptyTitle: 'おたんじょうび、どれにする？',
    heroEmptyDescription: 'きまったら「これにきめる！」をおしてね',
    pickButtonLabel: 'これにきめる！',
    pickedButtonLabel: 'おたんじょうびにきめたよ',
    bottomBarCta: '1ばんに きめる！',
    reopenLetterLabel: 'きめたカードを みる',
    clearSelectionLabel: 'えらびなおす',
    letterHeader: 'おたんじょうび',
    letterTag: 'プレゼントカード',
    letterMessage: 'これが ほしいな！',
    stampTop: 'これに',
    stampBottom: 'きめたよ！',
    dialogCloseLabel: 'やったね！とじる',
    pcHeading: 'おたんじょうびの プレゼントこうほ',
    pcSelectedHeading: 'おたんじょうびにきめたもの',
    pcEmptySelectedHint: 'まだ決まっていません。スマホから「これにきめる！」を押すとここに表示されます。',
    confettiColors: ['#ec4899', '#f59e0b', '#38bdf8', '#34d399', '#a78bfa'],
  },
}

export const OCCASION_LIST: readonly OccasionTheme[] = [OCCASIONS.christmas, OCCASIONS.birthday]

export function isOccasionId(value: unknown): value is OccasionId {
  return value === 'christmas' || value === 'birthday'
}

export function getOccasionTheme(occasion?: OccasionId | null): OccasionTheme {
  if (occasion && isOccasionId(occasion)) {
    return OCCASIONS[occasion]
  }
  return OCCASIONS[DEFAULT_OCCASION]
}

/**
 * 表示用に画像ファイル名から拡張子を取り除く
 */
export function formatPictureTitle(filename: string): string {
  const lastDot = filename.lastIndexOf('.')
  if (lastDot <= 0) {
    return filename
  }
  return filename.slice(0, lastDot)
}
