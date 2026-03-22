# PDF 与 Word 功能扩展说明

## 当前功能状态

| 功能 | PDF | Word |
|------|-----|------|
| 预览技术 | ✅ pdfjs-dist | ✅ mammoth |
| 内容编辑 | ❌ 不可编辑 | ✅ 可编辑 |
| 多页展示 | ✅ 原生多页 | ❌ 单页长内容 |
| 印章盖章 | ✅ 跨页支持 | ✅ 单页 |
| 导出PDF | ✅ 支持 | ✅ 支持 |

---

## 一、PDF 编辑功能扩展

### 1.1 为什么PDF当前不可编辑？

**技术原因：**
1. **pdfjs-dist定位**：Mozilla官方的PDF渲染库，专注于精确显示，不提供编辑功能
2. **Canvas渲染**：PDF被渲染为Canvas图像，图像本身无法编辑
3. **项目需求**：本项目定位是"电子签章系统"，重点是签名盖章，不是PDF编辑器

**代码说明：**
```javascript
// PdfViewer.vue 当前实现
// PDF被渲染为Canvas，然后转换为Base64图片
const canvas = document.createElement('canvas')
await page.render({
  canvasContext: context,
  viewport: viewport
}).promise

// 转换为Base64图片（只读）
const base64Image = canvas.toDataURL('image/png')

// 显示方式：backgroundImage（完全只读）
backgroundImage: `url(${page.image})`
```

### 1.2 如何实现PDF编辑？

#### 方案A：添加文本编辑层（推荐）

**实现思路：**
在PDF Canvas之上叠加独立的文本编辑层，类似于现有的"印章层"。

**技术实现：**

```vue
<!-- PdfViewer.vue 修改示例 -->
<template>
  <div class="pdf-page" :key="'page-' + pageIndex">
    <!-- PDF 背景（只读） -->
    <div
      class="pdf-background"
      :style="{
        backgroundImage: `url(${page.image})`,
        backgroundSize: 'contain'
      }"
    ></div>

    <!-- 可编辑文本层 -->
    <div
      v-for="(text, index) in editableTexts.filter(t => t.page === pageIndex)"
      :key="'text-' + index"
      class="editable-text-item"
      :style="{
        left: text.x + 'px',
        top: text.y + 'px',
        width: text.width + 'px',
        height: text.height + 'px'
      }"
      @mousedown="startDragText($event, index)"
    >
      <textarea
        v-model="text.content"
        class="editable-textarea"
        @blur="updateText(index, $event)"
      ></textarea>
      <button class="text-delete" @click.stop="removeText(index)">×</button>
    </div>

    <!-- 印章层 -->
    <!-- 现有印章代码 -->
  </div>
</template>

<script setup>
// 添加可编辑文本状态
const editableTexts = ref([])

// 添加文本工具
const addText = (pageIndex) => {
  editableTexts.value.push({
    id: Date.now(),
    content: '点击编辑文本',
    x: 100,
    y: 100,
    width: 200,
    height: 40,
    page: pageIndex
  })
}

// 文本拖拽逻辑（类似印章）
const startDragText = (e, index) => {
  // 实现拖拽逻辑
}

// 导出时合并文本到PDF
const exportPdf = async () => {
  // 1. 先将editableTexts渲染到临时DOM
  // 2. html2canvas捕获整个页面（PDF+文本+印章）
  // 3. 导出PDF
}
</script>

<style scoped>
.editable-text-item {
  position: absolute;
  z-index: 10;
}

.editable-textarea {
  width: 100%;
  height: 100%;
  border: 2px dashed #4f46e5;
  background: rgba(255, 255, 255, 0.8);
  resize: both;
  padding: 8px;
  font-family: Arial, sans-serif;
}

.editable-textarea:focus {
  border-color: #4f46e5;
  outline: none;
  background: rgba(255, 255, 255, 0.95);
}
</style>
```

**实现步骤：**

1. **添加可编辑文本数据结构**
   ```javascript
   const editableTexts = ref([
     {
       id: 1,
       content: '合同编号：XXX',
       x: 100,
       y: 200,
       width: 200,
       height: 40,
       page: 0  // 所在页面
     }
   ])
   ```

2. **UI工具栏添加"添加文本"按钮**
   ```vue
   <button @click="addText(currentPage)">添加文本</button>
   ```

3. **实现文本拖拽**（复用印章的拖拽逻辑）
   ```javascript
   const startDragText = (e, index) => {
     // 类似印章的拖拽实现
   }
   ```

4. **导出时合并文本**
   ```javascript
   // 导出时使用html2canvas捕获整个页面
   const canvas = await html2canvas(pageElement, {
     scale: 2,
     backgroundColor: '#ffffff'
   })
   // PDF背景 + 可编辑文本 + 印章 都会被捕获
   ```

**优点：**
✅ 实现简单，复用现有代码
✅ 文本独立于PDF，不影响原文档
✅ 支持拖拽定位，类似印章

**缺点：**
❌ 只能添加新文本，不能修改原文档内容
❌ 文本位置是绝对定位，可能不精确

#### 方案B：使用pdf-lib修改PDF内容

