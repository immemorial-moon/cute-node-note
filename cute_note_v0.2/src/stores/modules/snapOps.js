import { ref, watch } from 'vue'

export function useSnapOps() {
  const snapEnabled = ref(localStorage.getItem('snapEnabled') !== 'false')
  watch(snapEnabled, v => localStorage.setItem('snapEnabled', String(v)))
  function setSnapEnabled(v) { snapEnabled.value = !!v }
  return { snapEnabled, setSnapEnabled }
}