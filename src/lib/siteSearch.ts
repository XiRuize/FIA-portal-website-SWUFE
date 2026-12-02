/**
 * 站内全局搜索的数据层。
 *
 * 一个搜索框同时覆盖三类目标：
 *
 * | 分组 | 数据来源 | 点击后 |
 * | --- | --- | --- |
 * | 股票 K 线 | `GET /api/stock/search`（后端代理腾讯联想） | 行情终端并选中该标的 |
 * | 资料与文件 | `GET /api/resources`（含「资料与数据」与「社团成员产出」） | 对应列表页按关键词过滤 |
 * | 站内内容 | 内容仓库里已加载的 `articles`（文章 / 活动 / 公告） | 详情页 |
 *
 * 三类数据的可用性互不影响：行情接口挂了不影响资料检索，反之亦然。
 * 因此这里不做「全有或全无」的聚合，而是各查各的，把失败原因原样带回界面。
 */
import { resourcesApi, type ResourceItem } from './backendApi';
import { searchSymbols } from './stockApi';
import type { Article } from './types';

/** 搜索分组 */
export type SearchGroup = 'stock' | 'file' | 'content';

/** 一条搜索结果（已归一化成可直接渲染的样子） */
export interface SearchHit {
  /** 稳定 key，用于列表渲染与键盘选中 */
  key: string;
  group: SearchGroup;
  title: string;
  /** 右侧/下方的补充说明：交易所+代码、类目+体积、日期等 */
  subtitle: string;
  /** hash 路由地址（react-router 的 `to`） */
  to: string;
}

/** 一次搜索的完整结果 */
export interface SiteSearchOutcome {
  hits: SearchHit[];
  /** 各数据源不可用的说明，例如「股票联想接口不可用」 */
  errors: string[];
}

/** 每个分组最多展示多少条，避免下拉面板过长 */
const GROUP_LIMIT = { stock: 5, file: 6, content: 5 } as const;

// ---------------------------------------------------------------------------
// 资料与文件：一次性拉全量后在前端过滤
// ---------------------------------------------------------------------------

/**
 * 资料库与产出的缓存。
 *
 * 素材总量是几十到几百条，`pageSize: 500` 一屏取完；搜索是边打边搜，
 * 不缓存的话每敲一个字都会重新打两次 `/api/resources`。
 */
let resourceCache: { at: number; items: ResourceItem[] } | null = null;
const RESOURCE_CACHE_TTL_MS = 60_000;

async function loadResourceItems(): Promise<{ items: ResourceItem[]; errors: string[] }> {
  if (resourceCache && Date.now() - resourceCache.at < RESOURCE_CACHE_TTL_MS) {
    return { items: resourceCache.items, errors: [] };
  }

  const errors: string[] = [];
  const settled = await Promise.allSettled([
    resourcesApi.list({ module: 'library', pageSize: 500 }),
    resourcesApi.list({ module: 'productions', pageSize: 500 }),
  ]);

  const items: ResourceItem[] = [];
  for (const [index, result] of settled.entries()) {
    if (result.status === 'fulfilled') {
      items.push(...result.value.items);
    } else {
      // 产出模块对有权限要求的访客可能直接 401/403，这不影响资料库本身
      errors.push(index === 0 ? '资料库暂时不可用' : '社团产出暂时不可用（可能需要登录）');
    }
  }

  if (items.length > 0) resourceCache = { at: Date.now(), items };
  return { items, errors };
}

/** 命中权重：标题以关键词开头 > 标题包含 > 其它字段包含 */
function scoreOf(keyword: string, fields: Array<{ text: string; weight: number }>): number {
  let best = 0;
  for (const { text, weight } of fields) {
    const value = text.toLowerCase();
    if (!value) continue;
    if (value.startsWith(keyword)) best = Math.max(best, weight + 2);
    else if (value.includes(keyword)) best = Math.max(best, weight);
  }
  return best;
}

function matchResource(item: ResourceItem, keyword: string): number {
  return scoreOf(keyword, [
    { text: item.name, weight: 6 },
    { text: item.fileName ?? '', weight: 5 },
    { text: item.displayCategory ?? '', weight: 2 },
    { text: item.category ?? '', weight: 1 },
    { text: item.summary ?? '', weight: 2 },
    { text: item.author ?? '', weight: 2 },
    { text: (item.tags ?? []).join(' '), weight: 2 },
  ]);
}

