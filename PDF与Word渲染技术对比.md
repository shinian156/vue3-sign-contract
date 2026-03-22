# PDF 与 Word 渲染技术对比

## 概述

本项目中，PDF和Word使用**完全不同的技术**来实现预览和编辑：

| 文件类型 | 预览技术 | 编辑技术 | 导出技术 |
|---------|---------|---------|---------|
| **PDF** | pdfjs-dist（Canvas渲染） | ❌ 不支持编辑 | html2canvas + jsPDF |
| **Word** | mammoth（HTML渲染） | ✅ 支持（contenteditable） | html2canvas + jsPDF |

---

## 一、PDF 预览技术（PdfViewer.vue）

### 使用的库
```javascript
import * as pdfjsLib from 'pdfjs-dist'
```

### 技术原理

#### 1. PDF 解析
```javascript
const loadPdf = async () => {
  // 读取PDF文件为ArrayBuffer
  const arrayBuffer = await pdfFile.value.arrayBuffer()
  
  // 使用pdfjs-dist加载PDF文档
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise
}
```

**关键点：**
- `pdfjsLib.getDocument()`：解析PDF文件，返回PDFDocumentProxy对象
- 使用 Web Worker 异步解析，避免阻塞主线程

#### 2. 页面渲染为Canvas
```javascript
for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
  // 获取每一页
  const page = await pdf.getPage(pageNum)
  
  // 设置视口（缩放比例）
  const viewport = page.getViewport({ scale: 1.5 })
  
  // 创建Canvas
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.height = viewport.height
  canvas.width = viewport.width
  
  // 将PDF页面渲染到Canvas上
  await page.render({
    canvasContext: context,
    viewport: viewport
  }).promise
}
```

**渲染流程：**
1. 获取PDF页面对象
2. 计算渲染视口（scale=1.5提高清晰度）
3. 创建Canvas元素
4. 将PDF页面绘制到Canvas上
5. 将Canvas转换为Base64图片

#### 3. 显示方式
```vue
<template>
  <div 
    v-for="(page, pageIndex) in pages" 
    :key="'page-' + pageIndex"
    class="pdf-page" 
    :style="{ 
      height: page.height + 'px',
      backgroundImage: `url(${page.image})`,  // 使用背景图显示
      backgroundSize: 'contain',
      backgroundRepeat: 'no-repeat'
    }"
  >
  </div>
</template>
```

**显示特点：**
- 每页独立的div容器
- 使用 `backgroundImage` 显示Base64图片
- 多页独立显示，便于分页操作

### 优缺点

**优点：**
✅ 渲染精确，与原PDF高度一致
✅ 支持复杂格式（图表、表格等）
✅ 多页独立显示，便于分页操作

**缺点：**
❌ 无法编辑内容（只读模式）
❌ Canvas渲染占用较多内存

---

## 二、Word 预览技术（WordViewer.vue）

### 使用的库
```javascript
import mammoth from 'mammoth'
```

### 技术原理

#### 1. Word 转 HTML
```javascript
const loadWord = async () => {
  // 读取Word文件为ArrayBuffer
  const arrayBuffer = await wordFile.value.arrayBuffer()
  
  // 使用mammoth将Word转换为HTML
  const result = await mammoth.convertToHtml({ arrayBuffer })
  // result.value 是HTML字符串
}
```

**关键点：**
- `mammoth.convertToHtml()`：将.docx转换为HTML格式
- 保留基本格式（粗体、斜体、标题层级）
- 不保留复杂排版（页面布局、精确位置等）

#### 2. 提取段落
```javascript
const loadWord = async () => {
  const arrayBuffer = await wordFile.value.arrayBuffer()
  const result = await mammoth.convertToHtml({ arrayBuffer })
  
  // 创建临时DOM容器解析HTML
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = result.value
  
  const elements = tempDiv.children
  const paraArray = []
  
  // 提取段落和标题
  for (let i = 0; i < elements.length; i++) {
    const element = elements[i]
    if (['P', 'H1', 'H2', 'H3'].includes(element.tagName)) {
      paraArray.push(element.innerHTML)
    }
  }
  
  paragraphs.value = paraArray
}
```

**提取流程：**
1. 创建临时div解析HTML字符串
2. 遍历所有子元素
3. 筛选出段落（`<p>`）和标题（`<h1>`, `<h2>`, `<h3>`）
4. 提取每个元素的HTML内容
5. 存储到响应式数组中

#### 3. 显示方式
```vue
<template>
  <div class="word-page">
    <!-- 可编辑段落 -->
    <div 
      v-for="(paragraph, index) in paragraphs" 
      :key="'para-' + index"
      class="editable-paragraph"
      contenteditable="true"  <!-- 关键：使元素可编辑 -->
      v-html="paragraph"
      @blur="updateParagraph(index, $event)"
    ></div>
  </div>
</template>
```

**显示特点：**
- 单页长内容布局
- 每个段落独立的div
- 使用 `contenteditable="true"` 实现可编辑
- 使用 `v-html` 动态渲染HTML内容

