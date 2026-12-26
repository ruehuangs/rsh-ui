<script setup lang="ts">
import { computed, ref } from 'vue'

type Status = '进行中' | '需关注' | '已完成'
interface Project {
  name: string
  owner: string
  status: Status
}
const statuses: Status[] = ['进行中', '需关注', '已完成']
const projects = ref<Project[]>([
  { name: '品牌官网重构', owner: '林知远', status: '进行中' },
  { name: '移动端体验优化', owner: '陈思远', status: '进行中' },
  { name: '年度用户研究', owner: '周雨', status: '需关注' },
  { name: '组件文档整理', owner: '王一鸣', status: '已完成' },
])
const tasks = ref([
  { name: '确认首页线框稿', done: true },
  { name: '整理用户访谈记录', done: false },
  { name: '同步表格组件规范', done: false },
])
const activity = ref(['周雨更新了年度用户研究', '王一鸣完成了组件文档整理'])
const query = ref('')
const filter = ref<Status | '全部'>('全部')
const visible = computed(() =>
  projects.value.filter(
    (project) =>
      (filter.value === '全部' || project.status === filter.value) &&
      project.name.includes(query.value.trim())
  )
)
const pending = computed(() => tasks.value.filter((task) => !task.done).length)
const dialog = ref<HTMLDialogElement>()
const name = ref('')
function showAttentionProjects() {
  query.value = ''
  filter.value = '需关注'
}
function openProjectForm() {
  name.value = ''
  dialog.value?.showModal()
}
function createProject() {
  const title = name.value.trim()
  if (!title) return
  projects.value.unshift({ name: title, owner: '我', status: '进行中' })
  activity.value.unshift(`你创建了「${title}」`)
  query.value = ''
  filter.value = '全部'
  dialog.value?.close()
}
</script>

<template>
  <div class="workspace rsh-style-line-art">
    <aside class="sidebar">
      <div class="brand"><span aria-hidden="true">R</span> rsh-ui</div>
      <nav aria-label="工作台导航">
        <a href="#projects">项目清单</a>
        <a href="#tasks">任务清单</a>
        <a href="#activity">最近动态</a>
      </nav>
    </aside>
    <main>
      <header>
        <div>
          <p class="context">设计系统 / 团队工作区</p>
          <h1>项目工作台</h1>
        </div>
        <button class="solid" @click="openProjectForm">＋ 新建项目</button>
      </header>
      <section class="metrics" aria-label="工作区概览">
        <div>
          <span>全部项目</span><strong>{{ projects.length }}</strong>
        </div>
        <div>
          <span>进行中</span
          ><strong>{{
            projects.filter((p) => p.status === '进行中').length
          }}</strong>
        </div>
        <div>
          <span>待办任务</span><strong>{{ pending }}</strong>
        </div>
      </section>
      <div class="columns">
        <div>
          <section id="projects" class="panel">
            <h2>项目清单</h2>
            <div class="filters">
              <label
                >项目名称<input
                  v-model="query"
                  type="search"
                  placeholder="搜索项目"
              /></label>
              <label
                >状态<select v-model="filter">
                  <option>全部</option>
                  <option v-for="status in statuses" :key="status">
                    {{ status }}
                  </option>
                </select></label
              >
            </div>
            <table aria-label="项目清单">
              <thead>
                <tr>
                  <th scope="col">项目</th>
                  <th scope="col">负责人</th>
                  <th scope="col">状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(project, index) in visible" :key="index">
                  <td>{{ project.name }}</td>
                  <td>{{ project.owner }}</td>
                  <td>
                    <span class="tag" :data-status="project.status">{{
                      project.status
                    }}</span>
                  </td>
                </tr>
                <tr v-if="!visible.length">
                  <td colspan="3">没有符合条件的项目</td>
                </tr>
              </tbody>
            </table>
          </section>
          <section id="tasks" class="panel">
            <h2>
              任务清单
              <small>{{ tasks.length - pending }} / {{ tasks.length }}</small>
            </h2>
            <label v-for="task in tasks" :key="task.name" class="task">
              <input
                v-model="task.done"
                type="checkbox"
                @change="
                  activity.unshift(
                    (task.done ? '已完成' : '重新打开') +
                      '「' +
                      task.name +
                      '」'
                  )
                "
              />
              <span>{{ task.name }}</span>
            </label>
          </section>
        </div>
        <aside>
          <section class="panel notice">
            <h2>待跟进项目</h2>
            <p>年度用户研究等待访谈记录。</p>
            <a href="#projects" @click="showAttentionProjects">查看项目 →</a>
          </section>
          <section id="activity" class="panel">
            <h2>最近动态</h2>
            <ul>
              <li v-for="(event, index) in activity.slice(0, 5)" :key="index">
                {{ event }}
              </li>
            </ul>
          </section>
        </aside>
      </div>
      <dialog ref="dialog" aria-labelledby="project-title">
        <form @submit.prevent="createProject">
          <h2 id="project-title">新建项目</h2>
          <label
            >项目名称<input v-model="name" required autofocus maxlength="80"
          /></label>
          <div class="actions">
            <button type="button" @click="dialog?.close()">取消</button>
            <button class="solid" :disabled="!name.trim()">创建项目</button>
          </div>
        </form>
      </dialog>
    </main>
  </div>
</template>

