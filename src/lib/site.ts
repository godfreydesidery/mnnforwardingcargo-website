// Business details shown across the website. Change them here.
export const site = {
  name: "MNN Forwarding",
  legalName: "MNN Forwarding Ltd",
  shortName: "MNN",
  tagline: "Forwarding",
  // UK mobile, also on WhatsApp
  phoneDisplay: "+44 7437 955843",
  phone: "+447437955843",
  whatsapp: "447437955843", // international format, digits only
  // UK office line
  officePhoneDisplay: "+44 121 408 7088",
  officePhone: "+441214087088",
  email: "info@mnnforwardingcargo.com",
  area: "Birmingham", // the written address is in each language's text (address in src/lib/i18n.ts)
  mapQuery: "Mount Street Business Centre, Birmingham B7 5RD, United Kingdom",
  // Where customers collect their cargo in Tanzania (MTG's office in Kijitonyama, as on MNN's flyer).
  tzPhoneDisplay: "+255 688 523 141",
  tzPhone: "+255688523141",
  tzEmail: "info@mtgsuppliers.com",
  tzMapQuery: "Mpakani A, Kijitonyama, Dar es Salaam, Tanzania",
  // Mkulima Shop: MNN's online shop, run on the MTG website.
  shopUrl: "https://mtgsuppliers.com",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mnnforwardingcargo.com").replace(/\/$/, ""),
};

export function whatsappLink(message?: string) {
  const base = `https://wa.me/${site.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Google Maps search link, in the visitor's language. */
export function mapLink(query: string, locale: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&hl=${locale}`;
}
