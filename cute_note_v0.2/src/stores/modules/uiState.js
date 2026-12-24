import { ref } from 'vue'

export function useUiStateModule() {
  const selectedNodeId = ref(null)
  const confirmDialog = ref({ visible: false, title: '', message: '', onConfirm: null })
  const pickingTargetFor = ref(null)
  const jumpReturn = ref(null)
  const pendingFocusNodeId = ref(null)

  function showConfirm(title, message, onConfirm) {
    confirmDialog.value = { visible: true, title, message, onConfirm }
  }
  function closeConfirm() { confirmDialog.value.visible = false }

  function startPickTargetNode(id) { pickingTargetFor.value = id }
  function cancelPickTargetNode() { pickingTargetFor.value = null }

  return {
    selectedNodeId, confirmDialog, pickingTargetFor, jumpReturn, pendingFocusNodeId,
    showConfirm, closeConfirm, startPickTargetNode, cancelPickTargetNode,
    // 内部 ref 供 noteStore 组装 selectedNode / pickTargetNode 使用
    _refs: { selectedNodeId, confirmDialog, pickingTargetFor, jumpReturn, pendingFocusNodeId }
  }
}