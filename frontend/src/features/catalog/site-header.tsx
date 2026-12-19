"use client";

import Image from "next/image";
import { ArrowUpRight, Menu, Phone, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const links = [
  { href: "#katalog", label: "Mahsulotlar" },
  { href: "#brendlar", label: "Brendlar" },
  { href: "#servis", label: "Servis" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  // Header is transparent over the hero banner and turns solid once the hero scrolls away.
  const [pastHero, setPastHero] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);

  useEffect(() => {
    if (menuOpen) navigation.current?.querySelector("a")?.focus();
  }, [menuOpen]);

  useEffect(() => {
    function update() {
      const hero = document.getElementById("hero");
      const height = header.current?.offsetHeight ?? 0;
      setPastHero(hero ? hero.getBoundingClientRect().bottom <= height : true);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const solid = pastHero || menuOpen;

  return (
    <header className="nav nav--split site-header" data-solid={solid} ref={header}>
      <a className="skip-link" href="#top">Asosiy tarkibga o‘tish</a>
      <div className="wrap header-inner">
        <a href="#top" className="site-mark" aria-label="Artel, bosh sahifa">
          <Image className="mark-light" src="/media/artel-logo-white.svg" alt="" width={76} height={39} unoptimized />
          <Image className="mark-dark" src="/media/artel-logo.svg" alt="" width={76} height={44} unoptimized />
        </a>
        <nav aria-label="Asosiy menyu" id="site-navigation" className="site-nav" data-open={menuOpen} ref={navigation}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menuOpen) {
              setMenuOpen(false);
              menu.current?.focus();
            }
          }}>
          {links.map(({ href, label }) => (
            <a className="m-link m-link--bare" key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <a className="header-phone" href="tel:+998781488888">
            <Phone size={18} aria-hidden="true" /> +998 (78) 148-88-88
          </a>
          <a href="#catalog-search" className="icon-control header-search" aria-label="Mahsulot qidirish"
            onClick={() => {
              setMenuOpen(false);
              document.getElementById("catalog-search")?.focus({ preventScroll: true });
            }}><Search size={21} aria-hidden="true" /></a>
          <a className="btn btn--secondary shop-link" href="https://shop.artelelectronics.com/uz/">
            Onlayn do‘kon <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <button type="button" className="icon-control mobile-menu" ref={menu}
            aria-label={menuOpen ? "Menyuni yopish" : "Menyuni ochish"} aria-controls="site-navigation" aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
