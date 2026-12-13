const SEARCH_TERMS = {
  'kr-1': 'dolsot bibimbap Korean food',
  'kr-2': 'kimchi jjigae pork tofu stew',
  'kr-3': 'Korean bulgogi beef',
  'kr-4': 'sundubu jjigae Korean soft tofu stew',
  'kr-5': 'samgyetang Korean ginseng chicken soup',
  'kr-6': 'japchae Korean glass noodles',
  'kr-7': 'jeyuk bokkeum Korean spicy pork',
  'kr-8': 'mul naengmyeon Korean cold noodles',
  'kr-9': 'haemul pajeon Korean seafood pancake',
  'kr-10': 'Korean miyeok guk seaweed soup',
  'jp-1': 'Japanese sushi platter nigiri',
  'jp-2': 'tonkotsu ramen pork broth',
  'jp-3': 'Japanese tonkatsu pork cutlet set',
  'jp-4': 'sake don salmon rice bowl',
  'jp-5': 'katsudon Japanese pork cutlet rice bowl',
  'jp-6': 'zaru soba Japanese cold buckwheat noodles',
  'jp-7': 'tempura udon shrimp',
  'jp-8': 'karaage don Japanese fried chicken rice bowl',
  'jp-9': 'Japanese curry rice',
  'jp-10': 'okonomiyaki Japanese savory pancake',
  'cn-1': 'jajangmyeon black bean noodles',
  'cn-2': 'jjamppong Korean Chinese seafood noodle soup',
  'cn-3': 'malatang Chinese spicy hot pot',
  'cn-4': 'tangsuyuk sweet sour pork',
  'cn-5': 'shrimp egg fried rice',
  'cn-6': 'mapo tofu rice bowl',
  'cn-7': 'kung pao chicken Chinese food',
  'cn-8': 'yurinji Japanese Chinese fried chicken salad',
  'cn-9': 'mala xiang guo Chinese stir fry',
  'cn-10': 'xiaolongbao soup dumplings',
  'ws-1': 'steak roasted vegetables plate',
  'ws-2': 'spaghetti carbonara pasta',
  'ws-3': 'margherita pizza',
  'ws-4': 'salmon avocado salad bowl',
  'ws-5': 'cheeseburger french fries',
  'ws-6': 'mushroom risotto',
  'ws-7': 'spaghetti aglio e olio',
  'ws-8': 'eggs benedict brunch',
  'ws-9': 'chicken pesto panini',
  'ws-10': 'gambas al ajillo garlic shrimp',
  'sea-1': 'Vietnamese pho bo beef noodle soup',
  'sea-2': 'pad thai shrimp noodles',
  'sea-3': 'bun cha Hanoi grilled pork noodles',
  'sea-4': 'nasi goreng Indonesian fried rice',
  'sea-5': 'pu phat phong curry crab curry',
  'sea-6': 'tom yum kung Thai soup',
  'sea-7': 'som tam Thai green papaya salad',
  'sea-8': 'banh mi Vietnamese sandwich',
  'sea-9': 'pad kra pao moo Thai basil pork rice',
  'sea-10': 'Hainanese chicken rice Singapore',
};

function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return json(res, 405, { error: 'GET 요청만 허용됩니다.' });
  }

  const id = typeof req.query?.id === 'string' ? req.query.id.slice(0, 32) : '';
  const suppliedName = typeof req.query?.name === 'string' ? req.query.name.slice(0, 80) : '';
  const searchTerm = SEARCH_TERMS[id] || suppliedName;
  if (!searchTerm) return json(res, 400, { error: '음식 정보가 없습니다.' });

  try {
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: `filetype:bitmap ${searchTerm}`,
      gsrnamespace: '6',
      gsrlimit: '8',
      prop: 'imageinfo',
      iiprop: 'url',
      iiurlwidth: '1000',
      format: 'json',
      origin: '*',
    });
    const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { 'User-Agent': 'SmartFoodRecommender/1.0 (food image fallback)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return json(res, 502, { error: '대체 이미지 검색에 실패했습니다.' });

    const data = await response.json();
    const pages = Object.values(data?.query?.pages || {});
    const candidate = pages.find((page) => page?.imageinfo?.[0]?.thumburl || page?.imageinfo?.[0]?.url);
    const imageUrl = candidate?.imageinfo?.[0]?.thumburl || candidate?.imageinfo?.[0]?.url;
    if (!imageUrl) return json(res, 404, { error: '대체 이미지를 찾지 못했습니다.' });

    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(302).setHeader('Location', imageUrl);
    return res.end();
  } catch {
    return json(res, 502, { error: '대체 이미지 검색 중 오류가 발생했습니다.' });
  }
}
