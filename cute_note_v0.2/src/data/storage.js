//localstorege持久化存储函数
/*
存储逻辑和组件逻辑的分离，层的分离，以后的后端API从此处接入，
*/
//加载函数，从localStorage读取，JSON.parse
const KEY = 'cute-note-state'

export function loadState(){
    const raw = localStorage.getItem(KEY)
    if(!raw) {
        console.log('没有本地存档，使用默认数据')
        return null}
    try{
        const parsed = JSON.parse(raw)
        console.log('成功读取本地存档', parsed)
        return JSON.parse(raw)
    }catch{
        console.error('本地存档解析失败，已重置', err)
        return null
    }
}

//存储函数，JSON.stringify后写回，key使用固定字符串，如cute-note-state
export function saveState(state){
    try {
        localStorage.setItem(KEY, JSON.stringify(state))
    } catch (err) {
        console.error('❌ 保存失败！可能遇到了循环引用:', err)
    }
}

