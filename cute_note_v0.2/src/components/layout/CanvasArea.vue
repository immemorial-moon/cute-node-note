<!--界面样式设定-->
<template>
    <main class="canvas-area" :class="{ 'picking-target': store.pickingTargetFor }" ref="canvasRef">
      <div v-if="store.jumpReturn" class="jump-float-bar">
        <button class="jump-back-btn" @click="store.jumpBack()">↩ 返回上一跳</button>
      </div>
      <VueFlow 
        v-model:nodes="store.nodes" 
        v-model:edges="store.edges"
        :default-viewport="{ zoom: 1 }"
        :min-zoom="0.2"
        :max-zoom="4"
        :zoom-on-double-click="false"
        @connect="onConnect"
        @nodes-change="onNodesChange"
        @node-click="onNodeClick"
        @pane-click="onPaneClick"
        @edge-click="onEdgeClick"
      >
        <Background pattern-color="#4E4E4E" :gap="20" />

        <template #node-textNode="nodeprops">
          <TextNode 
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-content="(newContent) => updateNodeContent(nodeprops.id,newContent)"
            @toggle-done="() => toggleDone(nodeprops.id)"
            @delete-node="() => deleteNode(nodeprops.id)"
            
          />
        </template>
        <template #node-taskNode="nodeprops">
          <TaskNode 
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-content="(newContent) => updateNodeContent(nodeprops.id,newContent)" 
            @toggle-done="() => toggleDone(nodeprops.id)"
            @delete-node="() => deleteNode(nodeprops.id)"
            />
        </template>
        <template #node-tableNode="nodeprops">
          <TableNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-content="(v) => updateNodeContent(nodeprops.id, v)"
            @update-table="(payload) => updateTable(nodeprops.id, payload)"
            @delete-node="() => deleteNode(nodeprops.id)"
            @update-cell="({ r, c, value }) => store.updateTableCell(nodeprops.id, r, c, value)"
          />
        </template>
        <template #node-linkNode="nodeprops">
          <LinkNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @jump="({ target, fromNodeId }) => store.jumpTo(target, fromNodeId)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
        <template #node-threeNode="nodeprops">
          <ThreeNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-data="(patch) => store.patchNodeData(nodeprops.id, patch)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
        <template #node-imageNode="nodeprops">
          <ImageNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @patch-data="(patch) => store.patchNodeData(nodeprops.id, patch)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
        <template #node-rewardNode="nodeprops">
          <RewardNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @patch-data="(patch) => store.patchNodeData(nodeprops.id, patch)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
            @spawn-reward="({ rewardKind }) => spawnRewardNear(nodeprops.id, rewardKind)"
          />
        </template>
        <template #node-counterNode="nodeprops">
          <CounterNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
      </VueFlow>
    </main>
</template>

<!--前端脚本/交互逻辑-->
<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
//导入VueFlow核心和样式
import { VueFlow,Handle,Position, useVueFlow } from '@vue-flow/core';
const { addEdges,getEdges,getNodes,applyNodeChanges,addNodes } = useVueFlow()
import { Background } from '@vue-flow/background'
//导入其他文件
import {NODE_TYPE_TEXT,NODE_TYPE_TASK,NODE_TYPE_TABLE} from '../../data/nodeType.js'
import { loadState, saveState } from '../../data/storage.js'
import { useNoteStore } from '../../stores/noteStore.js'
import { storeToRefs } from 'pinia'


const store = useNoteStore()
const { nodes, edges } = storeToRefs(store)
const { screenToFlowCoordinate, viewport, dimensions } = useVueFlow()
// 画布容器的 DOM 引用
const canvasRef = ref(null)


