<template>
  <div class="custom-node">
    <NodeResizer
      :is-visible="selected"
      color="#ff4d4f"
      :min-width="120" :min-height="100"
      :line-style="{ strokeWidth: 2, strokeDasharray: '4 4' }"
    />
    <div v-if="selected" class="resize-hint">缩放模式</div>

    <div class="node-inner"
    :class="{ 'node-enter-active': entering }"
    @animationend="onAnimationEnd"
    >
      <div class="node-header node-drag-handle">
        <span class="node-title">图片节点</span>
      </div>
      <div class="node-toolbar">
        <div class="node-actions">
          <button class="action-btn" @click.stop="pickFile">
            {{ data.src ? '更换' : '上传' }}
          </button>
          <button class="action-btn delete" @click.stop="emit('delete-node')">×</button>
        </div>
      </div>
      <div class="node-body">
        <img v-if="displayUrl" :src="displayUrl" :alt="data.alt" :style="{ objectFit: data.fit }" />
        <div v-else class="img-placeholder">点击「上传」插入图片</div>
        <input ref="fileInput" type="file" accept="image/*" style="display:none" @change="onFileChange" />
      </div>
      <Handle type="target" :position="Position.Left" class="custom-handle" />
      <Handle type="source" :position="Position.Right" class="custom-handle" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { NodeResizer } from '@vue-flow/node-resizer'
import '@vue-flow/node-resizer/dist/style.css'
import { saveImage, resolveImage } from '../../data/imageStorage.js'
import { useNodeEnter } from '../../composables/useNodeEnter.js'

const props = defineProps({
  id: { type: String, required: true },
  data: { type: Object, required: true },
  selected: { type: Boolean, default: false }
})
const emit = defineEmits(['patch-data', 'delete-node'])

const { entering, onAnimationEnd } = useNodeEnter(props.id)

const fileInput = ref(null)
const displayUrl = ref('')

let currentObjectUrl = null
function revokeCurrent() {
  if (currentObjectUrl) { URL.revokeObjectURL(currentObjectUrl); currentObjectUrl = null }
}

async function loadFromRef(refStr) {
  revokeCurrent()
  if (!refStr) { displayUrl.value = ''; return }
  const url = await resolveImage(refStr)
  if (url?.startsWith('blob:')) currentObjectUrl = url
  displayUrl.value = url
}

watch(() => props.data.src, (v) => loadFromRef(v), { immediate: true })
onBeforeUnmount(revokeCurrent)

function pickFile() { fileInput.value?.click() }

async function onFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const refStr = await saveImage(file)
  emit('patch-data', { src: refStr, alt: file.name })
  e.target.value = '' // 允许重复选同一文件
}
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
  padding: 6px 10px; background: #01b86c; border-bottom: 1px solid #111;
}
.node-toolbar {
  display: flex; justify-content: flex-end; padding: 4px 8px;
  background: #252525; border-bottom: 1px solid #111;
}
.action-btn { background: transparent; border: none; color: #888; cursor: pointer; padding: 2px 6px; font-size: 14px; }
.action-btn:hover { color: #fff; }
.action-btn.delete:hover { color: #ff5555; }
.node-body {
  padding: 8px; flex: 1; min-height: 0; display: flex;
  align-items: center; justify-content: center; overflow: hidden;
}
.node-body img { width: 100%; height: 100%; display: block; }
.img-placeholder { color: #777; font-size: 12px; user-select: none; }
:deep(.custom-handle) {
  width: 10px; height: 10px; background: #888;
  border: 2px solid #1e1e1e; z-index: 10;
}
:deep(.custom-handle:hover) { background: #007acc; width: 12px; height: 12px; }
.resize-hint {
  position: absolute; top: -24px; right: 0; font-size: 12px; color: #ff4d4f;
  border: 1px solid #ff4d4f; background: rgba(0,0,0,0); padding: 2px 6px;
  border-radius: 0; pointer-events: none; z-index: 10;
}
</style>