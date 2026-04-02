import { Product } from '../components/ProductCard';

const generateProducts = (): Product[] => {
  const products: Product[] = [];
  const categories = ['Pop', 'Rock', 'Jazz', 'Classical', 'Electronic', 'World Music'];
  
  const baseTitles = [
    'Midnight Jazz', 'Neon Symphony', 'Echoes of Earth', 'Electric Dreams', 'Acoustic Soul',
    'Urban Rhythm', 'Desert Mirage', 'Ocean Lullaby', 'Galactic Groove', 'Vintage Vibes',
    'Crimson Chords', 'Sapphire Serenade', 'Golden Harmonies', 'Silver Strings', 'Bronze Beats',
    'Crystal Crescendo', 'Velvet Voices', 'Iron Riffs', 'Platinum Pop', 'Diamond Dance',
    'Lunar Lullabies', 'Solar Sonatas', 'Stellar Symphony', 'Cosmic Chorus', 'Nebula Notes',
    'Earthly Echoes', 'Wind Whispers', 'Fire Frequencies', 'Water Waves', 'Spirit Sounds',
    'City Sirens', 'Country Crossroads', 'Mountain Melodies', 'Valley Voices', 'Forest Frequencies',
    'Jungle Jams', 'Desert Drums', 'Tundra Tracks', 'Island Instruments', 'Global Grooves',
    'Future Frequencies', 'Retro Rhythms', 'Classic Chords', 'Modern Melodies', 'Timeless Tracks',
    'Eternal Echoes', 'Infinite Instruments', 'Boundless Beats', 'Limitless Lyrics', 'Universal Unplugged'
  ];

  for (let i = 0; i < 50; i++) {
    products.push({
      id: (i + 1).toString(),
      title: baseTitles[i] || `Album ${i + 1}`,
      description: `Global Music Collection - ${baseTitles[i] || `Album ${i + 1}`}. A masterpiece of sound and rhythm, featuring unique cover art.`,
      price: 15 + (i % 10) * 2,
      // 使用 loremflickr 获取包含 album/music 关键词的图片，模拟 CD 封面
      imageUrl: `https://loremflickr.com/800/800/album,music?lock=${i + 100}`,
      category: categories[i % categories.length],
      isHot: i % 5 === 0
    });
  }
  return products;
};

export const MOCK_PRODUCTS: Product[] = generateProducts();
