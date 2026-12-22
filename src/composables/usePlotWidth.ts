import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

const WIDEST = 760

export function usePlotWidth(refName: string) {
  const el = useTemplateRef<SVGSVGElement>(refName)
  const width = ref(WIDEST)
  let watcher: ResizeObserver | undefined

  onMounted(() => {
    if (!el.value) return
    watcher = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) width.value = Math.min(WIDEST, Math.round(entry.contentRect.width))
    })
    watcher.observe(el.value)
  })
  onBeforeUnmount(() => watcher?.disconnect())

  return width
}
