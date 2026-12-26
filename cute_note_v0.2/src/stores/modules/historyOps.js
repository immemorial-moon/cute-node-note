import { ref, computed } from 'vue'

export function useHistoryOps({ items, canvases, onRestore, maxSteps = 10, debounceMs = 300 }) {
  const undoStack = ref([])
  const redoStack = ref([])
  let snapTimer = null
  let lastSnapshotJson = ''

  function snapshot() {
    return JSON.parse(JSON.stringify({ items: items.value, canvases: canvases.value }))
  }

  function pushSnapshot() {
    const snap = snapshot()
    const json = JSON.stringify(snap)
    if (json === lastSnapshotJson) return   // 内容没变不压栈
    lastSnapshotJson = json
    undoStack.value.push(snap)
    if (undoStack.value.length > maxSteps) undoStack.value.shift()
    redoStack.value = []
  }

  function scheduleSnapshot() {
    if (snapTimer) clearTimeout(snapTimer)
    snapTimer = setTimeout(() => {
      snapTimer = null
      pushSnapshot()
    }, debounceMs)
  }

  function initBaseline() {
    lastSnapshotJson = ''
    undoStack.value = []
    redoStack.value = []
    pushSnapshot()
  }

  function undo() {
    if (undoStack.value.length <= 1) return   // 只剩基线，不能再退
    const current = snapshot()
    redoStack.value.push(current)
    undoStack.value.pop()                      // 丢掉当前
    const prev = undoStack.value[undoStack.value.length - 1]
    applySnapshot(prev)
  }

  function redo() {
    if (redoStack.value.length === 0) return
    const next = redoStack.value.pop()
    undoStack.value.push(next)
    applySnapshot(next)
  }

  function applySnapshot(snap) {
    const copy = JSON.parse(JSON.stringify(snap))
    items.value = copy.items
    canvases.value = copy.canvases
    lastSnapshotJson = JSON.stringify(snap)
    onRestore?.()
  }

  function pushSnapshotNow() {
  const json = JSON.stringify({ items: items.value, canvases: canvases.value })
  if (json === lastSnapshotJson) return
  lastSnapshotJson = json
  undoStack.value.push(JSON.parse(json))   // 从已序列化字符串反序列化，只 stringify 一次
  if (undoStack.value.length > maxSteps) undoStack.value.shift()
  redoStack.value = []
}
  const canUndo = computed(() => undoStack.value.length > 1)
  const canRedo = computed(() => redoStack.value.length > 0)

  return { undo, redo, canUndo, canRedo, scheduleSnapshot, initBaseline, pushSnapshotNow }
}