<style>
body {
  margin: 0;
}
</style>
<style scoped>
.workspace {
  --ink: #1c1f24;
  --text: #474c55;
  --muted: #5f6672;
  --border: #7c828b;
  --rule: #d3d6db;
  --accent: #2a56d6;
  display: grid;
  grid-template-columns: 176px minmax(0, 1fr);
  min-height: 100vh;
  color: var(--ink);
  background: #f7f7f5;
  font-family: var(
    --rsh-font-family,
    'Alibaba PuHuiTi 3.0',
    'PingFang SC',
    sans-serif
  );
  font-size: 14px;
}
.workspace * {
  box-sizing: border-box;
}
.sidebar {
  padding: 32px 20px;
  background: white;
  border-right: 1px solid var(--border);
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 20px;
  font-weight: 500;
}
.brand span {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 2px solid;
}
nav {
  display: grid;
  gap: 8px;
  margin-top: 40px;
}
a {
  color: var(--accent);
  text-underline-offset: 4px;
}
nav a {
  padding: 8px 0;
  color: var(--text);
}
main {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 32px clamp(16px, 4vw, 64px);
}
header,
.metrics,
.filters,
.actions {
  display: flex;
  gap: 16px;
}
header {
  align-items: center;
  justify-content: space-between;
  border-bottom: 2px solid var(--ink);
  padding-bottom: 24px;
}
h1,
h2 {
  margin: 0;
  font-weight: 500;
}
h1 {
  font-size: clamp(28px, 4vw, 44px);
}
h2 {
  font-size: 18px;
}
.context,
small {
  color: var(--muted);
  font-size: 13px;
}
.context {
  margin: 0 0 8px;
}
.metrics {
  gap: 0;
  margin: 24px 0;
  border: 1px solid var(--border);
  background: white;
}
.metrics div {
  flex: 1;
  padding: 16px 20px;
}
.metrics div + div {
  border-left: 1px solid var(--rule);
}
.metrics span {
  color: var(--muted);
}
.metrics strong {
  display: block;
  margin-top: 8px;
  font-size: 32px;
  font-variant-numeric: tabular-nums;
}
.columns {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(200px, 1fr);
  gap: 16px;
}
.panel,
dialog {
  background: white;
  border: 1px solid var(--border);
  border-radius: 2px;
  padding: 20px;
}
.panel + .panel {
  margin-top: 16px;
}
.filters {
  margin: 20px 0 16px;
  flex-wrap: wrap;
}
.filters label:first-child {
  flex: 1;
}
label {
  display: grid;
  gap: 4px;
  color: var(--text);
}
button,
input,
select {
  font: inherit;
  color: inherit;
}
button,
input:not([type='checkbox']),
select {
  height: 32px;
  padding: 0 12px;
  background: white;
  border: 1px solid var(--border);
  border-radius: 2px;
  transition:
    border-color 120ms ease-out,
    background-color 120ms ease-out,
    box-shadow 120ms ease-out;
}
input:not([type='checkbox']) {
  width: 100%;
  min-width: 0;
}
input::placeholder {
  color: #6b717b;
}
button {
  cursor: pointer;
  font-weight: 500;
}
button:hover {
  background: #f1f2f4;
  border-color: var(--ink);
}
button:active {
  box-shadow: inset 0 0 0 1px currentColor;
}
button.solid {
  background: var(--ink);
  border-color: var(--ink);
  color: white;
}
button.solid:hover {
  background: var(--text);
}
button.solid:active {
  background: black;
  box-shadow: inset 0 0 0 2px white;
}
button.solid:disabled {
  background: transparent;
  border: 1px dashed #a9aeb6;
  color: #a9aeb6;
  cursor: default;
  box-shadow: none;
}
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
input:not([type='checkbox']):focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
}
table {
  border: 1px solid var(--border);
  border-collapse: collapse;
  width: 100%;
  text-align: left;
}
th,
td {
  padding: 12px;
  border-bottom: 1px solid var(--rule);
  overflow-wrap: anywhere;
}
th {
  font-weight: 500;
  border-bottom-color: var(--ink);
}
.tag {
  display: inline-block;
  white-space: nowrap;
  padding: 2px 6px;
  border: 1px solid;
  border-radius: 2px;
  color: var(--accent);
  font-size: 12px;
}
.tag[data-status='需关注'] {
  color: #965600;
}
.tag[data-status='已完成'] {
  color: #1a7340;
}
.task {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  cursor: pointer;
}
.task + .task,
li + li {
  border-top: 1px solid var(--rule);
}
.task input {
  appearance: none;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  margin: 0;
  border: 1px solid var(--border);
  border-radius: 2px;
}
.task input:checked {
  border-color: var(--accent);
}
.task input:checked::after {
  content: '';
  width: 4px;
  height: 8px;
  border: solid var(--accent);
  border-width: 0 2px 2px 0;
  transform: translateY(-1px) rotate(45deg);
}
.task input:checked + span {
  color: var(--muted);
  text-decoration: line-through;
}
.notice {
  border-left: 2px solid #965600;
}
.notice p,
li {
  color: var(--text);
  line-height: 1.6;
}
ul {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}
li {
  padding: 12px 0;
  overflow-wrap: anywhere;
}
dialog {
  color: var(--ink);
  width: min(380px, 90vw);
}
dialog::backdrop {
  background: rgba(28, 31, 36, 0.4);
}
dialog form {
  display: grid;
  gap: 20px;
}
.actions {
  justify-content: end;
  gap: 8px;
}
@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 1fr;
  }
  .sidebar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border: none;
    border-bottom: 1px solid var(--border);
  }
  nav {
    display: flex;
    margin: 0;
    gap: 12px;
  }
}
@media (max-width: 660px) {
  .columns {
    grid-template-columns: 1fr;
  }
  .metrics div,
  .panel {
    padding: 12px;
  }
  th,
  td {
    padding: 8px;
  }
  nav a {
    font-size: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  button,
  input,
  select {
    transition: none;
  }
}
</style>
