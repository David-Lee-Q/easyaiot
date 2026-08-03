<template>
  <div class="node-wrapper">
    <div class="node-tab">
      <Tabs
        class="node-tabs-bar"
        :activeKey="state.activeKey"
        :animated="{ inkBar: true, tabPane: false }"
        :tabBarGutter="40"
        @tabClick="handleTabClick"
      >
        <TabPane key="1" :tab="NODE_PAGE.clusterOverview" />
        <TabPane key="2" :tab="NODE_PAGE.nodeInventory" />
        <TabPane key="3" :tab="NODE_PAGE.clusterEnvAgent" />
        <TabPane key="4" :tab="NODE_PAGE.clusterEnvStorage" />
        <TabPane key="5" :tab="NODE_PAGE.clusterEnvMedia" />
        <TabPane key="10" :tab="NODE_PAGE.clusterEnvMqtt" />
        <TabPane key="6" :tab="NODE_PAGE.clusterEnvFfmpeg" />
        <TabPane key="7" :tab="NODE_PAGE.clusterEnvVideo" />
        <TabPane key="8" :tab="NODE_PAGE.clusterEnvAi" />
        <TabPane key="9" :tab="NODE_PAGE.clusterEnvLlm" />
        <TabPane v-if="showTransformTab" key="11" :tab="NODE_PAGE.clusterEnvTransform" />
      </Tabs>

      <div class="node-tab-content">
        <component
          :is="TAB_COMPONENTS['1']"
          v-if="tabMounted['1']"
          v-show="state.activeKey === '1'"
        />
        <component
          :is="TAB_COMPONENTS['2']"
          v-if="tabMounted['2']"
          v-show="state.activeKey === '2'"
        />
        <component
          :is="TAB_COMPONENTS['3']"
          v-if="tabMounted['3']"
          v-show="state.activeKey === '3'"
          :initial-node-id="selectedNodeId"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['4']"
          v-if="tabMounted['4']"
          v-show="state.activeKey === '4'"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['5']"
          v-if="tabMounted['5']"
          v-show="state.activeKey === '5'"
          :initial-node-id="selectedNodeId"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['10']"
          v-if="tabMounted['10']"
          v-show="state.activeKey === '10'"
          :initial-node-id="selectedNodeId"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['6']"
          v-if="tabMounted['6']"
          v-show="state.activeKey === '6'"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['7']"
          v-if="tabMounted['7']"
          v-show="state.activeKey === '7'"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['8']"
          v-if="tabMounted['8']"
          v-show="state.activeKey === '8'"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['9']"
          v-if="tabMounted['9']"
          v-show="state.activeKey === '9'"
          :initial-node-ids="selectedNodeIds"
        />
        <component
          :is="TAB_COMPONENTS['11']"
          v-if="tabMounted['11']"
          v-show="state.activeKey === '11'"
          :initial-node-ids="selectedNodeIds"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { defineAsyncComponent, onMounted, reactive, ref, watch, type Component } from 'vue';
import { useRoute } from 'vue-router';
import { TabPane, Tabs } from 'ant-design-vue';
import { isTransformEnabled } from '@/utils/deployProfile';
import { NODE_PAGE, resolveLegacyWorkloadTab } from './utils/constants';
import { useNodePageTabRequest } from './utils/useNodePageTab';

defineOptions({ name: 'ComputeNodeIndex' });

const TAB_COMPONENTS: Record<string, Component> = {
  '1': defineAsyncComponent(() => import('./components/ClusterDashboard/index.vue')),
  '2': defineAsyncComponent(() => import('./components/NodeManage/index.vue')),
  '3': defineAsyncComponent(() => import('./components/AgentEnvBatch/index.vue')),
  '4': defineAsyncComponent(() => import('./components/StorageEnvBatch/index.vue')),
  '5': defineAsyncComponent(() => import('./components/MediaEnvBatch/index.vue')),
  '10': defineAsyncComponent(() => import('./components/MqttEnvBatch/index.vue')),
  '6': defineAsyncComponent(() => import('./components/FfmpegEnvTab/index.vue')),
  '7': defineAsyncComponent(() => import('./components/VideoWorkloadInit/index.vue')),
  '8': defineAsyncComponent(() => import('./components/AiWorkloadInit/index.vue')),
  '9': defineAsyncComponent(() => import('./components/LlmDeployInit/index.vue')),
  '11': defineAsyncComponent(() => import('./components/TransformWorkloadInit/index.vue')),
};

