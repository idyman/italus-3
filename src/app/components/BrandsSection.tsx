import { useNarrow } from "./ProjectGallery";

// "Brands I've worked with" — logos from the Clients page of the original Italus portfolio
// (italusportfolio.com/post/100425953515/clients), followed by brands from later projects.

const T = "https://64.media.tumblr.com";

const BRAND_LOGOS = [
  { name: "Audi", url: `${T}/73e0fbd5674ce9f66db4143fa0ee9046/tumblr_inline_ndscjxoAfC1qjlfba.jpg` },
  { name: "Fiat", url: `${T}/ecaf6837fc83392757630813c7f0939b/tumblr_inline_ndscl2EA1k1qjlfba.jpg` },
  { name: "Alfa Romeo", url: `${T}/900fc8c62d85c5fa3200bcdca9a0a666/tumblr_inline_ndxttzifRK1qjlfba.jpg` },
  { name: "Maison Moschino", url: `${T}/46e091cb4c8f945ede1a1be37b5b14fd/tumblr_inline_nhb8oz14c71qjlfba.png` },
  { name: "L'Oréal", url: `${T}/974a51536a665c6edf93beef1c51a7d4/tumblr_inline_ndplasXjOA1qjlfba.png` },
  { name: "Nestlé", url: `${T}/2e6c351bb0b104b5b6c9efca25e39d18/tumblr_inline_ndpeigkFsT1qjlfba.png` },
  { name: "HSBC", url: `${T}/11dff6bc3e62630a3df5b7b0809df564/tumblr_inline_ndpeiaMn7Y1qjlfba.png` },
  { name: "Medtronic", url: `${T}/cf15da78dd1aa30fc3bbd917ffb45b0c/tumblr_inline_ndpeffegxQ1qjlfba.png` },
  { name: "Pfizer", url: `${T}/651cc576d80231cddca1008e8eedd8d7/tumblr_inline_ndpla23wJm1qjlfba.png` },
  { name: "Johnson & Johnson", url: `${T}/865929795e05d18e6931ef1b5308136e/tumblr_inline_ndpeipqlbQ1qjlfba.png` },
  { name: "Abbott", url: `${T}/bcb593ab7037d24964f8c1ca78132649/tumblr_inline_ndpelew4HA1qjlfba.png` },
  { name: "Bayer", url: `${T}/71f2f17a45b282bc59641c7970bb82a5/tumblr_inline_ndplo4tN4V1qjlfba.jpg` },
  { name: "GE Healthcare", url: `${T}/7c7eb5e4b83ccb4595726e1470ab15be/tumblr_inline_ndpei1KCBS1qjlfba.png` },
  { name: "Merck Serono", url: `${T}/d03454f8205e80410b23366f49c9e7d3/tumblr_inline_ndpelmmjya1qjlfba.png` },
  { name: "Alexion", url: `${T}/93b50b51d3a6bb8ba994a37955acab0c/tumblr_inline_ndpem5HXNB1qjlfba.png` },
  { name: "Galderma", url: `${T}/6e3778c624197d3b7a304185f9c49745/tumblr_inline_ndpla97yyU1qjlfba.png` },
  { name: "RC Cola", url: `${T}/6613da6ba1986b449875fbfc0bf18829/tumblr_inline_ndpefnFz7m1qjlfba.png` },
  { name: "Double A", url: `${T}/9462914fe0c07c1d60d93d848697ab9b/tumblr_inline_nhaj03TPx11qjlfba.gif` },
  { name: "Studio Daniel Libeskind", url: `${T}/7e95b2a383c272e2a9e72a9f624919d1/tumblr_inline_nhb902CiYC1qjlfba.jpg` },
  { name: "GE", url: `${T}/da5142c8ec4da3e85b3ba348329d34d3/tumblr_inline_ndpl9vqK4Y1qjlfba.png` },
];

// Brands from projects in the Works list that have no logo file yet
const MORE_BRANDS = [
  "Jeep", "Toyota", "Lexus", "Land Rover", "Chevrolet", "Abarth", "Huawei", "Microsoft",
  "Nespresso", "Johnnie Walker", "Tanqueray", "Aperol", "Corona", "SodaStream", "General Mills",
  "Novartis", "Leica", "Israeli Opera",
];

export function BrandsSection() {
  // Logos are dealt into slots; each slot cross-fades through its own logos.
  // Slots change one after another, so a soft wave runs across the row.
  const narrow = useNarrow();
  const slotCount = narrow ? 4 : 5;
  const perSlot = Math.ceil(BRAND_LOGOS.length / slotCount);
  const hold = 3.6; // seconds each logo stays
  const cycle = perSlot * hold;
  const wave = 0.55; // delay between neighbouring slots
  const slots = Array.from({ length: slotCount }, (_, slot) =>
    BRAND_LOGOS.filter((_, index) => index % slotCount === slot),
  );

  return (
    <section className="idy bg-white py-16 sm:py-24" aria-labelledby="brands-title">
      <div className="idy-cols mb-8 px-5 sm:mb-12 sm:px-8 lg:px-12">
        <h2 id="brands-title" className="idy-label text-[13px] font-normal">
          Brands I’ve worked with
        </h2>
        <span />
      </div>

      <div className="idy-cols px-5 sm:px-8 lg:px-12">
        <span />
        <div>
          {/* Every logo is listed once for screen readers */}
          <ul className="sr-only">
            {BRAND_LOGOS.map((brand) => <li key={brand.name}>{brand.name}</li>)}
          </ul>
          <div
            className="idy-logos grid"
            style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))`, ["--cycle" as string]: `${cycle}s` }}
            aria-hidden="true"
          >
            {slots.map((logos, slot) => (
              <div key={slot} className="idy-logo-slot">
                {logos.map((brand, index) => {
                  // Start every slot mid-cycle so the row is full from the first frame
                  const start = index * hold + slot * wave - 1;
                  const delay = (((start % cycle) + cycle) % cycle) - cycle;
                  return (
                    <img
                      key={brand.name}
                      src={brand.url}
                      alt=""
                      title={brand.name}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      data-count={logos.length}
                      style={{ animationDelay: `${delay.toFixed(2)}s` }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <p className="mt-10 max-w-[70ch] text-[15px] leading-7">
            <span className="text-[var(--idy-mid)]">Also </span>
            {MORE_BRANDS.join(", ")}.
          </p>
        </div>
      </div>
    </section>
  );
}
