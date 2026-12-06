// 生成 cute_note_fileYYMMDD_HH:mm 格式
export function buildExportFileName(prefix = 'cute_note_file') {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const yy = String(d.getFullYear()).slice(-2)
  const mm = pad(d.getMonth() + 1)
  const dd = pad(d.getDate())
  const hh = pad(d.getHours())
  const min = pad(d.getMinutes())
  // 文件名里冒号在部分系统非法（Windows），用 - 更稳；想保留冒号也行，浏览器会转义
  return `${prefix}${yy}${mm}${dd}_${hh}-${min}.json`
}