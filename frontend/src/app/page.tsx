import Image from "next/image";
import { ArrowUpRight, BookOpen, Headset, ShieldCheck } from "lucide-react";
import { ProductCatalog } from "@/features/catalog/product-catalog";
import { SiteHeader } from "@/features/catalog/site-header";
import { ChatWorkspace } from "@/features/chat/chat-workspace";

const supportLinks = [
  { icon: Headset, label: "Servis markazlari", href: "https://artelelectronics.com/service" },
  { icon: ShieldCheck, label: "Kafolat shartlari", href: "https://artelelectronics.com/warranty" },
  { icon: BookOpen, label: "Foydalanish qo‘llanmalari", href: "https://artelelectronics.com/download-instructions" },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="top" tabIndex={-1}>
        <section className="hero cityline" id="hero" aria-labelledby="hero-title">
          <h1 id="hero-title" className="sr-only">
            Artel maishiy texnika katalogi: Manchester City hamkorligidagi CITY LINE televizorlari
          </h1>
          <picture className="cityline__bg">
            <source media="(max-width: 700px)" srcSet="/media/hero/stadium-mobile.webp" />
            <Image src="/media/hero/stadium-desktop.webp" alt="" width={1920} height={1080} unoptimized priority fetchPriority="high" />
          </picture>
          <div className="cityline__tech">
            <Image src="/media/hero/dolby.svg" alt="Dolby Vision Atmos" width={175} height={65} unoptimized />
            <Image src="/media/hero/miniled.svg" alt="MINI LED texnologiyasi" width={338} height={64} unoptimized />
            <Image src="/media/hero/qled.svg" alt="QLED" width={174} height={61} unoptimized />
          </div>
          <Image className="cityline__tv" src="/media/hero/cityline-tv.webp" alt="Manchester City futbolchilari tushirilgan Artel CITY LINE televizori" width={1110} height={650} unoptimized priority />
          <div className="cityline__brands">
          <div className="cityline__line">
            <Image src="/media/hero/cityline.svg" alt="CITY LINE" width={348} height={192} unoptimized />
            <p>Partnership product</p>
          </div>
          <div className="cityline__partner">
            <Image src="/media/hero/manchester-artel.svg" alt="Manchester City va Artel" width={441} height={165} unoptimized />
            <p>Manchester City futbol klubining rasmiy mintaqaviy hamkori</p>
          </div>
          </div>
          <div className="cityline__actions">
            <a href="https://artelelectronics.com/" className="cityline-btn cityline-btn--dark">Batafsil</a>
            <a href="#katalog" className="cityline-btn cityline-btn--mint">Texnika tanlash</a>
          </div>
        </section>
        <ProductCatalog />
      </main>

      <footer className="site-footer closing" id="servis">
        <div className="wrap">
          <div className="footer-main">
            <div>
              <h2>Texnikaga yordam</h2>
              <p>Qurilmangiz uchun kafolat, servis yoki qo‘llanmani toping.</p>
            </div>
            <ul>
              {supportLinks.map(({ icon: Icon, href, label }) => (
                <li key={href}>
                  <a href={href}>
                    <Icon size={20} aria-hidden="true" /> {label}
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer-bottom">
            <span>Codify · O‘quv loyihasi · Artel Electronics’ning rasmiy sayti emas</span>
            <a href="https://artelelectronics.com/uz/about-company">Rasmlar va brend belgilari Artel Electronics (artelelectronics.com) rasmiy katalogidan.</a>
          </div>
          <ChatWorkspace />
        </div>
      </footer>
    </>
  );
}
