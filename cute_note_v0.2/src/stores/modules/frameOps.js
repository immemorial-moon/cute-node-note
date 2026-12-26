import { ref, computed } from 'vue'

export function useFrameOps({ canvases, activeCanvasId, selectedNodeId, selectedEdgeId }) {
  const selectedFrameId = ref(null)
  const frameMode = ref(false)

  const currentFrames = computed(() =>
    canvases.value[activeCanvasId.value]?.nodes?.filter(n => n.type === 'frameNode') || []
  )
  const selectedFrame = computed(() =>
    currentFrames.value.find(f => f.id === selectedFrameId.value) || null
  )

  function selectFrame(id) {
    selectedFrameId.value = id
    selectedNodeId.value = null
    selectedEdgeId.value = null
  }
  function clearFrameSelection() {
    selectedFrameId.value = null
  }
  function toggleFrameMode() {
    frameMode.value = !frameMode.value
  }
  function setFrameMode(v) {
    frameMode.value = !!v
  }

  return {
    selectedFrameId,
    selectedFrame,
    frameMode,
    toggleFrameMode,
    setFrameMode,
    selectFrame,
    clearFrameSelection
  }
}