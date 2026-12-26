<template>
  <div class="sidebar-right" :class="{ 'is-collapsed': isCollapsed }">
    <div class="sidebar-icon-bar">
      <button class="icon-btn toggle-btn" @click="isCollapsed = !isCollapsed">
        {{ isCollapsed ? '◀' : '▶' }}
      </button>
    </div>

    <div class="sidebar-detail-area" v-show="!isCollapsed">
      <div class="sidebar-header">
        <span>节点属性</span>
      </div>
      
      <div class="sidebar-content">

        <!--边选择分支-->
        <template v-if="store.selectedEdge">
          <div class="prop-form">
            <div class="prop-item">
              <label>选中对象</label><span>连线</span>
            </div>
            <div class="prop-item">
              <label>线型</label>
              <select
                :value="store.selectedEdge.type || 'default'"
                @change="store.patchEdge(store.selectedEdge.id, { type: $event.target.value })"
              >
                <option value="default">贝塞尔曲线</option>
                <option value="straight">直线</option>
                <option value="step">折线</option>
                <option value="smoothstep">圆角折线</option>
              </select>
            </div>
            <div class="prop-item">
              <label>颜色</label>
              <input
                type="color"
                :value="store.selectedEdge.style?.stroke || '#888888'"
                @input="store.patchEdge(store.selectedEdge.id, { style: { stroke: $event.target.value } })"
              />
            </div>
            <div class="prop-item">
              <label>宽度</label>
              <input
                type="number" min="1" max="8" step="0.5"
                :value="store.selectedEdge.style?.strokeWidth ?? 2"
                @input="store.patchEdge(store.selectedEdge.id, { style: { strokeWidth: Number($event.target.value) || 2 } })"
              />
            </div>
            <div class="prop-item">
              <label>虚线模式</label>
              <select
                :value="store.selectedEdge.style?.strokeDasharray ?? ''"
                :disabled="store.selectedEdge.animated"
                @change="store.patchEdge(store.selectedEdge.id, { style: { strokeDasharray: $event.target.value } })"
              >
                <option value="">实线</option>
                <option value="6 4">虚线</option>
                <option value="2 4">点线</option>
              </select>
            </div>
            <div class="prop-item">
              <label>流动动画</label>
              <input
                type="checkbox"
                :checked="!!store.selectedEdge.animated"
                @change="toggleEdgeAnimated($event.target.checked)"
              />
            </div>
            <div class="prop-item">
              <button @click="store.deleteEdge(store.selectedEdge.id)">删除连线</button>
            </div>
          </div>
        </template>

        <!--节点选择分支-->
        <template v-if="store.selectedNode">
          <!-- 表格 -->
          <div v-if="store.selectedNode.type === 'tableNode'" class="prop-table">
            <div class="prop-item">
              <label>节点类型</label><span>表格节点</span>
            </div>
            <div class="prop-item">
              <label>行数</label>
              <input type="number" min="1" :value="store.selectedNode.data.rows"
                @change="e => store.resizeTable(store.selectedNode.id, { rows: +e.target.value, cols: store.selectedNode.data.cols })" />
            </div>
            <div class="prop-item">
              <label>列数</label>
              <input type="number" min="1" :value="store.selectedNode.data.cols"
                @change="e => store.resizeTable(store.selectedNode.id, { rows: store.selectedNode.data.rows, cols: +e.target.value })" />
            </div>
            <div class="prop-item">
              <button @click="store.resizeTable(store.selectedNode.id, { rows: store.selectedNode.data.rows + 1, cols: store.selectedNode.data.cols })">+ 行</button>
              <button @click="store.resizeTable(store.selectedNode.id, { rows: store.selectedNode.data.rows, cols: store.selectedNode.data.cols + 1 })">+ 列</button>
            </div>
          </div>
          <!--链接节点-->
          <div v-else-if="store.selectedNode.type === 'linkNode'" class="prop-form">
            <div class="prop-item">
              <label>节点类型</label><span>超链接节点</span>
            </div>
            <div class="prop-item">
              <label>显示文字</label>
              <input
                :value="store.selectedNode.data.label"
                @input="store.patchNodeData(store.selectedNode.id, { label: $event.target.value })"
              />
            </div>
            <div class="prop-item">
              <label>目标小节</label>
              <select
                :value="store.selectedNode.data.target?.sectionId || ''"
                @change="onPickTarget"
              >
                <option value="">未绑定</option>
                <option
                  v-for="sec in sectionOptions"
                  :key="sec.id"
                  :value="sec.id"
                >{{ sec.title }}</option>
              </select>
            </div>
            <div class="prop-item">
              <label>目标节点（可选）</label>
              <div class="target-node-row">
                <span>{{ targetNodeTitle || '未指定' }}</span>
                <button @click="store.startPickTargetNode(store.selectedNode.id)">选择节点</button>
                <button v-if="targetNodeTitle" @click="clearTargetNode">清除</button>
              </div>
              <p v-if="store.pickingTargetFor" class="pick-hint">请点击画布中的目标节点…</p>
            </div>
          </div>
          <!--3D节点-->
          <div v-else-if="store.selectedNode.type === 'threeNode'" class="prop-form">
            <div class="prop-item"><label>节点类型</label><span>3D 模型节点</span></div>
            <div class="prop-item">
              <label>自动旋转</label>
              <input type="checkbox" :checked="store.selectedNode.data.autoRotate"
                @change="store.patchNodeData(store.selectedNode.id, { autoRotate: $event.target.checked })" />
            </div>
            <div class="prop-item">
              <label>缩放</label>
              <input type="range" min="0.2" max="3" step="0.1" :value="store.selectedNode.data.scale"
                @input="store.patchNodeData(store.selectedNode.id, { scale: +$event.target.value })" />
            </div>
          </div>
          <!-- 文本 / 任务 -->
          <div v-else class="prop-form">
            <div class="prop-item">
              <label>节点类型</label>
              <span>{{ store.selectedNode.type === 'taskNode' ? '任务节点' : '文本节点' }}</span>
            </div>
            <div class="prop-item">
              <label>文本内容</label>
              <textarea :value="store.selectedNode.data.content"
                @input="store.updateSelectedNodeData('content', $event.target.value)"></textarea>
            </div>
            <template v-if="store.selectedNode.type === 'textNode'">
              <div class="prop-item">
                <label>字号</label>
                <input
                  type="number" min="10" max="72"
                  :value="store.selectedNode.data.fontSize ?? 14"
                  @input="store.updateSelectedNodeData('fontSize', Number($event.target.value) || 14)"
                />
              </div>
              <div class="prop-item">
                <label>字重</label>
                <button
                  :class="{ active: (store.selectedNode.data.fontWeight ?? 400) >= 600 }"
                  @click="store.updateSelectedNodeData('fontWeight',
                    (store.selectedNode.data.fontWeight ?? 400) >= 600 ? 400 : 700)"
                >B</button>
              </div>
              <div class="prop-item">
                <label>对齐</label>
                <select
                  :value="store.selectedNode.data.align ?? 'left'"
                  @change="store.updateSelectedNodeData('align', $event.target.value)"
                >
                  <option value="left">左对齐</option>
                  <option value="center">居中</option>
                  <option value="right">右对齐</option>
                </select>
              </div>
              <div class="prop-item">
                <label>行高</label>
                <input
                  type="number" min="1" max="3" step="0.1"
                  :value="store.selectedNode.data.lineHeight ?? 1.5"
                  @input="store.updateSelectedNodeData('lineHeight', Number($event.target.value) || 1.5)"
                />
              </div>
              <div class="prop-item">
                <label>文字颜色</label>
                <input
                  type="color"
                  :value="store.selectedNode.data.color ?? '#e0e0e0'"
                  @input="store.updateSelectedNodeData('color', $event.target.value)"
                />
              </div>
            </template>
            <div class="prop-item" v-if="store.selectedNode.type === 'taskNode'">
              <label>任务状态</label>
              <button @click="store.toggleDone(store.selectedNode.id)">
                {{ store.selectedNode.data.done ? '已完成' : '未完成' }}
              </button>
            </div>
          </div>
        </template>
          <!-- 区域框 -->
          <template v-if="store.selectedFrame">
            <div class="prop-form">
              <div class="prop-item">
                <label>选中对象</label><span>区域框</span>
              </div>
              <div class="prop-item">
                <label>名称</label>
                <input
                  type="text"
                  :value="store.selectedFrame.data.label"
                  @input="store.patchNodeData(store.selectedFrame.id, { label: $event.target.value })"
                />
              </div>
              <div class="prop-item">
                <label>颜色</label>
                <input
                  type="color"
                  :value="store.selectedFrame.data.color || '#ff4a0a'"
                  @input="store.patchNodeData(store.selectedFrame.id, { color: $event.target.value })"
                />
              </div>
              <div class="prop-item">
                <label>透明度</label>
                <input
                  type="range" min="0.1" max="1" step="0.05"
                  :value="store.selectedFrame.data.opacity ?? 0.5"
                  @input="store.patchNodeData(store.selectedFrame.id, { opacity: +$event.target.value })"
                />
                <span class="range-value">{{ Number(store.selectedFrame.data.opacity ?? 0.5).toFixed(2) }}</span>
              </div>
              <div class="prop-item">
                <label>标签颜色</label>
                <input
                  type="color"
                  :value="store.selectedFrame.data.labelColor || '#f2f0e8'"
                  @input="store.patchNodeData(store.selectedFrame.id, { labelColor: $event.target.value })"
                />
              </div>
              <div class="prop-item">
                <button class="delete-edge-btn" @click="store.deleteNode(store.selectedFrame.id)">删除区域框</button>
              </div>
            </div>
          </template>
        <div v-else class="empty-state"><p>请在画布中选中一个节点</p></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref,computed } from 'vue'
