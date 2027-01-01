import { categories, type Product } from "./products.ts";

export type CatalogFilter = {
  brand: Product["brand"] | null;
  category: Product["category"] | null;
  query: string;
};

function searchTerms(value: string) {
  return value.toLowerCase().replace(/[’‘ʼʻ'-]/g, "").split(/\s+/).filter(Boolean);
}

export function filterProducts(items: readonly Product[], { brand, category, query }: CatalogFilter) {
  const terms = searchTerms(query);
  return items.filter((product) => {
    if (brand && product.brand !== brand) return false;
    if (category && product.category !== category) return false;
    const categoryName = categories.find(({ id }) => id === product.category)?.name;
    const words = searchTerms(`${product.brand} ${product.model} ${categoryName} ${product.details}`);
    const compact = words.join("");
    return terms.every((term) => compact.includes(term));
  });
}