const showTransformTab = isTransformEnabled();
const NODE_TAB_KEYS = (showTransformTab
  ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
  : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']) as const;

const route = useRoute();
const tabRequest = useNodePageTabRequest();

function resolveRouteTab(): string {
  const raw = String(route.query.tab || '1');
  if (!showTransformTab && raw === '11') {
    return '1';
  }
  if (raw === '3' && route.query.bundle) {
    const mapped = resolveLegacyWorkloadTab(String(route.query.bundle));
    if (!showTransformTab && mapped === '11') {
      return '1';
    }
    return mapped;
  }
  return raw;
}

function parseRouteNodeIds(): number[] | undefined {
  const raw = String(route.query.nodeIds || '');
  if (!raw) return undefined;
  const ids = raw
    .split(',')
    .map((item) => Number(item.trim()))
    .filter((id) => Number.isFinite(id) && id > 0);
  return ids.length ? ids : undefined;
}

function parseRouteNodeId(): number | undefined {
  const id = Number(route.query.nodeId);
  return Number.isFinite(id) && id > 0 ? id : undefined;
}

function createTabMounted(initialKey: string): Record<string, boolean> {
  const mounted: Record<string, boolean> = {};
  NODE_TAB_KEYS.forEach((key) => {
    mounted[key] = key === initialKey;
  });
  return mounted;
}

function ensureTabMounted(tabKey: string) {
  if (tabKey in tabMounted) tabMounted[tabKey] = true;
}

const state = reactive({
  activeKey: resolveRouteTab(),
});

const tabMounted = reactive(createTabMounted(state.activeKey));
const selectedNodeIds = ref<number[]>([]);
const selectedNodeId = ref<number | undefined>();

function applyNodeSelection(nodeIds?: number[], nodeId?: number) {
  if (nodeIds?.length) {
    selectedNodeIds.value = [...nodeIds];
    selectedNodeId.value = nodeIds.length === 1 ? nodeIds[0] : nodeId;
    return;
  }
  if (nodeId) {
    selectedNodeId.value = nodeId;
    selectedNodeIds.value = [nodeId];
    return;
  }
  selectedNodeIds.value = [];
  selectedNodeId.value = undefined;
}

function applyFromRouteQuery() {
  if (!route.query.tab && !route.query.bundle && !route.query.nodeId && !route.query.nodeIds) return;
  state.activeKey = resolveRouteTab();
  ensureTabMounted(state.activeKey);
  const routeIds = parseRouteNodeIds();
  const routeId = parseRouteNodeId();
  if (routeIds?.length || routeId) {
    applyNodeSelection(routeIds, routeId);
  }
}

function handleTabClick(activeKey: string) {
  state.activeKey = activeKey;
  ensureTabMounted(activeKey);
}

watch(
  () => [route.query.tab, route.query.bundle, route.query.nodeId, route.query.nodeIds] as const,
  () => applyFromRouteQuery(),
);

watch(
  () => state.activeKey,
  (tabKey) => {
    ensureTabMounted(tabKey);
  },
);

watch(tabRequest, (req) => {
  if (!req) return;
  state.activeKey = req.tab;
  ensureTabMounted(req.tab);
  if (req.nodeIds?.length || req.nodeId) {
    applyNodeSelection(req.nodeIds, req.nodeId);
  }
});

onMounted(() => {
  applyFromRouteQuery();
});
</script>

<style lang="less" scoped>
@import './utils/theme.less';

.node-wrapper {
  min-height: 100%;
  background: @node-bg;

  :deep(.ant-form-item) {
    margin-bottom: 12px;
  }

  :deep(.ant-form-item-label > label) {
    font-size: @node-font-body;
    color: @node-text-body;
  }

  .node-tab {
    padding: 0;

    :deep(.node-tabs-bar .ant-tabs-nav) {
      padding: 5px 0 0 25px;
    }

    :deep(.node-tabs-bar) {
      background-color: #ffffff;

      .ant-tabs-content-holder {
        display: none;
      }
    }
  }

  .node-tab-content {
    background-color: #ffffff;
  }
}
</style>

<style lang="less">
@import './utils/node-badge.less';
</style>
