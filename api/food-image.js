const SEARCH_TERMS = {
  'jp-4': ['salmon donburi', 'salmon rice bowl', 'sashimi rice bowl'],
  'jp-6': ['zaru soba', 'Japanese cold soba noodles'],
  'cn-2': ['jjamppong seafood noodle soup', 'Korean Chinese seafood noodles'],
  'cn-9': ['mala xiang guo', 'mala xiangguo Chinese stir fry'],
  'ws-9': ['chicken pesto panini', 'chicken panini', 'pesto panini sandwich'],
  'sea-4': ['nasi goreng', 'Indonesian fried rice'],
  'sea-5': ['pu phat phong kari', 'soft shell crab curry Thai'],
  'sea-9': ['pad kra pao pork', 'phat kaphrao minced pork rice', 'Thai basil pork rice'],
};

function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function commonsApi(params) {
  const url = `https://commons.wikimedia.org/w/api.php?${params}`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'SmartFoodRecommender/1.1 (https://www.mediawiki.org/wiki/API:Etiquette)',
      'Accept': 'application/json',
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Wikimedia API returned ${response.status}`);
  return response.json();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return json(res, 405, { error: 'GET 요청만 허용됩니다.' });
  }

  const id = typeof req.query?.id === 'string' ? req.query.id.slice(0, 32) : '';
  const suppliedName = typeof req.query?.name === 'string' ? req.query.name.slice(0, 80) : '';
  const searchTerms = SEARCH_TERMS[id] || (suppliedName ? [suppliedName] : []);
  if (!searchTerms.length) return json(res, 400, { error: '음식 정보가 없습니다.' });

  try {
    // Search only the Wikimedia Commons file namespace. Avoid the old
    // `filetype:bitmap` modifier, which could return zero results for valid dishes.
    let pageIds = [];
    for (const searchTerm of searchTerms) {
      const searchParams = new URLSearchParams({
        action: 'query',
        list: 'search',
        srnamespace: '6',
        srsearch: searchTerm,
        srlimit: '12',
        format: 'json',
        origin: '*',
      });
      const searchData = await commonsApi(searchParams);
      pageIds = (searchData?.query?.search || []).map((item) => item.pageid).filter(Boolean);
      if (pageIds.length) break;
    }
    if (!pageIds.length) {
      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
      return json(res, 404, { error: '대체 이미지를 찾지 못했습니다.' });
    }

    const imageParams = new URLSearchParams({
      action: 'query',
      pageids: pageIds.join('|'),
      prop: 'imageinfo',
      iiprop: 'url|mime',
      iiurlwidth: '1000',
      format: 'json',
      origin: '*',
    });
    const imageData = await commonsApi(imageParams);
    const pages = Object.values(imageData?.query?.pages || {});
    const candidate = pages.find((page) => {
      const info = page?.imageinfo?.[0];
      return info && /^image\/(jpeg|png|webp)$/i.test(info.mime || '') && (info.thumburl || info.url);
    });
    const imageUrl = candidate?.imageinfo?.[0]?.thumburl || candidate?.imageinfo?.[0]?.url;
    if (!imageUrl) {
      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
      return json(res, 404, { error: '사용할 수 있는 음식 이미지를 찾지 못했습니다.' });
    }

    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(302).setHeader('Location', imageUrl);
    return res.end();
  } catch (error) {
    console.error('Food image fallback failed:', error?.message || error);
    return json(res, 502, { error: '대체 이미지 검색 중 오류가 발생했습니다.' });
  }
}
