"use client";

import Image from "next/image";
import {
  ArrowDown, ArrowUpRight, CookingPot, Droplets, Flame, Grid2X2, Microwave, Plug,
  Refrigerator, Search, Snowflake, Tv, WashingMachine, Wind, X,
} from "lucide-react";
import { useState } from "react";
import { brands, categories, productUrl, products, type Product } from "./products";

const categoryIcons = {
  cooling: Refrigerator, laundry: WashingMachine, climate: Snowflake, tv: Tv, ranges: Flame,
  builtin: CookingPot, ovens: Microwave, cleaning: Wind, water: Droplets, small: Plug,
};
const PAGE_SIZE = 8;

function searchTerms(value: string) {
  return value.toLowerCase().replace(/[’‘ʼʻ'-]/g, "").split(/\s+/).filter(Boolean);
}

function ProductCard({ product }: { product: Product }) {
  const brand = brands.find(({ id }) => id === product.brand)!.name;
  const category = categories.find(({ id }) => id === product.category)!.name;
  const title = `${brand} ${product.model}`;

  return (
    <li>
      <a className="product-card" href={productUrl(product)} target="_blank" rel="noreferrer">
        <div className="product-image">
          <Image src={`/media/catalog/${product.id}.webp`} alt={title} width={570} height={420} unoptimized
            loading="lazy" data-source="supplier" data-subject={title} />
        </div>
        <div className="product-info">
          <p>{category}</p>
          <h3>{title}</h3>
          <p>{product.details}</p>
          <span className="product-arrow" aria-hidden="true"><ArrowUpRight size={19} /></span>
          <span className="sr-only">Rasmiy sahifa yangi varaqda ochiladi</span>
        </div>
      </a>
    </li>
  );
}

export function ProductCatalog() {
  const [category, setCategory] = useState<Product["category"] | null>(null);
  const [brand, setBrand] = useState<Product["brand"] | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const terms = searchTerms(query);
  const filtered = products.filter((product) => {
    if (brand && product.brand !== brand) return false;
    if (category && product.category !== category) return false;
    const categoryName = categories.find(({ id }) => id === product.category)?.name;
    const words = searchTerms(`${product.brand} ${product.model} ${categoryName} ${product.details}`);
    const compact = words.join("");
    return terms.every((term) => compact.includes(term));
  });
  const visible = filtered.slice(0, limit);
  const remaining = filtered.length - visible.length;
  const hasFilters = Boolean(category || brand || query);

  function clearFilters() {
    setCategory(null);
    setBrand(null);
    setQuery("");
    setLimit(PAGE_SIZE);
  }

  return (
    <section className="catalog-section" id="katalog" aria-labelledby="catalog-title">
      <div className="wrap">
        <div className="catalog-head">
          <div>
            <h2 id="catalog-title">Mahsulotlar katalogi</h2>
            <p>Texnikani toifa, brend yoki model bo‘yicha toping.</p>
          </div>
          <div className="catalog-search">
            <label htmlFor="catalog-search">Mahsulot qidirish</label>
            <Search size={19} aria-hidden="true" />
            <input id="catalog-search" type="search" placeholder="Model yoki brend" value={query} onChange={(event) => {
              setQuery(event.target.value);
              setLimit(PAGE_SIZE);
            }} />
          </div>
        </div>

        <div className="category-list" role="group" aria-label="Mahsulot toifasi">
          <button type="button" aria-pressed={category === null} onClick={() => {
            setCategory(null);
            setLimit(PAGE_SIZE);
          }}><Grid2X2 size={19} aria-hidden="true" /> Barchasi</button>
          {categories.map(({ id, name }) => {
            const Icon = categoryIcons[id];
            return (
              <button key={id} type="button" aria-pressed={category === id} onClick={() => {
                setCategory(category === id ? null : id);
                setLimit(PAGE_SIZE);
              }}>
                <Icon size={19} aria-hidden="true" /> {name}
              </button>
            );
          })}
        </div>

        <div className="brand-list" id="brendlar" role="group" aria-label="Brendlar">
          <span className="brand-list-label">Brendlar</span>
          {brands.map(({ id, name }) => (
            <button className="brand-filter" key={id} type="button" aria-pressed={brand === id} aria-label={name} onClick={() => {
              setBrand(brand === id ? null : id);
              setLimit(PAGE_SIZE);
            }}>
              <Image src={`/media/${id}-logo.svg`} alt="" width={84} height={36} unoptimized />
            </button>
          ))}
        </div>

        <div className="results-bar">
          <p role="status">{filtered.length} ta mahsulot</p>
          {hasFilters && <button type="button" onClick={clearFilters}><X size={15} aria-hidden="true" /> Filtrlarni tozalash</button>}
        </div>
        {visible.length > 0 ? (
          <ul className="product-grid" id="product-grid">
            {visible.map((product) => <ProductCard key={product.id} product={product} />)}
          </ul>
        ) : (
          <p className="empty-results">Mahsulot topilmadi. Boshqa model yoki toifani tanlang.</p>
        )}
        <div className="catalog-actions">
          {remaining > 0 && (
            <button type="button" className="btn btn--secondary catalog-more"
              aria-controls="product-grid" onClick={() => setLimit((count) => count + PAGE_SIZE * 2)}>
              Yana ko‘rsatish ({remaining})
              <ArrowDown size={17} aria-hidden="true" />
            </button>
          )}
          {limit > PAGE_SIZE && remaining <= 0 && filtered.length > PAGE_SIZE && (
            <button type="button" className="btn btn--secondary catalog-more"
              aria-controls="product-grid" onClick={() => setLimit(PAGE_SIZE)}>
              Ro‘yxatni qisqartirish
              <ArrowDown size={17} className="arrow-up" aria-hidden="true" />
            </button>
          )}
          <a className="btn btn--secondary" href="https://shop.artelelectronics.com/uz/catalog">
            Rasmiy katalogni ochish <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