**技术实现：**

```javascript
import { PDFDocument, rgb } from 'pdf-lib'

// 加载PDF文档
const modifyPdf = async (pdfFile) => {
  const arrayBuffer = await pdfFile.arrayBuffer()
  const pdfDoc = await PDFDocument.load(arrayBuffer)

  // 获取第一页
  const pages = pdfDoc.getPages()
  const firstPage = pages[0]

  // 添加文本
  firstPage.drawText('这是一段添加的文本', {
    x: 50,
    y: 500,
    size: 12,
    color: rgb(0, 0, 0),
  })

  // 保存修改后的PDF
  const pdfBytes = await pdfDoc.save()
  return pdfBytes
}
```

**优点：**
✅ 直接修改PDF内容
✅ 可以在任意位置添加文本
✅ 文本与PDF完美融合

**缺点：**
❌ 学习成本高（pdf-lib API较复杂）
❌ 不能删除或修改原文档文本
❌ 与现有html2canvas导出流程不兼容

#### 方案C：PDF → Word → 编辑 → 导出PDF

**实现思路：**

```javascript
// 1. 将PDF转换为可编辑格式
// 可以使用 mammoth 或其他库

// 2. 用户在Word查看器中编辑
// 复用现有的WordViewer.vue

// 3. 导出为PDF
// 复用现有的导出逻辑
```

**优点：**
✅ 复用现有Word编辑功能
✅ 支持富文本编辑
✅ 实现相对简单

**缺点：**
❌ PDF转Word格式转换可能不准确
❌ 复杂格式（表格、图表）可能丢失
❌ 需要额外的转换库

---

## 二、Word 实现PDF预览功能

### 2.1 当前Word预览实现

**技术栈：** mammoth（Word → HTML）

```javascript
// WordViewer.vue 当前实现
import mammoth from 'mammoth'

// Word → HTML
const result = await mammoth.convertToHtml({ arrayBuffer })

// 解析HTML段落
const tempDiv = document.createElement('div')
tempDiv.innerHTML = result.value

// 提取段落并显示
paragraphs.value = [...tempDiv.children].map(el => el.innerHTML)
```

### 2.2 为什么Word当前不能像PDF那样预览？

**技术原因：**
1. **mammoth局限性**：mammoth只负责将Word转换为HTML，不会生成PDF
2. **渲染方式不同**：
   - PDF：使用Canvas渲染图像，精确还原
   - Word：使用HTML渲染DOM，浏览器原生显示

### 2.3 如何让Word实现"PDF预览效果"？

#### 方案A：导出时使用PDF格式（推荐）

**实现思路：**
保持当前Word编辑功能，但默认导出为PDF格式，这样用户看到的就是PDF效果。

**技术实现：**

```javascript
// WordViewer.vue 修改
const exportPdf = async () => {
  saveAllEdits()

  const page = wordViewerRef.value.querySelector('.word-page')
  const canvas = await html2canvas(page, {
    scale: 2,
    backgroundColor: '#ffffff'
  })

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  })

  const imgData = canvas.toDataURL('image/png')
  const imgWidth = 210
  const imgHeight = (canvas.height * imgWidth) / canvas.width

  pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)
  pdf.save(`文档.pdf`)  // 保存为PDF

  alert('已导出为PDF格式')
}
```

**UI改进：**

```vue
<!-- 将PDF导出作为默认选项 -->
<template>
  <div class="export-options">
    <button class="export-btn primary" @click="exportPdf">
      <span>📕</span>
      <span>导出 PDF（推荐）</span>
    </button>
    <button class="export-btn secondary" @click="exportImage">
      <span>🖼️</span>
      <span>导出图片</span>
    </button>
  </div>
</template>

<style scoped>
.primary {
  background: #4f46e5;
  color: #fff;
  font-size: 16px;
  padding: 12px 16px;
}

.secondary {
  background: #f9fafb;
  color: #374151;
  border: 1px solid #e5e7eb;
}
</style>
```

**优点：**
✅ 实现简单，无需修改渲染逻辑
✅ 用户最终获得PDF文件，体验一致
✅ 保持Word编辑的灵活性

**缺点：**
❌ 编辑时仍显示为HTML，不是PDF格式

#### 方案B：Word → PDF → 预览

**实现思路：**
用户上传Word后，先转换为PDF，然后用pdfjs-dist预览。

**技术实现：**

```javascript
// FileUpload.vue 修改
import mammoth from 'mammoth'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import * as pdfjsLib from 'pdfjs-dist'

const handleWordFile = async (file) => {
  // 1. Word → HTML
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.convertToHtml({ arrayBuffer })

  // 2. HTML → DOM → Canvas
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = result.value
  document.body.appendChild(tempDiv)

  const canvas = await html2canvas(tempDiv, { scale: 2 })
  document.body.removeChild(tempDiv)

  // 3. Canvas → PDF
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const imgData = canvas.toDataURL('image/png')
  const imgWidth = 210
  const imgHeight = (canvas.height * imgWidth) / canvas.width

  pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)

  // 4. PDF → ArrayBuffer → PdfViewer
  const pdfBytes = pdf.output('arraybuffer')
  pdfFile.value = new File([pdfBytes], file.name.replace('.docx', '.pdf'), {
    type: 'application/pdf'
  })

  currentViewer.value = 'pdf'
}
```

