/**
 * 产品数据模块级缓存 — 跨 AiQuote / CanvasDesign 共享。
 * 首次加载后缓存 5 分钟，避免切换页面重复请求。
 */
const CACHE_TTL = 5 * 60 * 1000; // 5 分钟

const store = {
  products: null,
  categories: null,
  brands: null,
  fetchedAt: 0,
};

/** 获取产品数据（自动判断是否需要重新请求） */
export function getCached(fetchFn) {
  if (store.products && Date.now() - store.fetchedAt < CACHE_TTL) {
    return Promise.resolve({
      products: store.products,
      categories: store.categories,
      brands: store.brands,
    });
  }
  return fetchFn().then(({ products, categories, brands }) => {
    store.products = products;
    store.categories = categories;
    store.brands = brands;
    store.fetchedAt = Date.now();
    return { products, categories, brands };
  });
}

/** 外部刷新（如新增产品后手动失效） */
export function invalidateProductCache() {
  store.products = null;
  store.categories = null;
  store.brands = null;
  store.fetchedAt = 0;
}
