// LocalBusiness / AutoRepair facts only.
// Do not add aggregateRating, a review count, geo, or a street address.
// sameAs is only the confirmed Google listing. areaServed is Austin, TX then Manor, TX.
export function buildJsonLd(site) {
  const url = site.siteUrl;
  return {
    '@context': 'https://schema.org',
    '@type': ['AutoRepair', 'LocalBusiness'],
    name: site.name,
    description: site.description,
    url,
    telephone: site.phoneTel,
    email: site.email,
    sameAs: [site.rating.mapsUrl],
    image: new URL('og.png', url).href,
    logo: new URL('favicon.svg', url).href,
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.city,
      addressRegion: site.region,
      addressCountry: site.country,
    },
    areaServed: [
      {
        '@type': 'City',
        name: 'Austin',
        containedInPlace: { '@type': 'State', name: 'Texas' },
      },
      {
        '@type': 'City',
        name: 'Manor',
        containedInPlace: { '@type': 'State', name: 'Texas' },
      },
    ],
    openingHours: 'Mo-Su 00:00-23:59',
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      opens: '00:00',
      closes: '23:59',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Mobile auto repair',
      itemListElement: site.services.map((service) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: service.name,
        },
      })),
    },
  };
}
