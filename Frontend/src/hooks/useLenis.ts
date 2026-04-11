import { useEffect, useRef } from 'react'
import Lenis from 'lenis'

/**
 * useLenis — initialises a Lenis smooth scroll instance on a container element.
 * Returns a ref to attach to the scroll container.
 */
export function useLenis<T extends HTMLElement>() {
  const containerRef = useRef<T>(null)
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const lenis = new Lenis({
      wrapper: el,
      content: el,
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })

    lenisRef.current = lenis

    let raf: number
    function animate(time: number) {
      lenis.raf(time)
      raf = requestAnimationFrame(animate)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const scrollToBottom = () => {
    const el = containerRef.current
    if (!el) return
    lenisRef.current?.scrollTo(el.scrollHeight, { duration: 0.8 })
  }

  return { containerRef, scrollToBottom, lenis: lenisRef }
}