//引入样式
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import TextNode from '../nodes/TextNode.vue';
import TaskNode from '../nodes/TaskNode.vue';
import TableNode from '../nodes/TableNode.vue';
import LinkNode from '../nodes/LinkNode.vue';
import ThreeNode from '../nodes/game/ThreeNode.vue'
import ImageNode from '../nodes/ImageNode.vue'
import CounterNode from '../nodes/CounterNode.vue'
import RewardNode from '../nodes/RewardNode.vue'
/*
//初始节点(测试)
const primaryTextNode = 
  {
    id:'node_1',
    type: NODE_TYPE_TEXT,
    position:{x:100,y:100},
    data:{ 
      content:"这是一个初始化文本节点"
    }
  }
const primaryTaskNode = 
  {
    id:'node_2',
    type: NODE_TYPE_TASK,
    position:{x:200,y:200},
    data:{ 
      content:"这是一个初始化任务节点",
      done: true,
    }
  }
*/
/*
//加载数据
const saved = loadState()
*/
/*
//定义nodes和edges两个数组(三元运算完成初始化)
const nodes = ref(
  saved && Array.isArray(saved.nodes) && saved.nodes.length>0
    ?saved.nodes    
    :[primaryTextNode, primaryTaskNode]
  )
const edges = ref(
  saved && Array.isArray(saved.edges) ? saved.edges : []
  )
*/




  /*
nodes.value.push(primaryTextNode)
nodes.value.push(primaryTaskNode)
*/

//更新函数
function updateNodeContent(id,content){
  const node = nodes.value.find(n => n.id === id)
  if (node) node.data.content = content
  console.log('收到', id, content)
}

function toggleDone(id){
  const node = getNodes.value.find(n => n.id === id)
  if (node){
   node.data.done = !node.data.done
   console.log('收到', id, node.data.done)
  }else{
    console.log('节点查找报错')
  }
}

function onConnect(connection) {
  // 先检查是否已经有相同的连线，防止重复
  const exists = edges.value.some(e => 
    e.source === connection.source && 
    e.target === connection.target
  )
  if (exists) return

  edges.value.push({
    id: `edge_${crypto.randomUUID()}`,
    source: connection.source,
    target: connection.target
  })
}

/*
function onNodesChange(changes){
  //console.log('nodes change:',JSON.stringify(changes,null,2))
  //applyNodeChanges(changes)
  changes.forEach(change =>{
    if (change.type === 'position' && change.position){
      const node = nodes.value.find(n => n.id === change.id)
      if (node){
        node.position = change.position
      }
    }
  })
}
*/
/*
function addNodeBtn(type){
  const offset = nodes.value.length * 40;
  const newNode = {
    id: `node_${crypto.randomUUID()}`,
    position: { x: 100 + offset, y: 100 + offset },
    type: type === 'task' ? NODE_TYPE_TASK : NODE_TYPE_TEXT,
    data:{ 
      content:"请输入文本",
      ...(type === 'task' ? { done: false } : {})
    }
  }
  //addNodes([newNode])
  nodes.value.push(newNode)
}
*/
function deleteNode(id) {
  console.log('--- 开始删除节点 ---', id)
  console.log('删除前的边:', JSON.parse(JSON.stringify(edges.value)))
  
  nodes.value = nodes.value.filter(n => n.id !== id)
  edges.value = edges.value.filter(e => e.source !== id && e.target !== id)
  
  console.log('删除后的边:', JSON.parse(JSON.stringify(edges.value)))
}

//监听器
//节点修改监听
/*监听数组
watch(nodes, () => saveState({ nodes: nodes.value, edges:getEdges.value}),{ deep: true})

watch(getEdges, () => saveState({ nodes:nodes.value, edges:getEdges.value}), {deep: true})
*/
/*
watch(nodes, ()=> {
  console.log('nodes 变化',getNodes.value)
  saveState({ nodes: nodes.value,edges:edges.value})},
  {deep:true}
)
watch(edges, ()=> {
  console.log('edges 变化',getEdges.value)
  saveState({ nodes: nodes.value,edges:edges.value})},
  {deep:true}
)
  */


function onNodesChange(changes) {
  changes.forEach(change => {
    if (change.type === 'dimensions' && change.dimensions) {
      // 如果这个节点的大小改变了，我们把宽高存进它的 style 里
      const node = nodes.value.find(n => n.id === change.id)
      if (node) {
        node.width = change.dimensions.width
        node.height = change.dimensions.height
      }
    }
  })
}

function onNodeClick(event) {
  if (store.pickingTargetFor) {
    if (event.node.id !== store.pickingTargetFor) {
      store.pickTargetNode(event.node.id)
    }
    return  // 拾取模式不切换选中
  }
  console.log('用户点击了节点:', event.node.id)
  store.selectedNodeId = event.node.id
  console.log('Pinia 当前的 selectedNodeId:', store.selectedNodeId)
}
function onPaneClick(){
  store.selectedNodeId = null
  store.selectedEdgeId = null
}

