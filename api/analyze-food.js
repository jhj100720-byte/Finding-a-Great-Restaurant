const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLERGENS = ['난류', '우유', '갑각류', '땅콩', '견과류', '대두', '밀', '생선', '돼지고기', '닭고기'];
const CATEGORIES = ['한식', '일식', '중식', '양식', '동남아', '기타'];

function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function cleanText(value, max = 500) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { error: 'POST 요청만 허용됩니다.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json(res, 500, { error: '서버에 GEMINI_API_KEY 환경변수가 설정되지 않았습니다.' });

  try {
    const { imageBase64, mimeType, quantityGrams, servingGrams } = req.body || {};
    if (!ALLOWED_MIME_TYPES.has(mimeType)) return json(res, 400, { error: 'JPG, PNG, WEBP 이미지만 분석할 수 있습니다.' });
    if (typeof imageBase64 !== 'string' || !imageBase64 || imageBase64.length > 4_300_000) {
      return json(res, 400, { error: '이미지가 없거나 파일이 너무 큽니다. 3MB 이하의 이미지를 사용해 주세요.' });
    }
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) return json(res, 400, { error: '이미지 데이터 형식이 올바르지 않습니다.' });

    const quantity = Number(quantityGrams);
    const serving = Number(servingGrams);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 5000 || !Number.isFinite(serving) || serving < 1 || serving > 2000) {
      return json(res, 400, { error: '음식 총중량은 1~5000g, 1인분 기준은 1~2000g 범위로 입력해 주세요.' });
    }

    const prompt = `너는 음식 사진을 분석하는 영양 정보 보조 AI다. 사진만으로 음식의 실제 중량, 조리법, 소스 양, 숨은 재료를 확정할 수 없다는 점을 지켜라.
사용자가 입력한 음식 총중량은 ${quantity}g이고, 1인분 기준 중량은 ${serving}g이다. 이 중량을 사용해 영양소를 추정하되, 사진과 입력만으로 알 수 없는 값은 합리적인 추정치로 표시한다. 영양소 수치는 입력된 총중량(${quantity}g) 전체에 대한 값으로 반환한다.
사진에 보이지 않는 재료를 단정하지 말고, 확인할 수 없는 알레르기 유발 성분은 allergens에 확정적으로 넣지 말며 uncertaintyNote에 반드시 확인 필요라고 적는다. 알레르기 안전 여부를 보증하지 마라.
반드시 JSON 객체만 반환한다. 다음 필드를 모두 포함한다:
{
 "name": string,
 "category": "한식"|"일식"|"중식"|"양식"|"동남아"|"기타",
 "quantityGrams": number,
 "servingGrams": number,
 "calories": number,
 "carbs": number,
 "protein": number,
 "fat": number,
 "taste": string,
 "ingredients": string[],
 "allergens": string[],
 "allergyNote": string,
 "uncertaintyNote": string
}
calories는 kcal, 탄수화물/단백질/지방은 g 단위다. 숫자는 음수가 아닌 숫자만 사용한다. ingredients는 추정 재료를 최대 12개, allergens는 다음 목록에 있는 항목만 사용한다: ${ALLERGENS.join(', ')}. allergyNote에는 제품 포장지, 식당의 공식 원재료표 및 조리 담당자에게 확인하라고 안내한다. uncertaintyNote에는 사진으로 확인할 수 없는 중량·조리법·소스·숨은 재료의 한계를 설명한다.`;

    const googleResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: imageBase64 } }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      }),
    });

    const payload = await googleResponse.json();
    if (!googleResponse.ok) {
      const message = payload?.error?.message || 'Gemini 분석 요청에 실패했습니다.';
      return json(res, googleResponse.status === 429 ? 429 : 502, { error: message });
    }

    const raw = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!raw) return json(res, 502, { error: 'AI 응답에 분석 결과가 없습니다.' });

    let parsed;
    try {
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      parsed = JSON.parse(cleaned);
    } catch {
      return json(res, 502, { error: 'AI 응답을 JSON으로 해석하지 못했습니다. 다시 분석해 주세요.' });
    }

    const numericFields = ['calories', 'carbs', 'protein', 'fat'];
    const validNumbers = numericFields.every((key) => Number.isFinite(parsed[key]) && parsed[key] >= 0 && parsed[key] <= 10000);
    const validArrays = Array.isArray(parsed.ingredients) && parsed.ingredients.length <= 12 && parsed.ingredients.every((item) => typeof item === 'string')
      && Array.isArray(parsed.allergens) && parsed.allergens.every((item) => ALLERGENS.includes(item));
    if (typeof parsed.name !== 'string' || !parsed.name.trim() || !CATEGORIES.includes(parsed.category)
      || !validNumbers || !validArrays || typeof parsed.taste !== 'string'
      || typeof parsed.allergyNote !== 'string' || typeof parsed.uncertaintyNote !== 'string') {
      return json(res, 502, { error: 'AI가 반환한 데이터의 필수 항목 또는 자료형이 올바르지 않습니다. 다시 분석해 주세요.' });
    }

    return json(res, 200, {
      result: {
        name: cleanText(parsed.name, 100),
        category: parsed.category,
        quantityGrams: quantity,
        servingGrams: serving,
        calories: parsed.calories,
        carbs: parsed.carbs,
        protein: parsed.protein,
        fat: parsed.fat,
        taste: cleanText(parsed.taste, 1000),
        ingredients: parsed.ingredients.map((item) => cleanText(item, 80)).filter(Boolean),
        allergens: [...new Set(parsed.allergens)],
        allergyNote: cleanText(parsed.allergyNote, 1000),
        uncertaintyNote: cleanText(parsed.uncertaintyNote, 1000),
        isEstimate: true,
      },
    });
  } catch (error) {
    console.error('Food image analysis failed:', error);
    return json(res, 500, { error: '서버에서 음식 사진을 분석하는 중 오류가 발생했습니다.' });
  }
}