import { useNoteStore } from '../../stores/noteStore.js'

const store = useNoteStore()
const isCollapsed = ref(false)

const sectionOptions = computed(() =>
  Object.values(store.items).filter(i => i.type === 'section')
)

function onPickTarget(e) {
  const sectionId = e.target.value
  if (!sectionId) {
    store.patchNodeData(store.selectedNode.id, { target: null })
    return
  }
  const sec = store.items[sectionId]
  store.patchNodeData(store.selectedNode.id, {
    target: {
      type: 'section',
      sectionId,
      canvasId: sec?.canvasId ?? null,
      sectionTitle: sec?.title ?? '',
      nodeId: null
    }
  })
}

const targetNodeTitle = computed(() => {
  const nid = store.selectedNode?.data?.target?.nodeId
  if (!nid) return ''
  const n = store.nodes.find(x => x.id === nid)
  return n?.data?.content || n?.data?.label || nid
})

function clearTargetNode() {
  const t = store.selectedNode.data.target
  store.patchNodeData(store.selectedNode.id, {
    target: t ? { ...t, nodeId: null } : null
  })
}

function toggleEdgeAnimated(on) {
  const edge = store.selectedEdge
  if (!edge) return
  if (on) {
    store.patchEdge(edge.id, { animated: true, style: { strokeDasharray: '' } })
  } else {
    store.patchEdge(edge.id, { animated: false })
  }
}
</script>

