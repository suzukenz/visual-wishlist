let cachedDisplayTransitionSupport: boolean | undefined

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport
  }
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  void getComputedStyle(probe).display
  probe.style.display = 'none'
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block'
  probe.remove()
  return cachedDisplayTransitionSupport
}

export function supportsTopLayerExit(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  )
}

export async function closeDialogWithFallback(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) {
    return
  }

  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ])
    }
    if (!dialog.hasAttribute('data-closing')) {
      return
    }
    dialog.removeAttribute('data-closing')
  }

  if (dialog.open) {
    dialog.close()
  }
}

/**
 * ネイティブ <dialog> に close/cancel リスナーと
 * closedby 非対応ブラウザ（Safari等）向けライトディスミスを登録する
 */
export function bindModalDialogDismiss(
  dialog: HTMLDialogElement,
  onClose: () => void
): () => void {
  const handleClose = (): void => {
    dialog.returnValue = ''
    dialog.removeAttribute('data-closing')
    onClose()
  }

  const handleCancel = (event: Event): void => {
    if (!supportsTopLayerExit()) {
      event.preventDefault()
      void closeDialogWithFallback(dialog)
    }
  }

  dialog.addEventListener('close', handleClose)
  dialog.addEventListener('cancel', handleCancel)

  let cleanupLightDismiss: (() => void) | undefined
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (event: PointerEvent): boolean => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }

    let pressedOutside = false
    const handlePointerDown = (event: PointerEvent): void => {
      pressedOutside = isOutside(event)
    }
    const handlePointerUp = (event: PointerEvent): void => {
      if (pressedOutside && isOutside(event)) {
        void closeDialogWithFallback(dialog)
      }
      pressedOutside = false
    }

    dialog.addEventListener('pointerdown', handlePointerDown)
    dialog.addEventListener('pointerup', handlePointerUp)
    cleanupLightDismiss = () => {
      dialog.removeEventListener('pointerdown', handlePointerDown)
      dialog.removeEventListener('pointerup', handlePointerUp)
    }
  }

  return () => {
    dialog.removeEventListener('close', handleClose)
    dialog.removeEventListener('cancel', handleCancel)
    cleanupLightDismiss?.()
  }
}
