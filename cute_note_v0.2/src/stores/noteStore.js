import { defineStore } from "pinia";
import { ref,watch,computed,nextTick } from 'vue'
import { NODE_TYPE_TASK, NODE_TYPE_TEXT,NODE_TYPE_TABLE } from '../data/nodeType.js'
import { loadState, saveState } from '../data/storage.js'
import { resolveNodeKind } from '../data/nodeRegistry.js'
import { useUiStateModule } from './modules/uiState.js'
import { useEdgeOps } from './modules/edgeOps.js'
import { useHistoryOps } from './modules/historyOps.js'
import { useSnapOps } from './modules/snapOps.js'
import { useFrameOps } from './modules/frameOps.js'

export const useNoteStore = defineStore('note', () => { 

    // 读取存档，但如果存档是旧版本（没有 canvases 属性），就视为无效
    let saved = loadState()
    if (saved && !saved.canvases) {
        console.warn('检测到旧版本存档，已自动丢弃并重置')
        saved = null
    }

    // 加上这三行：
    console.log('--- 页面初始化开始 ---')
    console.log('读到的存档内容是:', saved)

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

    //扁平化数据结构，依靠parent_id进行纵向存储及查找
    const items = ref(saved && saved.items ? saved.items : {
        'note_1': { id: 'note_1', type: 'note', title:'默认笔记', parentId: null},
        'group_1': { id: 'group_1', type: 'group', title: '默认组', parentId: 'note_1' },
        'section_1': { id: 'section_1', type: 'section', title: '默认小节', parentId: 'group_1', canvasId: 'canvas_1' },
        'section_2': { id: 'section_2', type: 'section', title: '第二小节', parentId: 'group_1', canvasId: 'canvas_2' }
    })

    //根节点列表（没有parentId的数据节点）
    const rootIds = ref(['note_1'])

    //画布数据（以canvasId隔离渲染）
    const canvases = ref(saved && saved.canvases ? saved.canvases : {
        'canvas_1':{
            nodes:[
                { id: 'node_1', type: NODE_TYPE_TEXT, position: { x: 100, y: 100 }, data: { content: "我是 1.1 小节的初始文本" } }
            ],
            edges:[]
        },
        'canvas_2': {
            nodes: [
                { id: 'node_2', type: NODE_TYPE_TASK, position: { x: 200, y: 200 }, data: { content: "我是 1.2 小节的任务", done: false } }
            ],
            edges: []
        }
    })

    // 给旧边补默认样式
    if (canvases.value) {
    Object.values(canvases.value).forEach(c => {
        (c.edges || []).forEach(e => {
        if (!e.type) e.type = 'default'
        if (!e.style) e.style = { stroke: '#888', strokeWidth: 2, strokeDasharray: '' }
        if (typeof e.animated !== 'boolean') e.animated = false
        })
    })
    }
    //当前激活状态存放
    //存放状态
    const activeSectionId = ref('section_1')
    const activeCanvasId = ref(items.value['section_1']?.canvasId || 'canvas_1')
    const score = ref(0)
    const selectedNodeId = ref(null)//当前选中节点
     //节点意图触发器
    const pendingAddNode = ref(null)//{token,type,parentId?}

    let _addToken = 0
    
    /** TopBar 调用：只发意图，不带坐标 */
    function requestAddNode(type = 'text', extra = {}) {
        _addToken += 1
        pendingAddNode.value = { token: _addToken, type, ...extra }
    }

    //加载数据
    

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
    //当前画布的节点，边（使用computed计算，使用get/set进行vueFlow双向绑定
    const nodes = computed({
        get:() => canvases.value[activeCanvasId.value]?.nodes || [],
        set:(val) => {
            if(canvases.value[activeCanvasId.value]){
                canvases.value[activeCanvasId.value].nodes = val
            }
        }
    })

    const edges = computed({
        get: () => canvases.value[activeCanvasId.value]?.edges || [],
        set: (val) => {
        if (canvases.value[activeCanvasId.value]) {
            canvases.value[activeCanvasId.value].edges = val
        }
        }
    })

    //节点删除/更新
    /*
    function addNode(type){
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

    function deleteNode(id) {
    console.log('--- 开始删除节点 ---', id)
    console.log('删除前的边:', JSON.parse(JSON.stringify(edges.value)))
    
    nodes.value = nodes.value.filter(n => n.id !== id)
    edges.value = edges.value.filter(e => e.source !== id && e.target !== id)
    
    console.log('删除后的边:', JSON.parse(JSON.stringify(edges.value)))
    }
    */
   /*
    //变化监听
    watch(nodes, ()=> {
        console.log('nodes 变化',nodes.value)
        saveState({ nodes: nodes.value,edges:edges.value})},
        {deep:true}
    )
    watch(edges, ()=> {
        console.log('edges 变化',edges.value)
        saveState({ nodes: nodes.value,edges:edges.value})},
        {deep:true}
    )
    */
    //修改状态
    function addScore(amount) {
        score.value += amount
    }
    /*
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
    */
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
            target: connection.target,
            ...defaultEdgeFields()
            })
        scheduleSave()
    }
    
    function updateNodeSize(id, size) {
        const node = nodes.value.find(n => n.id === id)
        if (node) {
        // 把宽高直接存在节点对象上，Vue Flow 下次渲染会读取它
        node.width = size.width
        node.height = size.height
        }
    }

    //文件树函数部分
    //小节切换
    function setActiveSection(id){
        const item = items.value[id]
        if (item && item.type === 'section'){
            // 切换前，先保存一下
            const cleanData = JSON.parse(JSON.stringify({ items: items.value, canvases: canvases.value }))
            saveState(cleanData)

            activeSectionId.value = id
            activeCanvasId.value = item.canvasId
        }
    }
    //操作方法
    //更新
    const justAddedNodeIds = ref(new Set())

    function addNode(kind = 'text', position = null) {
        if (!activeCanvasId.value) {
            const firstSection = Object.values(items.value).find(i => i.type === 'section')
            if (firstSection) setActiveSection(firstSection.id)
            else return null
        }
        if (!canvases.value[activeCanvasId.value]) {
            canvases.value[activeCanvasId.value] = { nodes: [], edges: [] }
        }

        const currentNodes = canvases.value[activeCanvasId.value].nodes
        const spec = resolveNodeKind(kind)

        const finalX = position ? position.x : 400
        const finalY = position ? position.y : 300

        const newNode = {
            id: `node_${crypto.randomUUID()}`,
            type: spec.type,
            position: { x: finalX, y: finalY },
            data: spec.defaults(),
            _justAdded: true,
            dragHandle: '.node-drag-handle'
        }
        if (spec.size) {
            newNode.width = spec.size.width
            newNode.height = spec.size.height
        }

        currentNodes.push(newNode)
        justAddedNodeIds.value.add(newNode.id)
        scheduleSave()
        return newNode
    }
    function consumeJustAdded(id) {
        if (justAddedNodeIds.value.has(id)) {
            justAddedNodeIds.value.delete(id)
            return true
        }
        return false
    }

    //删除
    function deleteNode(id){
        nodes.value = nodes.value.filter(n => n.id !== id)
        edges.value = edges.value.filter(e => e.source !== id && e.target !== id)
        scheduleSave()
    }
    //内容更新
    function updateNodeContent(id,content){
        const node = nodes.value.find(n => n.id === id)
        if (node) node.data.content = content
        scheduleSave()
    }
    //任务完成状态更新
    function toggleDone(id) {
        const node = nodes.value.find(n => n.id === id)
        if (node) node.data.done = !node.data.done
    }
    //通用更新函数
    function patchNodeData(id, patch) {
        const node = nodes.value.find(n => n.id === id)
        if (!node) return
        Object.assign(node.data, patch)
        scheduleSave()
    }

    //辅助渲染函数，将扁平数据转换为嵌套结构
    const treeData = computed(() =>{
        const buildTree = (parentId) => {
            return Object.values(items.value)
                .filter(item => item.parentId === parentId)
                .map(item => ({
                    ...item,
                    children:buildTree(item.id)
                }))
        }
        return buildTree(null)//根节点开始构建
    })

    //节增加
    function addTreeItem(type, parentId = null) {
        const newId = `${type}_${crypto.randomUUID()}`
        const newItem = {
            id: newId,
            type: type, // 'note' | 'group' | 'section'
            title: type === 'note' ? '新笔记' : type === 'group' ? '新组' : '新小节',
            parentId: parentId
        }
        
        // 如果是小节，给它分配一个全新的画布
        if (type === 'section') {
            const newCanvasId = `canvas_${crypto.randomUUID()}`
            newItem.canvasId = newCanvasId
            canvases.value[newCanvasId] = { nodes: [], edges: [] }
        }

        items.value[newId] = newItem
        // 如果是根节点，还要加入 rootIds（虽然我们现在的 computed 用 parentId 过滤，不一定要改 rootIds，但为了规范）
        if (parentId === null) {
            rootIds.value.push(newId)
        }
        scheduleSave()
    }
    
    //自动保存
    //  watch([items, canvases], () => {
    //     // JSON.parse(JSON.stringify(...)) 是前端剥离 Proxy 包装最简单粗暴的方法
    //     // 这样存进 localStorage 的就绝对是纯净的对象数据
    //         const cleanData = JSON.parse(JSON.stringify({ 
    //             items: items.value, 
    //             canvases: canvases.value 
    //         }))
    //         saveState(cleanData)
    //         console.log('保存成功', cleanData)
    //     }, { deep: true, immediate: false })

    //项重命名
    function updateItemTitle(id,newTitle){
        if(items.value[id]){
            items.value[id].title = newTitle
        }
        scheduleSave()
    }
    //删除项/组函数
    function deleteTreeItem(id){
        const item = items.value[id]
        if (!item) return

        //小节删除对应画布
        if(item.type === 'section' && item.canvasId){
            delete canvases.value[item.canvasId]
        }

        //递归删除所有子节点
        const deleteChildren = (parentId) => {
            Object.values(items.value).forEach(child => {
                if(child.parentId === parentId){
                    deleteChildren(child.id)//递归寻找子节点
                    if (child.type === 'section' && child.canvasId){
                        delete canvases.value[child.canvasId]
                    }
                    delete items.value[child.id] // 删除子节点本身
                }
            });
        }
        deleteChildren(id)
        // 最后删除自己
        delete items.value[id]
        scheduleSave()
    }

    // 全局确认弹窗状态
    const confirmDialog = ref({
        visible: false,
        title: '',
        message: '',
        onConfirm: null
    })

    // 触发确认弹窗的方法
    function showConfirm(title, message, onConfirm) {
        confirmDialog.value = { visible: true, title, message, onConfirm }
    }

    // 关闭确认弹窗的方法
    function closeConfirm() {
        confirmDialog.value.visible = false
    }

    //节点选择部分
    //查找
    const selectedNode = computed(() => {
        if(!selectedNodeId.value) return null
        return nodes.value.find(n => n.id === selectedNodeId.value) || null
    })
    function updateSelectedNodeData(key, value){
        if(selectedNode.value){
            selectedNode.value.data[key] = value
        }
    }

    let _centerProvider = null
    function registerCenterProvider(fn) { _centerProvider = fn }
    function unregisterCenterProvider() { _centerProvider = null }

    function addNodeAtViewportCenter(type) {
        const pos = _centerProvider ? _centerProvider() : null
        return addNode(type, pos)   // 传进修好的 addNode
    }

    function importState({ items: newItems, canvases: newCanvases }) {
        items.value = newItems
        canvases.value = newCanvases

        // 重置激活状态到第一个小节，避免指向已删除的 canvasId
        const firstSection = Object.values(newItems).find(i => i.type === 'section')
        if (firstSection) {
            activeSectionId.value = firstSection.id
            activeCanvasId.value = firstSection.canvasId
        } else {
            activeSectionId.value = null
            activeCanvasId.value = null
        }
        selectedNodeId.value = null

        // 立即落盘（你原有的 watch 也会触发，这里显式存一次保证及时）
        const clean = JSON.parse(JSON.stringify({ items: items.value, canvases: canvases.value }))
        saveState(clean)
    }
    function findNodeById(id) {
        return nodes.value.find(n => n.id === id)
    }

    // 新增：行列变更（扩增补空串，缩减裁剪）
    function resizeTable(id, { rows, cols }) {
        const node = nodes.value.find(n => n.id === id)
        if (!node || node.type !== NODE_TYPE_TABLE) return
        const old = node.data.cells || []
        const next = Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => old[r]?.[c] ?? '')
        )
        node.data.rows = rows
        node.data.cols = cols
        node.data.cells = next
        scheduleSave()
    }

    // 新增：单元格编辑
    function updateTableCell(id, r, c, value) {
        const node = nodes.value.find(n => n.id === id)
        if (!node || node.type !== NODE_TYPE_TABLE) return
        if (!node.data.cells?.[r]) return
        node.data.cells[r][c] = value
        scheduleSave()
    }

    const jumpReturn = ref(null) // { sectionId, canvasId, nodeId? }
    const pendingFocusNodeId = ref(null)

    function jumpTo(target, fromNodeId = null) {
        if (!target?.sectionId) return
        const sec = items.value[target.sectionId]
        if (!sec || sec.type !== 'section') return

        jumpReturn.value = {
            sectionId: activeSectionId.value,
            canvasId: activeCanvasId.value,
            nodeId: fromNodeId || selectedNodeId.value   // 优先用超链接节点自身 id
        }
        if (sec.canvasId !== activeCanvasId.value) {
            setActiveSection(target.sectionId)
        }
        pendingFocusNodeId.value = null
        nextTick(() => { pendingFocusNodeId.value = target.nodeId || null })
    }

    function jumpBack() {
        const r = jumpReturn.value
        if (!r) return
        setActiveSection(r.sectionId)
        jumpReturn.value = null
        pendingFocusNodeId.value = null
        nextTick(() => { pendingFocusNodeId.value = r.nodeId || null })
    }

    const pickingTargetFor = ref(null) // 超链接节点 id，拾取模式中
    function startPickTargetNode(linkNodeId) { pickingTargetFor.value = linkNodeId }
    function cancelPickTargetNode() { pickingTargetFor.value = null }
    function pickTargetNode(targetNodeId) {
        const linkId = pickingTargetFor.value
        if (!linkId) return
        const link = nodes.value.find(n => n.id === linkId)
        if (!link) return
        link.data.target = {
            type: 'node',
            sectionId: activeSectionId.value,
            canvasId: activeCanvasId.value,
            nodeId: targetNodeId
        }
        pickingTargetFor.value = null
    }

    const edgeOps = useEdgeOps({
        edges,                       // computed ref，get/set 都有
        selectedNodeId              // 你现有的 ref
    })
    const {
        selectedEdgeId, selectedEdge,
        selectEdge, clearEdgeSelection,
        patchEdge, deleteEdge,
        ensureAllEdgeDefaults, defaultEdgeFields
    } = edgeOps
    const snapOps = useSnapOps()
    const { snapEnabled, setSnapEnabled } = snapOps
    const frameOps = useFrameOps({
        canvases,
        activeCanvasId,
        selectedNodeId,
        selectedEdgeId
    })
    const {
        selectedFrameId, selectedFrame,
        frameMode, toggleFrameMode, setFrameMode,
        selectFrame, clearFrameSelection
    } = frameOps

    ensureAllEdgeDefaults(canvases.value)
    // 1. items / canvases / nodes / edges 等基础 ref、computed 先定义
    // 2. edgeOps 定义（它依赖 edges、selectedNodeId）
    // 3. history 定义，必须在任何使用 history 的代码之前
    const history = useHistoryOps({
    items,
    canvases,
    onRestore: () => { /* 清瞬态、重设 active */ }
    })

    // 4. 初始化基线
    history.initBaseline()

    // 5. 保存 watch（内部才调 history.pushSnapshotNow）
    let saveTimer = null
    function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
        saveTimer = null
        history.pushSnapshotNow()
        const cleanData = JSON.parse(JSON.stringify({ items: items.value, canvases: canvases.value }))
        saveState(cleanData)
    }, 300)
    }
    watch([items, canvases], scheduleSave, { deep: true })

    function triggerSave() { scheduleSave() }
    //暴露以提供访问
    return { 
        items,rootIds,canvases,treeData,
        score, 
        nodes, edges,
        activeSectionId,activeCanvasId,
        setActiveSection,
        addScore,
        addNode,deleteNode,updateNodeContent,toggleDone,
        onConnect,
        updateNodeSize,
        addTreeItem,deleteTreeItem,updateItemTitle,
        confirmDialog, showConfirm, closeConfirm,
        selectedNodeId, selectedNode, updateSelectedNodeData,
        registerCenterProvider,unregisterCenterProvider,addNodeAtViewportCenter,
        importState,
        patchNodeData,
        findNodeById,updateTableCell,resizeTable,
        jumpReturn,jumpTo,jumpBack,
        pickingTargetFor,startPickTargetNode,cancelPickTargetNode,pickTargetNode,
        pendingFocusNodeId,
        consumeJustAdded,
        selectedEdgeId, selectedEdge,
        selectEdge, clearEdgeSelection,
        patchEdge, deleteEdge,
        undo: history.undo,
        redo: history.redo,
        canUndo: history.canUndo,
        canRedo: history.canRedo,
        snapEnabled,setSnapEnabled,triggerSave,
        selectedFrameId, selectedFrame,
        frameMode, toggleFrameMode, setFrameMode,
        selectFrame, clearFrameSelection,
    }
})