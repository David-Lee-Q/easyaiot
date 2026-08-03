<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { marked } from 'marked'
import guideContent from '@/assets/guide-content.md?raw'
import { PageWrapper } from '@/components/Page'

const contentRef = ref<HTMLElement>()
const navItems = ref<NavItem[]>([])
const activeId = ref('')

interface NavItem {
  id: string
  level: number
  text: string
  children: NavItem[]
}

function fixPaths(html: string): string {
  return html
    .replace(/src="\.\/\.image\//g, 'src="/.image/')
    .replace(/src="\.image\//g, 'src="/.image/')
}

function fixLinks(html: string): string {
  return html
    .replace(/href="\.\/README_zh\.md"/g, 'href="https://gitee.com/volara/easyaiot/blob/master/README_zh.md" target="_blank"')
    .replace(/href="\.\/README\.md"/g, 'href="https://gitee.com/volara/easyaiot/blob/master/README.md" target="_blank"')
    .replace(/href="\.\/README_zh_tw\.md"/g, 'href="https://gitee.com/volara/easyaiot/blob/master/README_zh_tw.md" target="_blank"')
    .replace(/href="\.\/README_ru\.md"/g, 'href="https://gitee.com/volara/easyaiot/blob/master/README_ru.md" target="_blank"')
    .replace(/href="\.\/README_fr\.md"/g, 'href="https://gitee.com/volara/easyaiot/blob/master/README_fr.md" target="_blank"')
    .replace(/href="\.\/README_ko\.md"/g, 'href="https://gitee.com/volara/easyaiot/blob/master/README_ko.md" target="_blank"')
}

const htmlContent = computed(() => {
  let html = marked.parse(guideContent) as string
  html = fixPaths(html)
  html = fixLinks(html)
  return html
})

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function buildNavigation() {
  const el = contentRef.value
  if (!el) return
  const headings = el.querySelectorAll('h1, h2, h3')
  const tree: NavItem[] = []
  const stack: NavItem[] = []

  headings.forEach((h) => {
    const level = Number(h.tagName.charAt(1))
    if (!h.id) {
      h.id = slugify(h.textContent || '') || `heading-${Math.random().toString(36).slice(2, 8)}`
    }
    const item: NavItem = {
      id: h.id,
      level,
      text: h.textContent || '',
      children: [],
    }

    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop()
    }

    if (stack.length === 0) {
      if (level === 1) {
        tree.push(item)
        stack.push(item)
      }
    } else {
      stack[stack.length - 1].children.push(item)
      stack.push(item)
    }
  })

  navItems.value = tree
}

let observer: IntersectionObserver | null = null

function setupObserver() {
  const el = contentRef.value
  if (!el) return

  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting)
      if (visible.length > 0) {
        activeId.value = visible[0].target.id
      }
    },
    { rootMargin: '-80px 0px -60% 0px', threshold: 0 },
  )

  el.querySelectorAll('h1[id], h2[id], h3[id]').forEach((h) => {
    observer!.observe(h)
  })
}

function scrollTo(id: string) {
  activeId.value = id
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' })
  }
}

function handleClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (target.tagName === 'A') {
    const href = target.getAttribute('href')
    if (href && href.startsWith('#')) {
      e.preventDefault()
      scrollTo(href.replace('#', ''))
    }
  }
}

onMounted(async () => {
  await nextTick()
  buildNavigation()
  setupObserver()
})

