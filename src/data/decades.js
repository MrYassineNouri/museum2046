// Musée 2046 — collection data.
// Documented rooms (2006–2025) link every chapter to a source record.
// Speculative rooms (2026–2046) are clearly labelled as imagined scenarios.

export const decades = [
  {
    id: '2006-2015',
    number: '01',
    years: '2006—2015',
    title: 'A connected world',
    room: 'NETWORKS & NEW WINDOWS',
    env: 'city',
    envName: 'The Neon Network',
    envTagline: 'A night city wired with light — every tower a node, every beam a message.',
    color: '#48bfff',
    color2: '#f6c876',
    future: false,
    summary:
      'A pocket-sized computer, new particles, a comet landing, and the first whisper of gravitational waves changed how humanity sees itself.',
    events: [
      { year: '2007', title: 'A new kind of phone', place: 'Macworld keynote · San Francisco, California', description: 'Steve Jobs introduced the first iPhone at Macworld. Its multi-touch interface joined a phone, a music player, and an internet communicator in one pocket-sized device, changing how people carried the web.', scene: 'phone', source: 'https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/', locations: [{ name: 'Macworld keynote · San Francisco', lat: 37.784, lng: -122.401 }] },
      { year: '2008', title: 'The LHC takes its first beam', place: 'CERN · Geneva, Switzerland', description: 'The Large Hadron Collider steered its first beam around the full 27-kilometre accelerator. Years of international engineering opened a new instrument for probing the fundamental structure of matter.', scene: 'higgs', source: 'https://home.cern/news/news/accelerators/first-beam-lhc-accelerating-science', locations: [{ name: 'CERN · Geneva', lat: 46.233, lng: 6.055 }] },
      { year: '2009', title: 'Kepler starts counting worlds', place: 'Cape Canaveral · Florida, USA', description: 'NASA launched the Kepler space telescope to stare at one patch of sky and watch stars dim as planets passed in front of them. It went on to reveal that planets are more common than stars in our galaxy.', scene: 'telescope', source: 'https://science.nasa.gov/mission/kepler/', locations: [{ name: 'Cape Canaveral · Florida', lat: 28.489, lng: -80.578 }] },
      { year: '2012', title: 'The Higgs boson', place: 'CERN · Geneva, Switzerland', description: 'ATLAS and CMS announced a new particle consistent with the Higgs boson. Its discovery confirmed a key part of the Standard Model and completed a search that had spanned decades.', scene: 'higgs', source: 'https://home.cern/news/press-release/cern/cern-experiments-observe-particle-consistent-long-sought-higgs-boson', locations: [{ name: 'ATLAS & CMS · CERN, Geneva', lat: 46.233, lng: 6.055 }] },
      { year: '2014', title: 'First landing on a comet', place: 'Comet 67P · mission operations, Darmstadt, Germany', description: 'The European Space Agency’s Philae lander touched down on comet 67P/Churyumov–Gerasimenko: the first spacecraft landing on a comet. The map marks the mission operations team on Earth; the landing itself took place in deep space.', scene: 'comet', source: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta', locations: [{ name: 'ESA mission operations · Darmstadt', lat: 49.8728, lng: 8.6512 }] },
      { year: '2015', title: 'A ripple in spacetime', place: 'LIGO observatories · Washington & Louisiana, USA', description: 'Two LIGO detectors recorded the first direct detection of gravitational waves, produced by two merging black holes. The signal opened a new way to observe the universe.', scene: 'ligo', source: 'https://www.ligo.caltech.edu/page/press-release-gw150914', locations: [{ name: 'LIGO Hanford · Washington', lat: 46.455, lng: -119.408 }, { name: 'LIGO Livingston · Louisiana', lat: 30.563, lng: -90.774 }] },
      { year: '2015', title: 'The Paris climate agreement', place: 'COP21 · Paris, France', description: 'Nearly every nation adopted the Paris Agreement, setting a shared framework to limit global warming and strengthen climate action. It is a landmark in international cooperation, with implementation left to countries and communities.', scene: 'climate', source: 'https://unfccc.int/process-and-meetings/the-paris-agreement', locations: [{ name: 'COP21 · Le Bourget, Paris', lat: 48.936, lng: 2.425 }] },
    ],
  },
  {
    id: '2016-2025',
    number: '02',
    years: '2016—2025',
    title: 'Seeing the invisible',
    room: 'LIFE & COSMIC FRONTIERS',
    env: 'cosmos',
    envName: 'The Cosmic Observatory',
    envTagline: 'A floating platform under a living nebula, where telescopes listen and molecules glow.',
    color: '#42e4d1',
    color2: '#c58bff',
    future: false,
    summary:
      'A global telescope network, new medicines, a fuller genome, and a mission to an ocean moon expanded the edges of what we can see and heal.',
    events: [
      { year: '2019', title: 'A black hole, imaged', place: 'Event Horizon Telescope · global observatory network', description: 'Eight radio observatories worked together as an Earth-sized instrument. The collaboration produced the first image of a black hole’s shadow, M87*. Each map pin marks one of the participating observatories.', scene: 'blackhole', source: 'https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole', locations: [{ name: 'ALMA · Atacama, Chile', lat: -23.029, lng: -67.755 }, { name: 'APEX · Atacama, Chile', lat: -23.005, lng: -67.759 }, { name: 'SMA · Maunakea, Hawaiʻi', lat: 19.824, lng: -155.478 }, { name: 'JCMT · Maunakea, Hawaiʻi', lat: 19.823, lng: -155.477 }, { name: 'SMT · Mount Graham, Arizona', lat: 32.701, lng: -109.889 }, { name: 'LMT · Puebla, Mexico', lat: 18.985, lng: -97.314 }, { name: 'IRAM 30m · Pico Veleta, Spain', lat: 37.066, lng: -3.392 }, { name: 'South Pole Telescope · Antarctica', lat: -90, lng: 0 }] },
      { year: '2020', title: 'A message that helps heal', place: 'Regulatory milestones · London & Silver Spring', description: 'After decades of foundational research, mRNA vaccines were authorised for emergency use against COVID-19. The platform showed how genetic instructions can help train an immune response.', scene: 'mrna', source: 'https://www.nobelprize.org/prizes/medicine/2023/press-release/', locations: [{ name: 'MHRA · London, United Kingdom', lat: 51.503, lng: -0.126 }, { name: 'FDA · Silver Spring, Maryland', lat: 39.001, lng: -77.043 }] },
      { year: '2020', title: 'Proteins, predicted', place: 'Google DeepMind · London, United Kingdom', description: 'AlphaFold predicted protein structures with accuracy close to laboratory experiments, solving a 50-year-old challenge. The work, alongside computational protein design, was recognised with the 2024 Nobel Prize in Chemistry.', scene: 'protein', source: 'https://www.nobelprize.org/prizes/chemistry/2024/press-release/', locations: [{ name: 'DeepMind · London', lat: 51.533, lng: -0.126 }, { name: 'Institute for Protein Design · Seattle', lat: 47.649, lng: -122.309 }] },
      { year: '2021', title: 'First flight on another planet', place: 'Jezero Crater, Mars · operated from JPL, Pasadena', description: 'NASA’s Ingenuity helicopter made the first powered, controlled flight on another planet. Planned for five flights, it completed seventy-two in the thin Martian air. The pin marks the team on Earth.', scene: 'helicopter', source: 'https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/', locations: [{ name: 'NASA JPL · Pasadena, California', lat: 34.201, lng: -118.171 }] },
      { year: '2022', title: 'The first full-colour Webb images', place: 'NASA Goddard · Greenbelt, Maryland, USA', description: 'NASA, ESA, and CSA released the James Webb Space Telescope’s first full-colour images and spectra. Webb revealed distant galaxies and previously hidden details of star formation in infrared light.', scene: 'webb', source: 'https://science.nasa.gov/mission/webb/webbs-first-images/', locations: [{ name: 'Webb image release · Greenbelt, Maryland', lat: 38.995, lng: -76.854 }] },
      { year: '2022', title: 'The complete human genome', place: 'Telomere-to-Telomere consortium · Santa Cruz, California', description: 'The Telomere-to-Telomere consortium published the first complete, gapless human genome sequence, filling regions that were missing from earlier reference genomes.', scene: 'genome', source: 'https://www.science.org/doi/10.1126/science.abj6987', locations: [{ name: 'T2T consortium · Santa Cruz, California', lat: 36.974, lng: -122.03 }] },
      { year: '2023', title: 'CRISPR reaches the clinic', place: 'Regulatory milestones · United Kingdom & United States', description: 'The UK and US approved the first CRISPR-based therapy for sickle cell disease. A genome-editing tool moved from laboratory research into a treatment option for patients.', scene: 'crispr', source: 'https://www.fda.gov/news-events/press-announcements/fda-approves-first-gene-therapies-treat-patients-sickle-cell-disease', locations: [{ name: 'MHRA · London, United Kingdom', lat: 51.503, lng: -0.126 }, { name: 'FDA · Silver Spring, Maryland', lat: 39.001, lng: -77.043 }] },
      { year: '2024', title: 'Europa Clipper begins its journey', place: 'Kennedy Space Center · Florida, USA', description: 'NASA’s Europa Clipper launched toward Jupiter’s moon Europa to investigate whether this icy world has conditions suitable to support life. The map marks its launch site; the mission is still on its journey.', scene: 'probe', source: 'https://science.nasa.gov/mission/europa-clipper/', locations: [{ name: 'Launch Pad 39A · Kennedy Space Center', lat: 28.608, lng: -80.604 }] },
    ],
  },
  {
    id: '2026-2035',
    number: '03',
    years: '2026—2035',
    title: 'A world repaired',
    room: 'POSSIBLE FUTURES · SPECULATIVE',
    env: 'garden',
    envName: 'The Solarpunk Garden',
    envTagline: 'Rolling green hills at golden hour, turbines turning, pollen of light drifting on the wind.',
    color: '#a696ff',
    color2: '#8df0a5',
    future: true,
    summary:
      'A scenario atlas for possible responses to shared challenges. Every scene and pin here is imagined, not a prediction or a recorded achievement.',
    events: [
      { year: '2029?', title: 'Energy shared locally', place: 'Scenario site · Nairobi, Kenya · illustrative map pin', description: 'What if neighborhoods could share renewable power through resilient local grids? This fictional Nairobi scenario explores cooperation and energy access. It is not a verified event or a prediction.', scene: 'energy', locations: [{ name: 'Illustrative scenario · Nairobi', lat: -1.286, lng: 36.817 }] },
      { year: '2032?', title: 'A living climate atlas', place: 'Scenario site · Cairns, Australia · illustrative map pin', description: 'Imagine an open atlas that helps coastal communities track reef and ecosystem health. This is an imagined scenario; the pin is illustrative, not an announced project.', scene: 'climate', locations: [{ name: 'Illustrative scenario · Cairns', lat: -16.919, lng: 145.778 }] },
      { year: '2035?', title: 'Science within reach', place: 'Scenario site · Accra, Ghana · illustrative map pin', description: 'Could shared laboratories and public research tools make discovery more accessible around the world? This possible Accra commons is fictional, not a real institution.', scene: 'commons', locations: [{ name: 'Illustrative scenario · Accra', lat: 5.603, lng: -0.187 }] },
    ],
  },
  {
    id: '2036-2046',
    number: '04',
    years: '2036—2046',
    title: 'The next horizon',
    room: 'POSSIBLE FUTURES · SPECULATIVE',
    env: 'ocean',
    envName: 'The Horizon Sea',
    envTagline: 'An endless amber ocean at sunset, crystal archives rising from the water.',
    color: '#ffb86d',
    color2: '#ff7aa8',
    future: true,
    summary: 'An invitation to imagine what humanity might build together by 2046. Every scene in this room is fictional.',
    events: [
      { year: '2038?', title: 'Restorative landscapes', place: 'Scenario site · Kinshasa, DR Congo · illustrative map pin', description: 'What if cities and wild habitats were joined by corridors planned with local communities? This imagined Congo Basin scenario is a prompt for discussion, not a forecast.', scene: 'landscape', locations: [{ name: 'Illustrative scenario · Congo Basin', lat: -4.325, lng: 15.322 }] },
      { year: '2041?', title: 'An ocean held in common', place: 'Scenario site · Koror, Palau · illustrative map pin', description: 'Picture an international network studying and protecting the open ocean. This future scene is speculative and does not document an existing station.', scene: 'ocean', locations: [{ name: 'Illustrative scenario · Koror', lat: 7.501, lng: 134.624 }] },
      { year: '2046?', title: 'Knowledge for everyone', place: 'Scenario site · Addis Ababa, Ethiopia · illustrative map pin', description: 'Imagine a global archive where people can learn from open research and share local knowledge. This is one possible future, not a prediction or a real institution.', scene: 'archive', locations: [{ name: 'Illustrative scenario · Addis Ababa', lat: 8.98, lng: 38.757 }] },
    ],
  },
];

export function routeDecade() {
  const match = window.location.pathname.match(/^\/decade\/(2006-2015|2016-2025|2026-2035|2036-2046)\/?$/);
  return match?.[1] || '';
}
