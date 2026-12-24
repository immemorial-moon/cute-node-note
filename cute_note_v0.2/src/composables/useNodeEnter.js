import { ref, onMounted } from 'vue'
import { useNoteStore } from '../stores/noteStore.js'

export function useNodeEnter(nodeId) {
  const entering = ref(false)
  const store = useNoteStore()
  onMounted(() => {
    if (store.consumeJustAdded?.(nodeId)) entering.value = true
  })
  return { entering, onAnimationEnd: () => { entering.value = false } }
}