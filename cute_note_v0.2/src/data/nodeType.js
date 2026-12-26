//v0.2-261120第一版节点结构设计
//只说明节点应该长什么样，并且提供testNode，taskNode两个名字标签，而不创建任何节点。
//App.vue中的是真正的节点实例，是照着下方说明书造出来的两个具体对象，是真实的数据。
/*
//节点
node = {
  id: string,            // 唯一标识，如 'node_1'
  type: 'textNode' | 'taskNode', //节点类型
  position: { x: number, y: number },
  data: {
    content: string,     // textNode 的正文；taskNode 的任务描述
    // taskNode 额外：
    done?: boolean,      // 任务是否完成,仅task使用
  }
}

//边
edge = {
  id: string,
  source: string,          // 起点节点 id
  target: string,          // 终点节点 id
}
*/

//纪律是：判断类型时一律用常量，不写裸字符串。。也就是这个文件规定了一个变量存储了我们之后想要指向
//这个数据类型的字符串/标签名称，当我们在这个文件中更改对应的字符串时，所有引用它进行识别的程序都会对应修改

export const NODE_TYPE_TEXT = 'textNode'
export const NODE_TYPE_TASK = 'taskNode'
export const NODE_TYPE_TABLE = 'tableNode'
export const NODE_TYPE_IMAGE = 'imageNode'
export const NODE_TYPE_LINK = 'linkNode'
export const NODE_TYPE_THREE = 'threeNode'
export const NODE_TYPE_COUNTER = 'counterNode'
export const NODE_TYPE_REWARD = 'rewardNode'
export const NODE_TYPE_FRAME = 'frameNode'