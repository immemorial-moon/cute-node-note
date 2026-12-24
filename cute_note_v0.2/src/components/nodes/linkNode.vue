<template>
  <div class="custom-node">
    <NodeResizer :is-visible="selected" color="#ff4d4f" :min-width="120" :min-height="60" />
    <div class="node-inner"
    :class="{ 'node-enter-active': entering }"
    @animationend="onAnimationEnd"
    >
      <div class="node-header node-drag-handle">
        <span>超链接</span>
      </div>
      <div class="node-toolbar">
        <div class="status-area">
          <span class="status-text">{{ targetLabel }}</span>
        </div>
        <div class="node-actions">
          <button class="action-btn" @click.stop="emit('open-settings')">⚙</button>
          <button class="action-btn delete" @click.stop="emit('delete-node')">×</button>
        </div>
      </div>
      <div
        class="link-body"
        :class="{ disabled: !hasTarget }"
        @click.stop="onJump"
      >
        <span class="link-label">{{ data.label || '跳转' }}</span>
        <span class="link-icon">↗</span>
      </div>
    </div>
    <Handle type="target" :position="Position.Left" class="custom-handle" />
    <Handle type="source" :position="Position.Right" class="custom-handle" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { NodeResizer } from '@vue-flow/node-resizer'
import '@vue-flow/node-resizer/dist/style.css'
import { useNodeEnter } from '../../composables/useNodeEnter.js'

const props = defineProps({
  id: { type: String, required: true },
  data: { type: Object, required: true },
  selected: { type: Boolean, default: false },
})
const emit = defineEmits(['jump', 'delete-node', 'open-settings'])

const { entering, onAnimationEnd } = useNodeEnter(props.id)

const hasTarget = computed(() => !!props.data.target?.sectionId)
const targetLabel = computed(() => {
  if (!props.data.target?.sectionId) return '未绑定目标'
  return props.data.target.sectionTitle || props.data.target.sectionId
})

function onJump() {
  if (!hasTarget.value) return
  console.log('[LinkNode] jump', props.id, props.data.target)
  emit('jump', { target: props.data.target, fromNodeId: props.id })
}

// TODO v2:
// - data.target.nodeId 指定小节内节点，跳转后 fitView({ nodes:[nodeId] })
// - 导航栈 navStack，支持连续跳转 / 多级返回
// - 目标失效检测：sectionId 不存在时标红
</script>

<style scoped>
.custom-node { width: 100%; height: 100%; position: relative; display: flex; }
.node-inner {
  margin: 8px; background: #2b2b2b; color: #e0e0e0; border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0,0,0,.5); border: 1px solid #444;
  font-size: 13px; font-family: sans-serif; overflow: hidden;
  display: flex; flex-direction: column; flex: 1;
}
.node-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 6px 10px; background: #1f5f8b; border-bottom: 1px solid #111;
}
.node-toolbar {
  display: flex; justify-content: space-between; align-items: center;
  padding: 4px 8px; background: #252525; border-bottom: 1px solid #111;
}
.status-text { font-size: 12px; color: #aaa; }
.action-btn { background: transparent; border: none; color: #888; cursor: pointer; padding: 2px 6px; font-size: 14px; }
.action-btn:hover { color: #fff; }
.action-btn.delete:hover { color: #ff5555; }
.link-body {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px; cursor: pointer; color: #6fc3ff; user-select: none;
}
.link-body:hover { background: #333; }
.link-body.disabled { color: #666; cursor: not-allowed; }
.link-label { font-size: 14px; }
.link-icon { font-size: 16px; }
:deep(.custom-handle) {
  width: 10px; height: 10px; background: #888; border: 2px solid #1e1e1e; z-index: 10;
}
:deep(.custom-handle:hover) { background: #007acc; width: 12px; height: 12px; }
</style>