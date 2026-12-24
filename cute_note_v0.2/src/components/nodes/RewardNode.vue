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

    <div class="node-inner reward-inner" 
    :class="{ 'node-enter-active': entering }" 
    @animationend="onAnimationEnd"
    >
      <div class="node-header node-drag-handle reward-header">
        <span class="node-title">DROP // 奖励器</span>
        <span class="reward-tag">R2</span>
      </div>

      <div class="node-toolbar">
        <span class="toolbar-code">BA-TF-002 · MARATHON</span>
        <div class="node-actions">
          <button class="action-btn delete" @click.stop="emit('delete-node')">×</button>
        </div>
      </div>

      <div class="node-body reward-body">
        <div class="reward-progress">
          <span class="reward-count">{{ count }}</span>
          <span class="reward-sep">/</span>
          <span class="reward-next">{{ nextThreshold }}</span>
        </div>

        <div class="reward-side">
          <span class="reward-every">EVERY {{ every }}</span>
          <span class="reward-arrow">↗</span>
        </div>

        <div class="reward-pips">
          <span
            v-for="i in every"
            :key="i"
            class="pip"
            :class="{ filled: (count % every) >= i || (count > 0 && count % every === 0) }"
          ></span>
        </div>

        <div class="reward-reward-kind">
          REWARD → {{ (data.rewardKind || 'three').toUpperCase() }}
        </div>
      </div>

      <Handle type="target" :position="Position.Left" class="custom-handle" />
      <Handle type="source" :position="Position.Right" class="custom-handle" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted,watch } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { NodeResizer } from '@vue-flow/node-resizer'
import '@vue-flow/node-resizer/dist/style.css'
import { useNoteStore } from '../../stores/noteStore.js'
import { useNodeEnter } from '../../composables/useNodeEnter.js'
const props = defineProps({
  id: { type: String, required: true },
  data: { type: Object, required: true },
  selected: { type: Boolean, default: false }
})
const emit = defineEmits(['patch-data', 'delete-node', 'spawn-reward'])

const store = useNoteStore()
const every = computed(() => props.data.every || 5)

const count = computed(() => {
  const nodes = store.canvases[store.activeCanvasId]?.nodes || []
  return nodes.filter(n => n.type === 'taskNode' && n.data?.done).length
})

const nextThreshold = computed(
  () => (Math.floor(count.value / every.value) + 1) * every.value
)


watch(count, (c) => {
  const last = props.data.lastAwardedAt || 0
  if (c >= last + every.value) {
    emit('patch-data', { lastAwardedAt: last + every.value })
    emit('spawn-reward', { rewardKind: props.data.rewardKind || 'three' })
  }
})
const { entering, onAnimationEnd } = useNodeEnter(props.id)
</script>

<style scoped>
.custom-node {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  font-family: 'JetBrains Mono', 'IBM Plex Mono', 'Consolas', monospace;
}

/* 橙底黑字卡片，与计数器黑底形成对撞 */
.reward-inner {
  margin: 8px;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #ff4a0a;
  color: #0a0a0a;
  border-radius: 0;
  border: 2px solid #0a0a0a;
  box-shadow: 6px 6px 0 #0a0a0a;
  font-size: 12px;
}

.reward-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  flex-shrink: 0;
  background: #0a0a0a;
  color: #f2f0e8;
  border-bottom: 2px solid #ff4a0a;
}
.reward-header .node-title {
  font-weight: 900;
  font-size: 12px;
  letter-spacing: .8px;
}
.reward-tag {
  font-size: 10px;
  font-weight: 900;
  color: #0a0a0a;
  background: #f2f0e8;
  padding: 1px 6px;
  letter-spacing: 1px;
}

.node-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 8px;
  flex-shrink: 0;
  background: #d63d06;
  border-bottom: 2px solid #0a0a0a;
}
.toolbar-code {
  font-size: 9px;
  color: #1a1a1a;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.node-actions { display: flex; flex-shrink: 0; }
.action-btn {
  background: transparent;
  border: none;
  color: #1a1a1a;
  cursor: pointer;
  padding: 0 4px;
  font-size: 14px;
  line-height: 1;
}
.action-btn:hover { color: #f2f0e8; }
.action-btn.delete:hover { color: #0a0a0a; background: #f2f0e8; }

/* 主体：橙底 + 白块编号 + 黑进度格 */
.reward-body {
  position: relative;
  padding: 10px 12px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: 1fr auto auto;
  gap: 6px 8px;
  background:
    radial-gradient(circle, rgba(10,10,10,.22) 1px, transparent 1.2px) 0 0 / 10px 10px,
    #ff4a0a;
}

.reward-progress {
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 4px;
  white-space: nowrap;
  overflow: hidden;
  font-variant-numeric: tabular-nums;
}
.reward-count {
  font-size: 36px;
  font-weight: 900;
  line-height: .95;
  color: #0a0a0a;
  letter-spacing: -1px;
  text-shadow: 2px 2px 0 #f2f0e8;
}
.reward-sep {
  font-size: 18px;
  font-weight: 900;
  color: #0a0a0a;
}
.reward-next {
  font-size: 18px;
  font-weight: 900;
  color: #f2f0e8;
  text-shadow: 1px 1px 0 #0a0a0a;
}

.reward-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  min-width: 0;
}
.reward-every {
  font-size: 9px;
  font-weight: 800;
  color: #0a0a0a;
  letter-spacing: 1px;
  white-space: nowrap;
}
.reward-arrow {
  font-size: 20px;
  font-weight: 900;
  color: #f2f0e8;
  line-height: 1;
  text-shadow: 1px 1px 0 #0a0a0a;
}

.reward-pips {
  grid-column: 1 / -1;
  display: flex;
  gap: 3px;
  flex-wrap: nowrap;
  overflow: hidden;
  flex-shrink: 0;
}
.pip {
  flex: 1 1 0;
  min-width: 0;
  height: 10px;
  background: #c53a05;
  border: 1px solid #0a0a0a;
}
.pip.filled {
  background: #f2f0e8;
  box-shadow: inset 0 0 0 1px #0a0a0a;
}

.reward-reward-kind {
  grid-column: 1 / -1;
  font-size: 9px;
  font-weight: 800;
  color: #1a1a1a;
  letter-spacing: 1px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

:deep(.custom-handle) {
  width: 10px;
  height: 10px;
  border-radius: 0;
  background: #f2f0e8;
  border: 2px solid #0a0a0a;
  z-index: 10;
}
:deep(.custom-handle:hover) {
  background: #ff4a0a;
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