function getViewportCenterFlowPos() {
  
  const el = canvasRef.value
  if (!el) {
    // 兜底：容器还没挂载，用 dimensions 中心（不带偏移，可能略偏）
    const w = dimensions.value?.width ?? 0
    const h = dimensions.value?.height ?? 0
    return screenToFlowCoordinate({ x: w / 2, y: h / 2 })
  }
  const rect = el.getBoundingClientRect()
  console.log('rect:', rect.left, rect.top, rect.width, rect.height)

  // 方案 A：视口坐标（新版本）
  const posA = screenToFlowCoordinate({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  console.log('posA (加 left/top):', posA)

  // 方案 B：容器内坐标（老版本）
  const posB = screenToFlowCoordinate({ x: rect.width / 2, y: rect.height / 2 })
  console.log('posB (不加 left/top):', posB)
  // 视口坐标系下的容器中心
  const centerScreen = {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  }
  return posA
}

function spawnRewardNear(rewardNodeId, kind) {
  const src = store.findNodeById(rewardNodeId)
  const pos = src
    ? { x: src.position.x + 300, y: src.position.y + 40 }
    : null
  store.addNode(kind, pos)   // kind='three' → resolveNodeKind('three')
}

function onEdgeClick(event) {
  store.selectEdge(event.edge.id)
}

onMounted(() => {
  store.registerCenterProvider(getViewportCenterFlowPos)
})
onBeforeUnmount(() => {
  store.unregisterCenterProvider()
})

const { fitView } = useVueFlow()
function waitForNode(id, cb, tries = 40) {
  const found = getNodes.value?.some(n => n.id === id)
  if (found) return cb()
  if (tries <= 0) { console.warn('[focus] node never appeared', id); return }
  setTimeout(() => waitForNode(id, cb, tries - 1), 50)
}

watch(
  [() => store.activeCanvasId, () => store.pendingFocusNodeId],
  async ([cid, nid]) => {
    console.log('[focusWatch] canvasId =', cid, 'nodeId =', nid)
    if (!nid) return
    await nextTick()
    waitForNode(nid, () => {
      console.log('[focusWatch] fitView to', nid)
      fitView({ nodes: [nid], duration: 300, padding: 0.3 })
      store.pendingFocusNodeId = null
    })
  }
)


const KEYMAP = {
  undo: { key: 'z', shift: false },
  redo: { key: 'z', shift: true },
  redoAlt: { key: 'y', shift: false }
}

function onKeydown(e) {
  const tag = e.target?.tagName
  if (tag === 'TEXTAREA' || tag === 'INPUT' || e.target?.isContentEditable) return
  const ctrl = e.ctrlKey || e.metaKey
  if (!ctrl) return
  if (e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) store.redo()
    else store.undo()
  } else if (e.key.toLowerCase() === 'y') {
    e.preventDefault()
    store.redo()
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<!--类样式-->
<style>
html,body{
  margin: 0;
  padding: 0;
  width:100%;
  height: 100%;
  overflow: hidden;
  background-color: brown;
}
/*画布容器样式*/
#app {
  width: 100%;
  height: 100%;
}

.app-root {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}
.toolbar{
  height: 48px;
  flex-shrink:0;
  background: #e0e0e0;
  width: 100%;
}

.canvas-area {
  flex: 1; 
  min-width: 0;
  position: relative;
  background-color: #f5f5f5; /* 浅灰白底 */
}

.vue-flow {
   width: 100%; height: 100%; 
   }

.jump-float-bar {
  position: absolute;
  right: 16px;
  bottom: 16px;
  z-index: 20;
  pointer-events: none;
}
.jump-back-btn {
  pointer-events: auto;
  background: #1f5f8b;
  color: #fff;
  border: 1px solid #2d7fb8;
  border-radius: 6px;
  padding: 8px 14px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0,0,0,.4);
}
.jump-back-btn:hover { background: #2d7fb8; }

.picking-target { cursor: crosshair; }
</style>