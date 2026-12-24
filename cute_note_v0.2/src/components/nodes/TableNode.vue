<template>
  <div class="custom-node">
    <NodeResizer :is-visible="selected" color="#ff4d4f" :min-width="200" :min-height="150" />
    <div class="node-inner"
    :class="{ 'node-enter-active': entering }"
    @animationend="onAnimationEnd"
    >
      <div class="node-header node-drag-handle">
        <span>表格节点</span>
        
      </div>
      <div class="node-toolbar">
        <div class="status-area">
            <span class="status-text">{{ data.rows }}×{{ data.cols }}</span>
        </div>
        <div class="node-actions">
            <button class="action-btn" @click.stop="emit('open-settings')">⚙</button>
            <button class="action-btn delete" @click.stop="emit('delete-node')">×</button>
        </div>
        </div>
        <div class="node-body table-body">
            <table class="tbl">
                <tbody>
                <tr v-for="(row, r) in rowsSafe" :key="r">
                    <td v-for="(cell, c) in row" :key="c">
                    <textarea
                        :value="cell"
                        rows="1"
                        @input="e => emit('update-cell', { r, c, value: e.target.value })"
                        @change="e => emit('update-cell', { r, c, value: e.target.value })"
                    ></textarea>
                    </td>
                </tr>
                </tbody>
            </table>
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
  selected: { type: Boolean, default: false }
})

const emit = defineEmits(['update-cell', 'delete-node', 'open-settings'])

const { entering, onAnimationEnd } = useNodeEnter(props.id)

const rowsSafe = computed(() => props.data.cells ?? [])
</script>

<!--节点样式-->
<style scoped>
.custom-node {
  width: 100%;
  height: 100%;
  position: relative; /* 为了 handle 定位 */
  display: flex;
}
.node-inner {
    margin: 8px;
  background-color: #2b2b2b;
  color: #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
  box-sizing: border-box; 
  border: 1px solid #444;
  font-size: 13px;
  font-family: sans-serif;
  overflow: hidden; /* 必须保留，防止内容溢出圆角 */
   
  display: flex;
  flex-direction: column;
  flex: 1;
  /* 删掉 resize: both 和 min-width/height，交给 NodeResizer 的 props 控制 */
}
.node-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background-color: #c27e00;
  border-bottom: 1px solid #111;
}


.action-btn {
  background: transparent;
  border: none;
  color: #888;
  cursor: pointer;
  padding: 2px 6px;
  font-size: 14px;
}
.action-btn:hover { color: #fff; }
.action-btn.delete:hover { color: #ff5555; }

.node-body {
  padding: 10px;
  display: flex; /* 用 flex 让 textarea 撑满剩余高度 */
  flex-direction: column;
  flex: 1; 
  overflow: hidden;
  min-height: 0;
}
/* 文本域关闭缩放，自适应大小 */
.node-body textarea {
  width: 100%;
  height: 100%;
  background: #383838; 
  border: none;
  color: #e0e0e0;
  resize: none; /* 关闭 textarea 自带的右下角缩放！ */
  outline: none;
  font-family: inherit;
  font-size: inherit;
  box-sizing: border-box; /* 确保 padding 不会撑破 100% */
  line-height: 1.5;
  overflow-y: auto; /* 文字过多时内部滚动 */
}

/* 穿透覆盖 Vue Flow 默认的 Handle 样式 */
:deep(.custom-handle) {
  width: 10px;
  height: 10px;
  background-color: #888;
  border: 2px solid #1e1e1e;
  /* 可以用 z-index 确保它们在节点上方 */
  z-index: 10; 
}
:deep(.custom-handle:hover) {
  background-color: #007acc; /* 悬停变蓝 */
  width: 12px;
  height: 12px;
}
/* 原本的 .node-toolbar 改为两端对齐，这样左边是状态，右边是按钮 */
.node-toolbar {
  display: flex;
  justify-content: space-between; /* 左右两端排开 */
  align-items: center;            /* 垂直居中 */
  padding: 4px 8px;
  background-color: #252525;
  border-bottom: 1px solid #111;
}

/* 状态区域：让色块和文字排齐 */
.status-area {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none; /* 防止双击选中文字 */
}

/* 核心：状态色块 */
.done-box {
  width: 14px;
  height: 14px;
  border-radius: 50%; /* 圆形色块 */
  background-color: #555; /* 未完成是暗灰色 */
  border: 1px solid #333;
  transition: all 0.2s; /* 点击切换时有平滑过渡 */
}

/* 已完成状态 */
.done-box.is-done {
  background-color: #4caf50; /* 已完成变绿 */
  border-color: #2e7d32;
}

.status-text {
  font-size: 12px;
  color: #aaa;
}

.resize-hint {
  position: absolute;
  top: -24px;
  right: 0;
  font-size: 12px;
  color: #ff4d4f;
  border: 1px solid #ff4d4f;
  background: rgba(0, 0, 0, 0);
  padding: 2px 6px;
  border-radius: 0px;
  pointer-events: none;
  z-index: 10;
}

.table-body { flex: 1; min-height: 0; overflow: hidden; } /* 不要 display:flex */
.tbl {
  width: 100%;
  height: 100%;
  table-layout: fixed;
  border-collapse: collapse;
}
.tbl td { border: 1px solid #444; padding: 0; }   /* 不要 flex */
.tbl input {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  background: transparent; border: none; color: #e0e0e0;
  padding: 4px 6px; font: inherit; outline: none;
}
.tbl textarea {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 28px;
  box-sizing: border-box;
  background: transparent;
  border: none;
  color: #e0e0e0;
  padding: 4px 6px;
  font: inherit;
  line-height: 1.4;
  resize: none;          /* 禁止手动拖拽 */
  overflow: hidden;      /* 不出现滚动条，靠换行 */
  white-space: pre-wrap; /* 保留换行、自动折行 */
  word-break: break-word;
  outline: none;
}
.tbl textarea:focus { background: #3a3a3a; }
</style>