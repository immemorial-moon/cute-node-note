<template>
  <div
    class="custom-node frame-node"
    :class="{ selected, 'is-selected': isSelected }"
  >
    <NodeResizer
      :is-visible="selected"
      color="#ff4a0a"
      :min-width="80"
      :min-height="60"
      :line-style="{ strokeWidth: 2, strokeDasharray: '4 4' }"
    />
    <div class="frame-box">
      <div class="frame-bg" :style="bgStyle"></div>
      <div class="frame-corners" :style="{ '--frame-color': data.color || '#ff4a0a' }"></div>
      <div class="frame-label nodrag" :style="{ color: data.labelColor || '#f2f0e8' }">
        <span class="frame-label-mark">▣</span>
        <span class="frame-label-text">{{ data.label || '区域' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { NodeResizer } from '@vue-flow/node-resizer'
import '@vue-flow/node-resizer/dist/style.css'
import { useNoteStore } from '../../stores/noteStore.js'

const props = defineProps({
  id: { type: String, required: true },
  data: { type: Object, required: true },
  selected: { type: Boolean, default: false }
})

const store = useNoteStore()
const isSelected = computed(() => store.selectedFrameId === props.id || props.selected)

const bgStyle = computed(() => ({
  background: props.data.color || '#ff4a0a',
  opacity: props.data.opacity ?? 0.5
}))
</script>

<style scoped>
.custom-node.frame-node {
  width: 100%;
  height: 100%;
  position: relative;
  pointer-events: none;
}

/* 让 NodeResizer 手柄可拖 */
.frame-node :deep(.vue-flow__resize-control),
.frame-node :deep(.vue-flow__node-resizer-control) {
  pointer-events: auto;
}

.frame-box {
  position: relative;
  width: 100%;
  height: 100%;
  pointer-events: none;
  box-sizing: border-box;
}

.frame-bg {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(10, 10, 10, .45);
  box-sizing: border-box;
  transition: opacity 120ms ease, background-color 120ms ease;
}

.frame-node.is-selected .frame-bg,
.frame-node.selected .frame-bg {
  border-color: var(--frame-color, #ff4a0a);
  box-shadow: 0 0 0 1px rgba(10, 10, 10, .6);
}

/* 四角刻度 */
.frame-corners {
  position: absolute;
  inset: -2px;
  pointer-events: none;
  background:
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) left top / 10px 2px no-repeat,
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) left top / 2px 10px no-repeat,
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) right top / 10px 2px no-repeat,
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) right top / 2px 10px no-repeat,
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) left bottom / 10px 2px no-repeat,
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) left bottom / 2px 10px no-repeat,
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) right bottom / 10px 2px no-repeat,
    linear-gradient(var(--frame-color, #ff4a0a), var(--frame-color, #ff4a0a)) right bottom / 2px 10px no-repeat;
  opacity: .85;
}

.frame-label {
  position: absolute;
  top: 4px;
  left: 6px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: 'JetBrains Mono', 'IBM Plex Mono', monospace;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1px;
  padding: 2px 6px;
  background: rgba(10, 10, 10, .72);
  border: 1px solid rgba(255, 255, 255, .22);
  pointer-events: auto;
  cursor: pointer;
  max-width: calc(100% - 12px);
  overflow: hidden;
  white-space: nowrap;
  user-select: none;
}
.frame-label-text {
  overflow: hidden;
  text-overflow: ellipsis;
}
.frame-label-mark {
  color: var(--frame-color, #ff4a0a);
  font-size: 10px;
  line-height: 1;
  flex-shrink: 0;
}
</style>