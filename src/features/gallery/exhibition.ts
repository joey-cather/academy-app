export type Position = { x: number; y: number };

export const exhibitionArtist = '프리츠 타울로';
const commons = 'https://commons.wikimedia.org/wiki/File:';
const uploads = 'https://upload.wikimedia.org/wikipedia/commons';

export const artworks = [
  {
    id: 'winter-at-the-river-simoa',
    title: '시모아강의 겨울',
    artist: exhibitionArtist,
    year: '1883',
    description:
      '눈 덮인 강둑과 어두운 물길이 맞닿는 겨울 풍경이에요. 눈의 밝고 고른 면과 물 위에서 흔들리는 반사가 어떻게 대비되는지 살펴보세요.',
    image: `${uploads}/3/34/Frits_Thaulow_-_Winter_at_the_River_Simoa_-_NG.M.01711_-_National_Museum_of_Art%2C_Architecture_and_Design.jpg`,
    source: `${commons}Frits_Thaulow_-_Winter_at_the_River_Simoa_-_NG.M.01711_-_National_Museum_of_Art,_Architecture_and_Design.jpg`,
    visitor: '서윤',
    visitorColor: '#b76655',
    comment: '눈 덮인 강둑은 고요한데, 물 쪽은 계속 움직이는 것처럼 보여요.',
  },
  {
    id: 'water-mill',
    title: '물방앗간',
    artist: exhibitionArtist,
    year: '1892',
    description:
      '물가에 늘어선 방앗간 건물 앞을 물이 흘러가요. 단단한 건물의 윤곽과 짧은 붓질로 표현된 물결을 번갈아 보세요.',
    image: `${uploads}/9/9b/Fritz_Thaulow_Watermill_1892.jpg`,
    source: 'https://www.philamuseum.org/objects/101776',
    visitor: '민준',
    visitorColor: '#477965',
    comment: '건물보다 앞쪽의 물결에 먼저 눈이 가요.',
  },
  {
    id: 'picquigny',
    title: '피키니',
    artist: exhibitionArtist,
    year: '1899',
    description:
      '프랑스 솜강가의 마을 피키니를 위에서 내려다본 풍경이에요. 강의 소용돌이와 수면에 비친 빛이 화면 앞쪽으로 시선을 끌어요.',
    image:
      'https://collectionapi.metmuseum.org/api/collection/v1/iiif/852668/2049293/main-image',
    source: 'https://www.metmuseum.org/art/collection/search/852668',
    visitor: '지안',
    visitorColor: '#58678d',
    comment: '강의 밝은 부분을 따라 눈을 움직이게 돼요.',
  },
] as const;

export type Artwork = (typeof artworks)[number];