onUnmounted(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <PageWrapper title="操作指南">
    <div class="guide-layout">
      <aside class="guide-nav" v-show="navItems.length > 0">
        <div class="guide-nav-title">目录</div>
        <nav class="guide-nav-tree">
          <template v-for="item in navItems" :key="item.id">
            <a
              class="guide-nav-item"
              :class="{ active: activeId === item.id }"
              :style="{ paddingLeft: 16 + 'px' }"
              @click.prevent="scrollTo(item.id)"
            >
              {{ item.text }}
            </a>
            <template v-if="item.children.length">
              <a
                v-for="child in item.children"
                :key="child.id"
                class="guide-nav-item guide-nav-child"
                :class="{ active: activeId === child.id }"
                @click.prevent="scrollTo(child.id)"
              >
                {{ child.text }}
              </a>
            </template>
          </template>
        </nav>
      </aside>
      <div
        ref="contentRef"
        class="guide-content markdown-body"
        v-html="htmlContent"
        @click="handleClick"
      />
    </div>
  </PageWrapper>
</template>

<style lang="less">
.guide-layout {
  display: flex;
  gap: 0;
}

.guide-nav {
  width: 220px;
  flex-shrink: 0;
  position: sticky;
  top: 16px;
  align-self: flex-start;
  max-height: calc(100vh - 140px);
  overflow-y: auto;
  padding: 0 16px 16px 0;
  border-right: 1px solid #e5e7eb;
  margin-right: 24px;
}

.guide-nav-title {
  font-size: 13px;
  font-weight: 600;
  color: #999;
  padding: 8px 0 12px 16px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.guide-nav-tree {
  display: flex;
  flex-direction: column;
}

.guide-nav-item {
  display: block;
  padding: 6px 16px;
  font-size: 13px;
  line-height: 1.5;
  color: #666;
  text-decoration: none;
  border-left: 2px solid transparent;
  cursor: pointer;
  transition: all 0.15s;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: #1677ff;
    background: rgba(22, 119, 255, 0.04);
  }

  &.active {
    color: #1677ff;
    font-weight: 600;
    border-left-color: #1677ff;
    background: rgba(22, 119, 255, 0.06);
  }
}

.guide-nav-child {
  padding-left: 32px;
  font-size: 12px;
}

.guide-content.markdown-body {
  flex: 1;
  min-width: 0;
  max-width: 1000px;
  padding: 0 32px 24px 24px;
  color: #24292f;
  font-size: 15px;
  line-height: 1.8;

  h1 {
    font-size: 28px;
    font-weight: 700;
    margin: 0 0 16px;
    padding-bottom: 8px;
    border-bottom: 2px solid #e5e7eb;
  }

  h2 {
    font-size: 22px;
    font-weight: 600;
    margin: 32px 0 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid #e5e7eb;
  }

  h3 {
    font-size: 18px;
    font-weight: 600;
    margin: 24px 0 10px;
  }

  h4 {
    font-size: 16px;
    font-weight: 600;
    margin: 20px 0 8px;
  }

  p {
    margin: 8px 0 12px;
  }

  ul, ol {
    padding-left: 24px;
    margin: 8px 0 12px;
  }

  li {
    margin: 4px 0;
  }

  strong, b {
    font-weight: 600;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 16px 0;
    display: block;
    overflow-x: auto;

    th, td {
      padding: 10px 14px;
      border: 1px solid #d0d7de;
      text-align: left;
    }

    th {
      background: #f6f8fa;
      font-weight: 600;
    }

    td {
      background: #fff;
    }
  }

  img {
    max-width: 100%;
    height: auto;
    border-radius: 6px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
    margin: 8px 0;
  }

  a {
    color: #1677ff;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  code {
    background: #f5f5f5;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13px;
    font-family: 'SF Mono', 'Fira Code', monospace;
  }

  pre {
    background: #1e1e1e;
    color: #d4d4d4;
    padding: 16px;
    border-radius: 6px;
    overflow-x: auto;
    margin: 12px 0;

    code {
      background: none;
      padding: 0;
      color: inherit;
    }
  }

  blockquote {
    border-left: 4px solid #1677ff;
    padding: 8px 16px;
    margin: 12px 0;
    background: #f0f6ff;
    color: #555;

    p {
      margin: 4px 0;
    }
  }

  hr {
    border: none;
    border-top: 1px solid #e5e7eb;
    margin: 24px 0;
  }
}
</style>