### 优缺点

**优点：**
✅ 可以直接编辑内容
✅ 轻量级，内存占用少
✅ 支持富文本编辑（粗体、斜体等）

**缺点：**
❌ 格式保留有限（复杂排版可能丢失）
❌ 单页显示，长文档需要滚动
❌ 页面布局与原Word可能有差异

---

## 三、技术对比总结

### 核心差异

| 对比项 | PDF（pdfjs-dist） | Word（mammoth） |
|--------|------------------|-----------------|
| **渲染方式** | Canvas绘制 | HTML渲染 |
| **输出格式** | Base64图片 | HTML字符串 |
| **页面结构** | 多页独立 | 单页长内容 |
| **编辑能力** | ❌ 不支持 | ✅ 支持 |
| **格式保真** | ⭐⭐⭐⭐⭐ 高 | ⭐⭐⭐ 中 |
| **性能** | 较重（Canvas） | 轻量（HTML） |
| **内存占用** | 高 | 低 |

### 适用场景

**pdfjs-dist 适合：**
- 需要精确还原原文档格式
- 复杂图表、表格、数学公式
- 只读查看场景
- 多页文档

**mammoth 适合：**
- 需要在线编辑文档内容
- 以文本为主的文档
- 需要轻量级快速预览
- 需要保留基本格式即可

---

## 四、技术架构对比图

### PDF 渲染流程
```
PDF文件 → ArrayBuffer → pdfjs-dist解析
    ↓
获取每页PDFPage对象 → 设置Viewport
    ↓
创建Canvas → 绘制PDF页面到Canvas
    ↓
Canvas转Base64 → 存储到pages数组
    ↓
v-for渲染 → backgroundImage显示图片
```

### Word 渲染流程
```
Word文件 → ArrayBuffer → mammoth转换
    ↓
HTML字符串 → 临时DOM容器解析
    ↓
提取段落和标题 → 存储到paragraphs数组
    ↓
v-for渲染 → v-html动态渲染HTML
    ↓
contenteditable → 实现可编辑
```

---

## 五、代码实现对比

### 文件读取
```javascript
// PDF 和 Word 都使用相同的方式读取文件
const arrayBuffer = await file.arrayBuffer()
```

### 解析阶段
```javascript
// PDF 使用 pdfjs-dist
const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

// Word 使用 mammoth
const result = await mammoth.convertToHtml({ arrayBuffer })
```

### 渲染阶段
```javascript
// PDF：渲染到Canvas
const canvas = document.createElement('canvas')
await page.render({ canvasContext: context, viewport: viewport }).promise

// Word：解析为HTML段落
const tempDiv = document.createElement('div')
tempDiv.innerHTML = result.value
```

### 显示阶段
```javascript
// PDF：使用背景图
backgroundImage: `url(${base64Image})`

// Word：使用v-html
v-html="paragraph"
contenteditable="true"
```

---

## 六、导出技术对比

虽然预览技术不同，但导出都使用相同的技术：

```javascript
// 1. html2canvas 将DOM截图为Canvas
const canvas = await html2canvas(page, { scale: 2 })

// 2. jsPDF 生成PDF文档
const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

// 3. 添加图像到PDF
pdf.addImage(imgData, 'PNG', 0, 0, width, height)
```

### 导出差异

| 对比项 | PDF | Word |
|--------|-----|------|
| **分页处理** | 原生多页，逐页导出 | 自动计算分页，裁剪长内容 |
| **内容来源** | Canvas图像 | HTML DOM截图 |
| **印章位置** | 支持跨页（每页独立） | 单页（印章在同一个容器） |

---

## 七、总结

### 关键要点

1. **PDF 预览**：
   - ✅ 使用 `pdfjs-dist`
   - ✅ Canvas渲染，格式精确
   - ❌ 不可编辑

2. **Word 预览**：
   - ✅ 使用 `mammoth`
   - ✅ HTML渲染，可编辑
   - ⚠️ 格式保真度有限

3. **导出**：
   - 两者都使用 `html2canvas` + `jsPDF`
   - 差异在于分页处理方式

### 为什么选择不同的技术？

- **PDF**：需要精确还原，不可编辑的场景 → 使用 pdfjs-dist（官方Mozilla库，渲染精确）
- **Word**：需要在线编辑的场景 → 使用 mammoth（转换HTML，支持contenteditable编辑）

### 技术选型建议

| 需求 | 推荐技术 |
|------|---------|
| 精确还原文档格式 | pdfjs-dist（PDF） |
| 在线编辑内容 | mammoth（Word） |
| 轻量级快速预览 | mammoth |
| 只读查看 | pdfjs-dist |

---

## 八、相关资源

- **pdfjs-dist 官方文档**：https://mozilla.github.io/pdf.js/
- **mammoth 官方文档**：https://github.com/mwilliamson/mammoth.js
- **html2canvas 官方文档**：https://html2canvas.hertzen.com/
- **jsPDF 官方文档**：https://github.com/parallax/jsPDF
