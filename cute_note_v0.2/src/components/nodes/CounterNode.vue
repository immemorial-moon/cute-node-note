<template>
  <div class="custom-node">
    <NodeResizer
      :is-visible="selected"
      color="#ff4a0a"
      :min-width="200"
      :min-height="150"
      :line-style="{ strokeWidth: 2, strokeDasharray: '4 4' }"
    />
    <div v-if="selected" class="resize-hint">缩放模式</div>

    <div
        class="node-inner counter-inner"
        :class="{ 'node-enter-active': entering }"
        @animationend="onAnimationEnd"
        >
      <div class="node-header node-drag-handle counter-header">
        <span class="node-title">COUNTER // 计数器</span>
        <span class="counter-tag">{{ data.scope === 'note' ? '#NOTE' : '#CANVAS' }}</span>
      </div>

      <div class="node-toolbar">
        <span class="toolbar-code">NS-SHYM-002 · 37/CE</span>
        <div class="node-actions">
          <button class="action-btn delete" @click.stop="emit('delete-node')">×</button>
        </div>
      </div>

      <div class="node-body counter-body">
        <div class="counter-main">
          <div class="counter-label">{{ metricDef?.label || data.metric }}</div>
          <div class="counter-value">{{ value }}</div>
        </div>

        <div class="counter-side">
          <span class="crosshair">+</span>
          <span class="counter-unit">{{ data.metric }}</span>
          <span class="counter-code">A1. / 03</span>
        </div>

        <div class="counter-bar">
          <div class="counter-bar-fill" :style="{ width: barWidth + '%' }"></div>
          <div class="counter-bar-ticks"></div>
        </div>
      </div>

      <Handle type="target" :position="Position.Left" class="custom-handle" />
      <Handle type="source" :position="Position.Right" class="custom-handle" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { NodeResizer } from '@vue-flow/node-resizer'
import '@vue-flow/node-resizer/dist/style.css'
import { METRICS } from '../../data/metrics.js'
import { useNoteStore } from '../../stores/noteStore.js'

const props = defineProps({
  id: { type: String, required: true },   // 新增
  data: { type: Object, required: true },
  selected: { type: Boolean, default: false }
})
const emit = defineEmits(['delete-node'])

const store = useNoteStore()
const metricDef = computed(() => METRICS[props.data.metric])

const value = computed(() => {
  if (!metricDef.value) return 0
  return metricDef.value.compute({
    canvases: store.canvases,
    items: store.items,
    activeCanvasId: store.activeCanvasId,
    activeSectionId: store.activeSectionId
  }, props.data.scope || 'canvas')
})

const barWidth = computed(() => Math.min(100, (value.value / 10) * 100))

const entering = ref(false)
onMounted(() => {
  if (store.consumeJustAdded?.(props.id)) entering.value = true
})
</script>

<style scoped>
.custom-node {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  font-family: 'JetBrains Mono', 'IBM Plex Mono', 'Consolas', monospace;
}

.counter-inner {
  margin: 8px;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #0a0a0a;
  color: #f2f0e8;
  border-radius: 0;
  border: 2px solid #0a0a0a;
  box-shadow: 6px 6px 0 #ff4a0a;
  font-size: 12px;
}

/* 顶部：黑底白字 + 橙色标 */
.counter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  flex-shrink: 0;
  background: #f2f0e8;
  color: #0a0a0a;
  border-bottom: 2px solid #0a0a0a;
}
.counter-header .node-title {
  font-weight: 900;
  font-size: 12px;
  letter-spacing: .8px;
}
.counter-tag {
  font-size: 10px;
  font-weight: 800;
  color: #f2f0e8;
  background: #ff4a0a;
  padding: 1px 6px;
  letter-spacing: 1px;
}

/* 工具栏：细编号 + 删除 */
.node-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 8px;
  flex-shrink: 0;
  background: #141414;
  border-bottom: 2px solid #2a2a2a;
}
.toolbar-code {
  font-size: 9px;
  color: #8a8a8a;
  letter-spacing: 1px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.node-actions { display: flex; flex-shrink: 0; }
.action-btn {
  background: transparent;
  border: none;
  color: #b8b8b8;
  cursor: pointer;
  padding: 0 4px;
  font-size: 14px;
  line-height: 1;
}
.action-btn:hover { color: #fff; }
.action-btn.delete:hover { color: #ff4a0a; }

/* 主体：黑底 + 点阵 + 大数字 */
.counter-body {
  position: relative;
  padding: 10px 12px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: 1fr auto;
  gap: 6px 8px;
  background:
    radial-gradient(circle, rgba(242,240,232,.18) 1px, transparent 1.2px) 0 0 / 10px 10px,
    #0a0a0a;
}

.counter-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}
.counter-label {
  font-size: 10px;
  font-weight: 700;
  color: #ff4a0a;
  letter-spacing: 1px;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.counter-value {
  font-size: 34px;
  font-weight: 900;
  line-height: .95;
  color: #f2f0e8;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.counter-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.crosshair {
  font-size: 16px;
  font-weight: 900;
  color: #ff4a0a;
  line-height: 1;
}
.counter-unit {
  font-size: 9px;
  color: #b8b8b8;
  letter-spacing: 1px;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.counter-code {
  font-size: 9px;
  color: #6a6a6a;
  letter-spacing: 1px;
  white-space: nowrap;
}

/* 底部进度条：硬边刻度 */
.counter-bar {
  grid-column: 1 / -1;
  position: relative;
  height: 8px;
  background: #1c1c1c;
  border: 1px solid #2f2f2f;
  overflow: hidden;
  flex-shrink: 0;
}
.counter-bar-fill {
  height: 100%;
  background: #ff4a0a;
  transition: width .2s linear;
}
.counter-bar-ticks {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    90deg,
    transparent 0 18px,
    rgba(10,10,10,.9) 18px 20px
  );
  pointer-events: none;
}

/* Handle：方形硬点 */
:deep(.custom-handle) {
  width: 10px;
  height: 10px;
  border-radius: 0;
  background: #ff4a0a;
  border: 2px solid #0a0a0a;
  z-index: 10;
}
:deep(.custom-handle:hover) {
  background: #f2f0e8;
  width: 12px;
  height: 12px;
}

.resize-hint {
  position: absolute;
  top: -24px;
  right: 0;
  font-size: 12px;
  color: #ff4a0a;
  border: 1px solid #ff4a0a;
  background: rgba(0,0,0,0);
  padding: 2px 6px;
  border-radius: 0;
  pointer-events: none;
  z-index: 10;
}
</style>