// Business details shown across the website. Change them here.
// For now MNN uses MTG's phone, WhatsApp, email and office. Put MNN's own details here when they are ready.
export const site = {
  name: "MNN Forwarding Cargo",
  shortName: "MNN",
  tagline: "Forwarding Cargo",
  phoneDisplay: "+255 688 523 141",
  phone: "+255688523141",
  whatsapp: "255688523141", // international format, digits only
  email: "info@mtgsuppliers.com",
  area: "Kijitonyama", // the written address is in each language's text (address in src/lib/i18n.ts)
  mapQuery: "Mpakani A, Kijitonyama, Dar es Salaam, Tanzania",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mnnforwardingcargo.com").replace(/\/$/, ""),
};

export function whatsappLink(message?: string) {
  const base = `https://wa.me/${site.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