<style scoped>
/* 最外层包裹 */
.sidebar-right {
  display: flex;
  /* 注意这里：flex-direction 设为 row-reverse，这样 DOM 里排在前面的会显示在右边 */
  flex-direction: row-reverse; 
  height: 100%;
  width: 280px;
  transition: width 0.3s ease;
  background-color: #2b2b2b;
  color: #ccc;
  flex-shrink: 0;
  border-left: 1px solid #444; /* 边框在左侧 */
  overflow: hidden; /* 核心：防止收起时内部元素撑破容器 */
  box-sizing: border-box; /* 核心：保证 280px 包含边框 */
}

/* 收起状态 */
.sidebar-right.is-collapsed {
  width: 48px;
}

/* 极窄图标栏 */
.sidebar-icon-bar {
  width: 48px;
  background-color: #1e1e1e;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 10px;
  gap: 10px;
  border-left: 1px solid #333; /* 图标栏在右侧，边框在左边 */
  flex-shrink: 0;
}

.icon-btn {
  width: 32px;
  height: 32px;
  background: #333;
  border: none;
  border-radius: 4px;
  color: #fff;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
}

/* 详细面板 */
.sidebar-detail-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 232px; /* 核心：强制宽度，防止收起动画时文字挤压变形 */
  overflow: hidden;
}

