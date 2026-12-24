// ctx = { canvases, items, activeCanvasId, activeSectionId }
function collectNodes(ctx, scope) {
  if (scope === 'canvas') {
    return ctx.canvases[ctx.activeCanvasId]?.nodes || []
  }
  // scope === 'note'：找当前 section 所属 note 下所有 section 的 canvas
  const sec = ctx.items[ctx.activeSectionId]
  if (!sec) return []
  // 向上找 note
  let cur = sec
  while (cur && cur.type !== 'note') cur = ctx.items[cur.parentId]
  if (!cur) return []
  const noteId = cur.id
  const canvasIds = Object.values(ctx.items)
    .filter(i => i.type === 'section' && isUnderNote(i, noteId, ctx.items))
    .map(i => i.canvasId)
  return canvasIds.flatMap(cid => ctx.canvases[cid]?.nodes || [])
}
function isUnderNote(item, noteId, items) {
  let cur = item
  while (cur) {
    if (cur.id === noteId) return true
    cur = items[cur.parentId]
  }
  return false
}

export const METRICS = {
  doneTasks: {
    label: '任务完成数',
    compute: (ctx, scope) =>
      collectNodes(ctx, scope).filter(n => n.type === 'taskNode' && n.data?.done).length
  },
  totalChars: {
    label: '总录入字数',
    compute: (ctx, scope) =>
      collectNodes(ctx, scope)
        .filter(n => typeof n.data?.content === 'string')
        .reduce((sum, n) => sum + n.data.content.length, 0)
  }
  // 以后加：charsPerMinute 等
}