function resourceToHit(item: ResourceItem, keyword: string): SearchHit {
  const isProduction = item.displayCategory === '社团成员产出';
  const meta = [item.displayCategory, item.sizeText].filter(Boolean).join(' · ');
  return {
    key: `file-${item.id}`,
    group: 'file',
    title: item.name,
    subtitle: meta,
    // 产出有独立详情页；资料库没有单条路由，跳到列表并带上关键词
    to: isProduction
      ? `/production/${item.id}`
      : `/resources?q=${encodeURIComponent(keyword)}`,
  };
}

// ---------------------------------------------------------------------------
// 站内内容：从已加载的内容仓库里过滤
// ---------------------------------------------------------------------------

const CATEGORY_LABEL: Record<string, string> = {
  news: '资讯',
  activity: '活动',
  finance: '财经',
  course: '课程',
  data: '数据',
  ebook: '电子书',
  report: '研报',
  production: '成员产出',
};

function articleMatches(article: Article, keyword: string): number {
  if (article.status !== 'published' || article.category === 'banner') return 0;
  return scoreOf(keyword, [
    { text: article.title, weight: 6 },
    { text: article.subtitle, weight: 4 },
    { text: article.summary, weight: 3 },
    { text: article.tags, weight: 2 },
    { text: article.author, weight: 1 },
    { text: article.content, weight: 1 },
  ]);
}

function articleToHit(article: Article): SearchHit {
  return {
    key: `content-${article.id}`,
    group: 'content',
    title: article.title,
    subtitle: [CATEGORY_LABEL[article.category] ?? '内容', article.eventDate]
      .filter(Boolean)
      .join(' · '),
    to: article.category === 'production' ? `/production/${article.id}` : `/article/${article.id}`,
  };
}

// ---------------------------------------------------------------------------
// 统一入口
// ---------------------------------------------------------------------------

/**
 * 执行一次站内搜索。
 *
 * @param keyword 用户输入
 * @param articles 内容仓库里的文章（由调用方从 `useContent()` 取，避免重复加载）
 */
export async function runSiteSearch(
  keyword: string,
  articles: Article[]
): Promise<SiteSearchOutcome> {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return { hits: [], errors: [] };

  const errors: string[] = [];

  const [stockResult, fileResult] = await Promise.allSettled([
    searchSymbols(kw),
    loadResourceItems(),
  ]);

  const hits: SearchHit[] = [];

  // —— 股票 ——
  if (stockResult.status === 'fulfilled') {
    const { items, message } = stockResult.value;
    if (message) errors.push(message);
    items.slice(0, GROUP_LIMIT.stock).forEach((symbol) => {
      hits.push({
        key: `stock-${symbol.code}`,
        group: 'stock',
        title: symbol.name,
        subtitle: [symbol.marketLabel, symbol.code].filter(Boolean).join(' · '),
        to: `/news?tab=finance&code=${symbol.code}`,
      });
    });
  } else {
    errors.push('股票检索不可用');
  }

  // —— 资料与文件 ——
  if (fileResult.status === 'fulfilled') {
    errors.push(...fileResult.value.errors);
    const ranked = fileResult.value.items
      .map((item) => ({ item, score: matchResource(item, kw) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, GROUP_LIMIT.file);
    ranked.forEach(({ item }) => hits.push(resourceToHit(item, keyword.trim())));
  } else {
    errors.push('资料检索不可用');
  }

  // —— 站内内容 ——
  const contentHits = articles
    .map((article) => ({ article, score: articleMatches(article, kw) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, GROUP_LIMIT.content)
    .map((entry) => articleToHit(entry.article));
  hits.push(...contentHits);

  // 分组内已各自排序，这里保持「股票 → 资料 → 内容」的稳定分组顺序
  const order: Record<SearchGroup, number> = { stock: 0, file: 1, content: 2 };
  hits.sort((a, b) => order[a.group] - order[b.group]);

  return { hits, errors: [...new Set(errors)] };
}

/** 清空资料缓存（后台改完资料后回到前台搜索可立即生效） */
export function resetResourceSearchCache(): void {
  resourceCache = null;
}

/** 分组的中文标题与图标语义（界面层用） */
export const SEARCH_GROUP_META: Record<SearchGroup, { label: string; empty: string }> = {
  stock: { label: '股票 · 日 K 线', empty: '没有匹配的 A 股标的' },
  file: { label: '资料与文件', empty: '没有匹配的资料' },
  content: { label: '站内内容', empty: '没有匹配的内容' },
};