.sidebar-header {
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 10px;
  font-weight: bold;
  font-size: 14px;
  border-bottom: 1px solid #444;
}

.toggle-btn {
  background: transparent;
  border: none;
  color: #aaa;
  cursor: pointer;
  font-size: 16px;
  padding: 4px;
}
.toggle-btn:hover { color: #fff; }

.sidebar-content {
  padding: 16px;
  flex: 1;
  overflow-y: auto;
}
.empty-state {
  color: #666;
  text-align: center;
  margin-top: 40px;
  font-size: 13px;
}
.prop-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.prop-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.prop-item label {
  font-size: 12px;
  color: #888;
}
.prop-item textarea {
  background: #1e1e1e;
  border: 1px solid #444;
  color: #fff;
  padding: 8px;
  border-radius: 4px;
  min-height: 100px;
  resize: vertical;
  font-family: inherit;
  font-size: 13px;
}
.prop-item textarea:focus {
  outline: none;
  border-color: #007acc;
}
.prop-item button {
  background: #333;
  border: 1px solid #555;
  color: #fff;
  padding: 6px;
  border-radius: 4px;
  cursor: pointer;
}
.prop-item button:hover {
  background: #444;
}
/* ===== 文本样式表单补充 ===== */
.prop-item input[type="number"],
.prop-item input[type="text"],
.prop-item select {
  background: #1e1e1e;
  border: 1px solid #444;
  color: #fff;
  padding: 6px 8px;
  border-radius: 4px;
  font-family: inherit;
  font-size: 13px;
  box-sizing: border-box;
  width: 100%;
  transition: border-color 160ms ease, background-color 160ms ease;
}
.prop-item input[type="number"]:focus,
.prop-item input[type="text"]:focus,
.prop-item select:focus {
  outline: none;
  border-color: #007acc;
  background: #222;
}

/* 数字输入框去掉原生上下箭头的刺眼白底，保留可点 */
.prop-item input[type="number"]::-webkit-outer-spin-button,
.prop-item input[type="number"]::-webkit-inner-spin-button {
  background: #2a2a2a;
  opacity: .8;
}

/* 取色器：去掉原生边框，压成同高小色块 */
.prop-item input[type="color"] {
  width: 100%;
  height: 32px;
  padding: 2px;
  background: #1e1e1e;
  border: 1px solid #444;
  border-radius: 4px;
  cursor: pointer;
  box-sizing: border-box;
}
.prop-item input[type="color"]:focus {
  outline: none;
  border-color: #007acc;
}

/* 字重按钮：激活态用主题蓝，和 .icon-btn.active 一致 */
.prop-item button.active {
  background: #007acc;
  border-color: #007acc;
  color: #fff;
}
.prop-item button.active:hover {
  background: #0088e0;
}

/* 下拉选项在深色下可读 */
.prop-item select option {
  background: #1e1e1e;
  color: #fff;
}

/* 透明度滑杆旁的数值 */
.range-value {
  font-family: 'JetBrains Mono', 'IBM Plex Mono', monospace;
  font-size: 11px;
  color: #8a8a8a;
  margin-top: 2px;
}

/* 透明度滑杆：跟深色面板统一，去掉原生亮色轨道 */
.prop-item input[type="range"] {
  width: 100%;
  accent-color: #ff4a0a;
  background: transparent;
  cursor: pointer;
}

/* 删除区域框按钮：复用删除连线的暗红样式（如果没定义过补上） */
.delete-edge-btn {
  background: #3a1f1f !important;
  border-color: #7a2f2f !important;
  color: #ff9a9a !important;
}
.delete-edge-btn:hover {
  background: #4d2626 !important;
}
</style>