**优点：**
✅ 使用PDF预览，显示效果一致
✅ 复用现有的PdfViewer组件

**缺点：**
❌ 无法编辑（PDF只读）
❌ 转换过程可能丢失格式
❌ 用户不能直接修改Word内容

#### 方案C：PDF预览 + 编辑层

**实现思路：**
使用pdfjs-dist显示Word转PDF后的内容，然后叠加编辑层（类似方案A中的PDF编辑）。

**优点：**
✅ PDF显示效果一致
✅ 可以通过编辑层添加内容
✅ 支持签字盖章

**缺点：**
❌ 实现复杂度最高
❌ 仍然不能修改原文档内容
❌ 需要维护两套逻辑（Word编辑 + PDF编辑）

---

## 三、推荐方案

### 3.1 PDF编辑：方案A（添加文本编辑层）

**推荐理由：**
1. **实现简单**：复用现有印章拖拽逻辑
2. **用户体验好**：拖拽添加文本，直观易用
3. **与项目定位匹配**：电子签章系统，重点是添加内容（签名、盖章、备注）

**实现优先级：高**

### 3.2 Word PDF预览：方案A（导出为PDF）

**推荐理由：**
1. **零成本实现**：只需调整UI和默认导出选项
2. **保持灵活性**：用户仍可编辑Word内容
3. **用户需求满足**：最终获得PDF文件，格式一致

**实现优先级：高**

---

## 四、技术选型对比总结

### PDF编辑方案对比

| 方案 | 实现难度 | 功能完整性 | 与现有代码兼容性 | 推荐指数 |
|------|---------|-----------|----------------|---------|
| 方案A：文本编辑层 | ⭐⭐ 简单 | ⭐⭐⭐ 中 | ⭐⭐⭐⭐⭐ 完美 | ⭐⭐⭐⭐⭐ |
| 方案B：pdf-lib | ⭐⭐⭐⭐ 复杂 | ⭐⭐⭐⭐ 高 | ⭐⭐ 低 | ⭐⭐⭐ |
| 方案C：PDF→Word→PDF | ⭐⭐⭐ 中等 | ⭐⭐⭐⭐ 高 | ⭐⭐⭐⭐ 高 | ⭐⭐⭐⭐ |

### Word PDF预览方案对比

| 方案 | 实现难度 | 功能完整性 | 编辑能力 | 推荐指数 |
|------|---------|-----------|---------|---------|
| 方案A：导出PDF | ⭐ 简单 | ⭐⭐⭐⭐⭐ 高 | ✅ 支持 | ⭐⭐⭐⭐⭐ |
| 方案B：Word→PDF→预览 | ⭐⭐⭐ 中等 | ⭐⭐⭐ 中 | ❌ 不支持 | ⭐⭐ |
| 方案C：PDF+编辑层 | ⭐⭐⭐⭐⭐ 非常复杂 | ⭐⭐⭐⭐ 高 | ⭐⭐ 中 | ⭐⭐⭐ |

---

## 五、快速实现指南

### 5.1 快速实现PDF文本编辑

**步骤1：** 在PdfViewer.vue中添加可编辑文本数据
```javascript
const editableTexts = ref([])
```

**步骤2：** 在模板中添加文本编辑层
```vue
<div
  v-for="(text, index) in editableTexts.filter(t => t.page === pageIndex)"
  class="editable-text-item"
>
  <textarea v-model="text.content"></textarea>
</div>
```

**步骤3：** 添加工具栏按钮
```vue
<button @click="addText(pageIndex)">添加文本</button>
```

**步骤4：** 实现文本拖拽（复用印章逻辑）

**预计开发时间：** 2-3小时

### 5.2 快速实现Word PDF导出

**步骤1：** 调整导出按钮顺序
```vue
<!-- PDF导出放在前面，设为推荐 -->
<button class="export-btn primary" @click="exportPdf">
  导出 PDF（推荐）
</button>
```

**步骤2：** 添加提示文案
```vue
<div class="tips">
  <p>💡 提示：编辑完成后导出为PDF，格式与PDF一致</p>
</div>
```

**预计开发时间：** 30分钟

---

## 六、总结

### 当前状态

| 功能 | 状态 |
|------|------|
| PDF可编辑 | ❌ 不可编辑（Canvas只读） |
| Word PDF预览 | ❌ 不支持（使用mammoth HTML预览） |

### 推荐实现

1. **PDF编辑**：添加文本编辑层（方案A）
   - 实现简单，2-3小时完成
   - 满足电子签章需求
   - 与现有代码完美集成

2. **Word PDF预览**：默认导出为PDF（方案A）
   - 零成本实现，30分钟完成
   - 保持Word编辑灵活性
   - 用户最终获得PDF文件

### 技术原则

- **保持简洁**：选择实现简单、维护成本低的方案
- **用户导向**：满足用户核心需求（编辑、盖章、导出）
- **渐进增强**：基于现有代码逐步扩展，避免推倒重来
