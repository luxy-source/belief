import type {
  AmbientPresetId,
  AtmosphereId,
  ParticleMode,
  SiteConfig,
} from '../types/site';

export interface NatureBackdropPreset {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  suggestedAtmosphere: AtmosphereId;
  suggestedParticles: ParticleMode;
}

export const NATURE_BACKDROPS: NatureBackdropPreset[] = [
  {
    id: 'misty-forest',
    name: 'Hutan Kabut Pagi',
    subtitle: 'Sinar emas menembus pinus pegunungan',
    imageUrl: '/src/assets/images/nature_misty_forest_1797790860214.jpg',
    suggestedAtmosphere: 'misty-forest',
    suggestedParticles: 'sun-motes',
  },
  {
    id: 'alpine-lake',
    name: 'Danau Fajar',
    subtitle: 'Pantulan tenang di tepi air pegunungan',
    imageUrl: '/src/assets/images/nature_alpine_lake_1797790863159.jpg',
    suggestedAtmosphere: 'alpine-lake',
    suggestedParticles: 'mist',
  },
  {
    id: 'moss-rain',
    name: 'Lumut & Embun',
    subtitle: 'Pakis basah selepas hujan lembut',
    imageUrl: '/src/assets/images/nature_moss_rain_1797790863078.jpg',
    suggestedAtmosphere: 'moss-rain',
    suggestedParticles: 'fireflies',
  },
  {
    id: 'sunset-ridge',
    name: 'Senja di Atas Awan',
    subtitle: 'Cakrawala lembah keemasan saat senja',
    imageUrl: '/src/assets/images/nature_sunset_ridge_1797790862350.jpg',
    suggestedAtmosphere: 'sunset-ridge',
    suggestedParticles: 'falling-leaves',
  },
  {
    id: 'coffee-canopy',
    name: 'Balkon Pagi',
    subtitle: 'Kopi hangat dan kabut perbukitan',
    imageUrl: '/src/assets/images/nature_coffee_canopy_1797790862612.jpg',
    suggestedAtmosphere: 'misty-forest',
    suggestedParticles: 'sun-motes',
  },
  {
    id: 'caustic-water',
    name: 'Kaca & Cahaya Air',
    subtitle: 'Refraksi air jernih minimalis',
    imageUrl: '/src/assets/images/bg_caustic_light_1797780613289.jpg',
    suggestedAtmosphere: 'alpine-lake',
    suggestedParticles: 'sun-motes',
  },
];

export const ATMOSPHERE_META: Record<
  AtmosphereId,
  {
    name: string;
    subtitle: string;
    swatch: string;
    defaultBackdrop: string;
  }
> = {
  'misty-forest': {
    name: 'Hutan Kabut',
    subtitle: 'Kaca zamrud hangat & aksen emas pagi',
    swatch: 'linear-gradient(135deg, #273D32 0%, #E2C28E 100%)',
    defaultBackdrop: '/src/assets/images/nature_misty_forest_1797790860214.jpg',
  },
  'alpine-lake': {
    name: 'Danau Fajar',
    subtitle: 'Kaca biru-abu tenang & aksen mutiara langit',
    swatch: 'linear-gradient(135deg, #20323C 0%, #B7DCE8 100%)',
    defaultBackdrop: '/src/assets/images/nature_alpine_lake_1797790863159.jpg',
  },
  'moss-rain': {
    name: 'Lumut Hujan',
    subtitle: 'Kaca botani dalam & aksen embun sage',
    swatch: 'linear-gradient(135deg, #16261D 0%, #A9D6B5 100%)',
    defaultBackdrop: '/src/assets/images/nature_moss_rain_1797790863078.jpg',
  },
  'sunset-ridge': {
    name: 'Senja Puncak',
    subtitle: 'Kaca senja nila & aksen tembaga hangat',
    swatch: 'linear-gradient(135deg, #292C3D 0%, #F0BC81 100%)',
    defaultBackdrop: '/src/assets/images/nature_sunset_ridge_1797790862350.jpg',
  },
};

export const PARTICLE_OPTIONS: { id: ParticleMode; label: string; desc: string }[] = [
  { id: 'sun-motes', label: 'Sinar Pagi', desc: 'Debu cahaya keemasan melayang halus' },
  { id: 'fireflies', label: 'Kunang-kunang', desc: 'Cahaya hangat berkedip lembut di hutan' },
  { id: 'falling-leaves', label: 'Daun Melayang', desc: 'Siluet daun kecil turun pelan ditiup angin' },
  { id: 'mist', label: 'Kabut Halus', desc: 'Aliran kabut lembah tipis bergerak perlahan' },
  { id: 'off', label: 'Nonaktif', desc: 'Latar foto tenang tanpa partikel' },
];

