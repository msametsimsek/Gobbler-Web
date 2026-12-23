// Published model and nominal capacity/lift figures, not real fleet or pricing data.
// Source: Göbbler official individual model pages; checked 21 Dec 2026.
export const catalog = [
  {
    name: 'CONVECTA 320',
    category: 'Elektrikli forklift',
    capacity: 2000,
    lift: 4.8,
    url: 'https://www.gobbler.com.tr/c320',
  },
  {
    name: 'CONVECTA 420',
    category: 'Elektrikli forklift',
    capacity: 2000,
    lift: 4.8,
    url: 'https://www.gobbler.com.tr/c420',
  },
  {
    name: 'CONVECTA 430',
    category: 'Elektrikli forklift',
    capacity: 3000,
    lift: 4.8,
    url: 'https://www.gobbler.com.tr/c430',
  },
  {
    name: 'CONVECTA 435',
    category: 'Elektrikli forklift',
    capacity: 3500,
    lift: 4.8,
    url: 'https://www.gobbler.com.tr/c435',
  },
  {
    name: 'CONVECTA RT-160',
    category: 'Reach truck',
    capacity: 1600,
    lift: 9.5,
    url: 'https://www.gobbler.com.tr/rt160',
  },
  {
    name: 'CONVECTA S-160',
    category: 'Akülü istif makinesi',
    capacity: 1600,
    lift: 4.8,
    url: 'https://www.gobbler.com.tr/s160',
  },
] as const;
