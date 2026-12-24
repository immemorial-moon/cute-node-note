<template>
  <div class="custom-node">
    <!-- 行1：顶部标题栏 -->
     <!--边框选择器-->
       <NodeResizer 
            :is-visible="selected" 
            color="#ff4d4f" 
            :min-width="200" 
            :min-height="150"
            :line-style="{ strokeWidth: 2, strokeDasharray: '4 4' }"
        />
        <div v-if="selected" class="resize-hint">缩放模式</div>

    <div class="node-inner"
    :class="{ 'node-enter-active': entering }"
    @animationend="onAnimationEnd"
    >    
        <div class="node-header node-drag-handle">
        <span class="node-title">文本节点</span>
        <div class="node-color-tag"></div>
        </div>

        <!-- 行2：工具栏 (仅任务节点需要状态色块和按钮) -->
        <div class="node-toolbar">
        <!-- 如果是任务节点，这里放状态色块 -->
        <div class="node-actions">
            <!-- 设置按钮占位 -->
            <button class="action-btn">⚙</button>
            <!-- 删除按钮 -->
            <button class="action-btn delete" @click.stop="emit('delete-node')">×</button>
        </div>
        </div>

        <!-- 行3：内容编辑区 -->
        <div class="node-body" :class="{ editing }">
          <div
            v-if="!editing"
            class="text-display nodrag nowheel"
            :style="textStyle"
            @dblclick="startEdit"
          >{{ data.content || '双击编辑...' }}</div>

          <textarea
            v-else
            ref="textareaRef"
            class="nodrag nowheel"
            v-model="draft"
            :style="textStyle"
            @blur="handleBlur"
            @keydown.esc="handleBlur"
          ></textarea>
        </div>

        <!-- 行4：连接点 (Blender风格通常是左边输入，右边输出) -->
        <Handle type="target" :position="Position.Left" class="custom-handle" />
        <Handle type="source" :position="Position.Right" class="custom-handle" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { NodeResizer } from '@vue-flow/node-resizer'
import '@vue-flow/node-resizer/dist/style.css'
import { useNodeEnter } from '../../composables/useNodeEnter.js'
    //声明props：VueFlow传入data对象
    const props = defineProps({
      id: { type: String, required: true },
        data: {
            type: Object,
            required: true
        },
        selected: { 
            type: Boolean, 
            default: false 
        }
    })

    const draft=ref(props.data.content)

    const emit = defineEmits(['update-content','delete-node'])
    const { entering, onAnimationEnd } = useNodeEnter(props.id)
    const editing = ref(false)
    const textareaRef = ref(null)
    const textStyle = computed(() => ({
      fontSize: (props.data.fontSize ?? 14) + 'px',
      fontWeight: props.data.fontWeight ?? 400,
      color: props.data.color ?? '#e0e0e0',
      textAlign: props.data.align ?? 'left',
      lineHeight: props.data.lineHeight ?? 1.5
    }))

    async function startEdit() {
      draft.value = props.data.content
      editing.value = true
      await nextTick()
      textareaRef.value?.focus()
    }
    function handleBlur() {
      emit('update-content', draft.value)
      editing.value = false
    }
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
  flex:1;
  /* 删掉 resize: both 和 min-width/height，交给 NodeResizer 的 props 控制 */
}
.node-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background-color: #1f0075;
  border-bottom: 1px solid #111;
}

.node-toolbar {
  display: flex;
  justify-content: flex-end; /* 按钮靠右 */
  padding: 4px 8px;
  background-color: #252525;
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
.text-display {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
  outline: none;
}
.text-display:empty::before {
  content: attr(data-placeholder);
  color: #777;
}
</style>