export const AMBIENT_PRESETS: Record<
  AmbientPresetId,
  {
    title: string;
    subtitle: string;
    mood: string;
  }
> = {
  'rain-glass': {
    title: 'Hujan di Jendela',
    subtitle: 'Rintik hujan hutan dengan nada piano hangat',
    mood: 'Tenang & Fokus',
  },
  'midnight-drift': {
    title: 'Malam di Lembah',
    subtitle: 'Lapisan pad lembut mengalir di ruang sunyi',
    mood: 'Larut Malam',
  },
  'coastal-tide': {
    title: 'Angin & Ombak',
    subtitle: 'Desir angin dan air tenang berpadu resonansi kaca',
    mood: 'Santai & Sejuk',
  },
  'morning-study': {
    title: 'Kopi Pagi',
    subtitle: 'Progresi akor lembut bernuansa hangat',
    mood: 'Pagi Produktif',
  },
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  version: 2,
  updatedAt: '2026-12-20T10:20:00.000Z',
  profile: {
    brandName: 'Bilif',
    fullName: 'Bilif Sumakul',
    kicker: 'Ruang Pribadi · Indonesia',
    statusQuote: '“Sebaik-baik ruang adalah yang memberi waktu untuk bernapas.”',
    headline: 'Bernapas pelan di antara karya, musik, dan alam.',
    lead: 'Pojok digital pribadi berisi cerita singkat, catatan harian, kurasi playlist Spotify, dan tempat untuk saling menyapa tanpa terburu-buru.',
    portraitUrl: '/src/assets/images/nature_portrait_outdoors_1797790863417.jpg',
    portraitCaption: 'Pagi berkabut di antara pohon pinus, 2026.',
    location: 'Indonesia',
    email: 'bilifsumakulw@gmail.com',
    aboutHeading: 'Mencari ketenangan dalam hal-hal yang sederhana dan nyata.',
    aboutParagraphs: [
      'Saya suka merangkai hal-hal kecil yang terasa hidup dan nyaman dinikmati—mulai dari antarmuka web bernuansa kaca lembut, fotografi alam dengan cahaya pagi, hingga playlist Spotify yang menemani perjalanan atau larut malam.',
      'Website ini dirancang seperti beranda kayu menghadap lembah berkabut: jernih, sejuk, dan bebas diatur ulang dari panel admin—mulai dari foto latar belakang, partikel udara, backsound, hingga daftar putar.',
      'Luangkan waktu sejenak: nyalakan backsound hujan di bilah bawah, dengarkan playlist di halaman Music, atau tinggalkan sapaan lewat media sosial.',
    ],
    chapters: [
      {
        id: 'ch-1',
        index: '01.',
        title: 'Alam & Fotografi',
        body: 'Menyukai udara pegunungan pagi, cahaya lembut menembus dedaunan, dan momen sunyi sebelum kota terbangun.',
      },
      {
        id: 'ch-2',
        index: '02.',
        title: 'Musik & Suasana',
        body: 'Hampir setiap waktu punya ritmenya sendiri: indie akustik untuk pagi, instrumental untuk berpikir, dan soul hangat untuk malam.',
      },
      {
        id: 'ch-3',
        index: '03.',
        title: 'Desain & Kode',
        body: 'Membangun ruang digital yang ringan, responsif, dan terasa dibuat oleh tangan manusia—bukan template seragam.',
      },
    ],
    gallery: [
      {
        id: 'gal-1',
        title: 'Kopi di Atas Awan',
        caption: 'Secangkir kopi hangat, catatan, dan headphone di beranda pagi.',
        year: '2026',
        imageUrl: '/src/assets/images/nature_coffee_canopy_1797790862612.jpg',
      },
      {
        id: 'gal-2',
        title: 'Danau Sebelum Siang',
        caption: 'Kabut tipis menyentuh permukaan air yang masih hening.',
        year: '2026',
        imageUrl: '/src/assets/images/nature_alpine_lake_1797790863159.jpg',
      },
      {
        id: 'gal-3',
        title: 'Jejak Embun',
        caption: 'Daun pakis basah selepas gerimis singkat di hutan.',
        year: '2026',
        imageUrl: '/src/assets/images/nature_moss_rain_1797790863078.jpg',
      },
    ],
    notes: [
      {
        id: 'note-1',
        title: 'Sinar Pagi di Antara Pinus',
        content: 'Kadang tidak perlu jauh-jauh mencari ide baru; cukup duduk diam lima menit mendengar angin dan musik pelan.',
        date: '20 Des 2026',
        mood: 'Refleksi',
      },
      {
        id: 'note-2',
        title: 'Playlist Baru Malam Ini',
        content: 'Menambahkan beberapa lagu indie chill dan akustik lembut untuk menemani hujan sore.',
        date: '18 Des 2026',
        mood: 'Musik',
      },
      {
        id: 'note-3',
        title: 'Merapikan Ruang Digital',
        content: 'Mendesain ulang website ini supaya terasa lebih hidup, jujur, dan mudah diganti suasananya kapan saja.',
        date: '15 Des 2026',
        mood: 'Karya',
      },
    ],
    footerNote: 'Dirancang dengan tenang oleh Bilif.',
  },
  backdrop: {
    mode: 'preset',
    imageUrl: '/src/assets/images/nature_misty_forest_1797790860214.jpg',
    blurPx: 1,
    dimOpacity: 0.36,
    kenBurns: true,
    parallax: true,
    particles: 'sun-motes',
  },
  visibility: {
    showGreetingClock: true,
    showJournalNotes: true,
    showGallery: true,
    showChapters: true,
    showStatusQuote: true,
  },
  backsound: {
    sourceType: 'ambient',
    ambientPreset: 'rain-glass',
    customUrl: '',
    uploadedFilename: '',
    trackLabel: 'Hujan di Jendela',
    volume: 0.38,
    loop: true,
    autoStartOnInteract: false,
    sfxEnabled: true,
    sfxVolume: 0.45,
  },
  playlists: [
    {
      id: 'pl-chill',
      title: 'Late Night Forest',
      subtitle: 'Indie chill, ambient R&B, dan instrumen hangat untuk menemani malam.',
      mood: 'Malam Tenang',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
      durationNote: 'Spotify Curated',
      featured: true,
    },
    {
      id: 'pl-focus',
      title: 'Rainy Cabin Focus',
      subtitle: 'Alunan lo-fi dan piano minimalis saat bekerja atau membaca.',
      mood: 'Fokus & Kerja',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
      durationNote: 'Instrumental',
    },
    {
      id: 'pl-morning',
      title: 'Morning Coffee Mist',
      subtitle: 'Akustik hangat dan jazz ringan untuk membuka pagi di beranda.',
      mood: 'Pagi Hangat',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX0SM0LYsmbMT',
      durationNote: 'Jazz & Acoustic',
    },
  ],
  socialLinks: [
    {
      id: 'soc-ig',
      platform: 'instagram',
      label: 'Instagram',
      handle: '@bilifsumakul',
      url: 'https://instagram.com',
      description: 'Potret alam, perjalanan singkat, dan sudut cahaya pagi.',
    },
    {
      id: 'soc-spotify',
      platform: 'spotify',
      label: 'Spotify',
      handle: 'Bilif Playlists',
      url: 'https://open.spotify.com',
      description: 'Daftar putar lengkap yang selalu diperbarui tiap musim.',
    },
    {
      id: 'soc-tiktok',
      platform: 'tiktok',
      label: 'TikTok',
      handle: '@bilifsumakul',
      url: 'https://tiktok.com',
      description: 'Cuplikan suasana, musik pilihan, dan cerita pendek.',
    },
    {
      id: 'soc-youtube',
      platform: 'youtube',
      label: 'YouTube',
      handle: 'Bilif Studio',
      url: 'https://youtube.com',
      description: 'Visual tenang, sesi musik, dan catatan perjalanan.',
    },
    {
      id: 'soc-github',
      platform: 'github',
      label: 'GitHub',
      handle: '@bilifsumakul',
      url: 'https://github.com',
      description: 'Eksperimen antarmuka web dan proyek kecil lainnya.',
    },
    {
      id: 'soc-email',
      platform: 'email',
      label: 'Email',
      handle: 'bilifsumakulw@gmail.com',
      url: 'mailto:bilifsumakulw@gmail.com',
      description: 'Untuk kolaborasi, sapaan hangat, atau obrolan proyek.',
    },
  ],
  theme: {
    atmosphere: 'misty-forest',
    frost: 'balanced',
    pointerRefraction: true,
    reduceMotion: false,
  },
};
