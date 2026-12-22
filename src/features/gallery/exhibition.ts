export type Position = { x: number; y: number };

const exhibitionArtist = '프리츠 타울로';
const commons = 'https://commons.wikimedia.org/wiki/File:';
const uploads = 'https://upload.wikimedia.org/wikipedia/commons';

const thaulowArtworks: Artwork[] = [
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
];

export type Artwork = {
  id: string;
  title: string;
  artist: string;
  year: string;
  description: string;
  image: string;
  source: string;
  visitor: string;
  visitorColor: string;
  comment: string;
};

type Exhibition = {
  id: string;
  name: string;
  color: string;
  artworks: Artwork[];
};

export const exhibitions: Exhibition[] = [
  {
    id: 'thaulow',
    name: '프리츠 타울로실',
    color: '#445a56',
    artworks: thaulowArtworks,
  },
  {
    id: 'lee',
    name: '이중섭실',
    color: '#6b573f',
    artworks: [
      {
        id: 'white-ox',
        title: '흰 소',
        artist: '이중섭',
        year: '1954',
        description:
          '고개를 숙인 흰 소의 등과 다리를 따라가 보세요. 굵게 휘어진 선이 한 발을 내딛는 순간을 붙잡고 있어요.',
        image: `${uploads}/7/75/White_Ox_%281954%29_-_Lee_Jung_Seob.jpg`,
        source: `${commons}White_Ox_(1954)_-_Lee_Jung_Seob.jpg`,
        visitor: '하준',
        visitorColor: '#735c91',
        comment: '발보다 등이 먼저 움직이는 듯 보여요.',
      },
      {
        id: 'family-on-the-road',
        title: '길 떠나는 가족',
        artist: '이중섭',
        year: '1954',
        description:
          '소가 끄는 수레에 가족이 올라탔어요. 수레 안팎 인물들의 자세와 손짓을 하나씩 살펴보세요.',
        image:
          'https://image.chosun.com/sitedata/image/201605/19/2016051900131_1.jpg',
        source:
          'https://art.chosun.com/site/data/html_dir/2016/05/19/2016051900364.html',
        visitor: '채원',
        visitorColor: '#a35b4d',
        comment: '수레에 탄 가족이 어디로 가는지 상상하게 돼요.',
      },
    ],
  },
  {
    id: 'kahlo',
    name: '프리다 칼로실',
    color: '#79454e',
    artworks: [
      {
        id: 'velvet-dress',
        title: '벨벳 드레스를 입은 자화상',
        artist: '프리다 칼로',
        year: '1926',
        description:
          '짙은 붉은색 옷과 어두운 배경 사이로 얼굴과 손이 밝게 떠올라요. 배경의 물결무늬가 어디에서 시작해 어디로 이어지는지 살펴보세요.',
        image:
          'https://images.squarespace-cdn.com/content/v1/6694c2db2145ed3febe82fff/917c458e-babc-420c-8046-5d82aab88c35/Frida%2BKahlo%2B-%2BSelf-Portrait%2BWith%2BVelvet%2BDress.jpg',
        source:
          'https://www.numeronetherlands.com/art-culture/frida-the-making-of-an-icon-becomes-the-highest-pre-selling-exhibition-in-tate-modern-history',
        visitor: '유진',
        visitorColor: '#5b7098',
        comment: '어두운 배경에서도 손과 시선이 또렷하게 보여요.',
      },
      {
        id: 'thorn-necklace',
        title: '가시 목걸이와 벌새가 있는 자화상',
        artist: '프리다 칼로',
        year: '1940',
        description:
          '나뭇잎 사이로 원숭이와 검은 고양이가 나타나요. 얼굴의 차분한 표정과 목을 두른 가시를 함께 바라보세요.',
        image:
          'https://uploads0.wikiart.org/images/magdalena-carmen-frieda-kahlo-y-calder%C3%B3n-de-rivera/self-portrait-with-necklace-of-thorns-1940.jpg',
        source:
          'https://www.wikiart.org/en/frida-kahlo/self-portrait-with-necklace-of-thorns-1940',
        visitor: '예린',
        visitorColor: '#6a7c4e',
        comment:
          '처음엔 얼굴만 보였는데, 보고 있을수록 주변 동물들이 눈에 들어와요.',
      },
    ],
  },
  {
    id: 'picasso',
    name: '피카소실',
    color: '#435677',
    artworks: [
      {
        id: 'old-guitarist',
        title: '늙은 기타리스트',
        artist: '파블로 피카소',
        year: '1903–1904',
        description:
          '푸른색으로 가라앉은 화면에서 기타만 따뜻한 갈색으로 보여요. 길게 늘어진 팔과 기타의 둥근 윤곽을 비교해 보세요.',
        image:
          'https://images.bonnier.cloud/files/his/production/2022/05/02154141/picasso-blauwe-periode.jpeg',
        source: 'https://www.artic.edu/artworks/28067/the-old-guitarist',
        visitor: '도윤',
        visitorColor: '#927656',
        comment: '기타의 색이 따뜻해서 거기에 계속 시선이 가요.',
      },
      {
        id: 'frugal-repast',
        title: '검소한 식사',
        artist: '파블로 피카소',
        year: '1904',
        description:
          '병과 잔이 놓인 식탁 앞에 두 사람이 앉아 있어요. 가느다란 선으로 묘사된 두 사람의 손과 서로 다른 시선을 살펴보세요.',
        image:
          'https://uploads3.wikiart.org/images/pablo-picasso/a-simple-meal-1904.jpg%21Large.jpg',
        source: 'https://www.wikiart.org/en/pablo-picasso/a-simple-meal-1904',
        visitor: '민서',
        visitorColor: '#946985',
        comment: '바로 옆에 앉아 있는데 서로 다른 곳을 보고 있네요.',
      },
    ],
  },
  {
    id: 'monet',
    name: '모네실',
    color: '#4d6970',
    artworks: [
      {
        id: 'water-lilies-1906',
        title: '수련',
        artist: '클로드 모네',
        year: '1906',
        description:
          '수련잎 사이로 밝고 어두운 색이 번져요. 물 위의 잎과 물에 비친 풍경이 어디에서 만나는지 살펴보세요.',
        image: `${uploads}/a/aa/Claude_Monet_-_Water_Lilies_-_1906%2C_Ryerson.jpg`,
        source: `${commons}Claude_Monet_-_Water_Lilies_-_1906,_Ryerson.jpg`,
        visitor: '지우',
        visitorColor: '#4c8068',
        comment: '물에 비친 하늘과 수련잎이 같은 평면에 떠 있는 것 같아요.',
      },
      {
        id: 'water-lily-bridge',
        title: '수련 연못 위의 다리',
        artist: '클로드 모네',
        year: '1899',
        description:
          '녹색 다리 아래로 작은 수련꽃이 흩어져 있어요. 다리의 단단한 곡선과 연못의 짧고 흩어진 붓질을 비교해 보세요.',
        image: `${uploads}/1/1d/The_Water-Lily_Pond_1899_Claude_Monet_Metropolitan.jpg`,
        source: 'https://www.metmuseum.org/art/collection/search/437127',
        visitor: '수현',
        visitorColor: '#866c58',
        comment: '다리를 따라가던 시선이 아래쪽 분홍색 꽃에서 멈춰요.',
      },
    ],
  },
];
