import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

import Vue3UILibrary from 'vue3-ui-library'
import 'vue3-ui-library/dist/index.css'

// 配置 PDF.js worker
import * as pdfjsLib from 'pdfjs-dist'
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

const app = createApp(App)
const pinia = createPinia()
app.use(Vue3UILibrary)

app.use(pinia)
app.mount('#app')
