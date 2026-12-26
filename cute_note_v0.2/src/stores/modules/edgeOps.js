import { ref, computed } from 'vue'

/**
 * 边操作模块。
 * @param {object} deps
 * @param {import('vue').Ref<Array>} deps.edges  当前画布的边数组（getter/setter ref）
 * @param {import('vue').Ref<string|null>} deps.selectedNodeId  用于互斥清空
 * @param {import('vue').Ref<Set>} deps.justAddedIds  可选，边不需要入场动画，可省略
 */
export function useEdgeOps({ edges, selectedNodeId }) {
  const selectedEdgeId = ref(null)

  const selectedEdge = computed(() => {
    if (!selectedEdgeId.value) return null
    return edges.value.find(e => e.id === selectedEdgeId.value) || null
  })

  function selectEdge(id) {
    selectedEdgeId.value = id
    selectedNodeId.value = null
  }

  function clearEdgeSelection() {
    selectedEdgeId.value = null
  }

  function patchEdge(id, patch) {
    const edge = edges.value.find(e => e.id === id)
    if (!edge) return
    const { style, ...rest } = patch
    Object.assign(edge, rest)
    if (style) edge.style = { ...(edge.style || {}), ...style }
    scheduleSave()
  }

  function deleteEdge(id) {
    edges.value = edges.value.filter(e => e.id !== id)
    if (selectedEdgeId.value === id) selectedEdgeId.value = null
    scheduleSave()
  }

  /** 给单条边补默认字段，读档兜底用 */
  function ensureEdgeDefaults(edge) {
    if (!edge.type) edge.type = 'default'
    if (!edge.style) edge.style = { stroke: '#888888', strokeWidth: 2, strokeDasharray: '' }
    if (typeof edge.animated !== 'boolean') edge.animated = false
    return edge
  }

  /** 给整个 canvases 的所有边补默认，读档后调一次 */
  function ensureAllEdgeDefaults(canvases) {
    if (!canvases) return
    Object.values(canvases).forEach(c => {
      (c.edges || []).forEach(ensureEdgeDefaults)
    })
  }

  /** 新建边时用的默认对象，onConnect 里展开 */
  function defaultEdgeFields() {
    return {
      type: 'default',
      animated: false,
      style: { stroke: '#888888', strokeWidth: 2, strokeDasharray: '' }
    }
  }

  return {
    selectedEdgeId,
    selectedEdge,
    selectEdge,
    clearEdgeSelection,
    patchEdge,
    deleteEdge,
    ensureEdgeDefaults,
    ensureAllEdgeDefaults,
    defaultEdgeFields
  }
}