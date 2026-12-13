import React, { useState, useEffect, useMemo } from 'react';
import {
  Utensils, Sparkles, Scale, Camera, Heart, AlertTriangle, Search,
  Filter, ShieldAlert, CheckCircle2, RefreshCw, Plus, Download, Upload,
  Trash2, Info, Flame, ChevronRight, X, SlidersHorizontal, Database
} from 'lucide-react';
import { INITIAL_FOOD_DATABASE, ALLERGY_OPTIONS, CATEGORIES } from './data/foodDatabase';

const STORAGE_KEYS = {
  FOODS: 'sfr_custom_foods_v1',
  LIKED: 'sfr_liked_ids_v1',
  VIEWS: 'sfr_view_counts_v1',
  ALLERGIES: 'sfr_user_allergies_v1',
  EXCLUDE_ALLERGY: 'sfr_exclude_allergy_v1',
  DIET: 'sfr_diet_profile_v1',
};

function loadStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

const CATEGORY_THEMES = {
  한식: { bg: 'from-amber-100 via-orange-100 to-rose-100', badge: 'bg-orange-600/90 text-white', accent: 'text-orange-800' },
  일식: { bg: 'from-sky-100 via-indigo-100 to-slate-100', badge: 'bg-indigo-600/90 text-white', accent: 'text-indigo-800' },
  중식: { bg: 'from-red-100 via-amber-100 to-yellow-100', badge: 'bg-red-600/90 text-white', accent: 'text-red-800' },
  양식: { bg: 'from-emerald-100 via-teal-100 to-amber-100', badge: 'bg-emerald-700/90 text-white', accent: 'text-emerald-900' },
  동남아: { bg: 'from-lime-100 via-emerald-100 to-yellow-100', badge: 'bg-teal-600/90 text-white', accent: 'text-teal-900' },
};

function FoodImage({ food, className = '', compact = false }) {
  const [imgFailed, setImgFailed] = useState(false);
  const fallbackSrc = food?.id
    ? `/api/food-image?id=${encodeURIComponent(food.id)}&name=${encodeURIComponent(food?.name || '')}`
    : '';
  const [imageSrc, setImageSrc] = useState(food?.image || fallbackSrc);

  useEffect(() => {
    setImgFailed(false);
    setImageSrc(food?.image || fallbackSrc);
  }, [food?.image, food?.id, fallbackSrc]);

  const theme = CATEGORY_THEMES[food?.category] || CATEGORY_THEMES['한식'];

  if (imgFailed || !imageSrc) {
    return (
      <div
        className={`bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center text-center select-none p-2 ${className}`}
        role="img"
        aria-label={food?.name || '음식 일러스트'}
      >
        <span className={compact ? 'text-3xl leading-none' : 'text-5xl leading-none drop-shadow-sm'}>
          {food?.emoji || '🍽️'}
        </span>
        {!compact && (
          <>
            <span className={`mt-2 text-xs font-extrabold line-clamp-1 px-2 ${theme.accent}`}>
              {food?.name}
            </span>
            <span className={`mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${theme.badge}`}>
              {food?.category} 전용 일러스트
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <img
      alt={food.name}
      loading="lazy"
      onError={() => {
        if (fallbackSrc && imageSrc !== fallbackSrc) {
          setImageSrc(fallbackSrc);
        } else {
          setImgFailed(true);
        }
      }}
      src={imageSrc}
      className={className}
    />
  );
}

export default function App() {
  // Navigation & Modal States
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'roulette' | 'diet' | 'ai-scan'
  const [selectedFood, setSelectedFood] = useState(null);
  const [showAllergyModal, setShowAllergyModal] = useState(false);
  const [showDataModal, setShowDataModal] = useState(false);

  // Persistent Data States (localStorage)
  const [foods, setFoods] = useState(() => {
    const savedFoods = loadStorage(STORAGE_KEYS.FOODS, INITIAL_FOOD_DATABASE);
    const repairedImageIds = new Set(['jp-4', 'jp-6', 'cn-2', 'cn-9', 'ws-9', 'sea-4', 'sea-5', 'sea-9']);
    const latestById = new Map(INITIAL_FOOD_DATABASE.map((item) => [item.id, item]));
    // Refresh only the eight affected image fields, including data already saved in localStorage.
    return savedFoods.map((item) => repairedImageIds.has(item.id) && latestById.has(item.id)
      ? { ...item, image: '' }
      : item);
  });
  const [likedIds, setLikedIds] = useState(() => loadStorage(STORAGE_KEYS.LIKED, ['kr-1', 'jp-4', 'ws-4']));
  const [viewCounts, setViewCounts] = useState(() => loadStorage(STORAGE_KEYS.VIEWS, {}));
  const [userAllergies, setUserAllergies] = useState(() => loadStorage(STORAGE_KEYS.ALLERGIES, []));
  const [excludeAllergyItems, setExcludeAllergyItems] = useState(() => loadStorage(STORAGE_KEYS.EXCLUDE_ALLERGY, true));
  const [dietProfile, setDietProfile] = useState(() =>
    loadStorage(STORAGE_KEYS.DIET, {
      isDietMode: false,
      gender: 'female',
      age: 28,
      height: 165,
      weight: 58,
      activity: 1.375,
    })
  );

  // Sync to localStorage
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.FOODS, JSON.stringify(foods)); }, [foods]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.LIKED, JSON.stringify(likedIds)); }, [likedIds]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.VIEWS, JSON.stringify(viewCounts)); }, [viewCounts]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.ALLERGIES, JSON.stringify(userAllergies)); }, [userAllergies]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.EXCLUDE_ALLERGY, JSON.stringify(excludeAllergyItems)); }, [excludeAllergyItems]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.DIET, JSON.stringify(dietProfile)); }, [dietProfile]);

  // Explore Filters
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');

  // Roulette States
  const [rouletteCategory, setRouletteCategory] = useState('전체');
  const [usePreferenceWeight, setUsePreferenceWeight] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rouletteResult, setRouletteResult] = useState(null);
  const [spinningPreview, setSpinningPreview] = useState(null);

  // AI Photo Analysis States
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState('');
  const [quantityGrams, setQuantityGrams] = useState('350');
  const [servingGrams, setServingGrams] = useState('200');
  const [isEditingAiResult, setIsEditingAiResult] = useState(false);

  // New Food Form State
  const [newFood, setNewFood] = useState({
    name: '',
    category: '한식',
    calories: 500,
    carbs: 50,
    protein: 25,
    fat: 15,
    taste: '',
    ingredientsText: '',
    allergens: [],
    allergyNote: '',
    image: '',
  });

  // Helper: Check if food contains user's allergies
  const getMatchedAllergies = (food) => {
    if (!userAllergies.length || !food.allergens) return [];
    return food.allergens.filter((a) => userAllergies.includes(a));
  };

  // Filtered foods for Explore tab
  const filteredFoods = useMemo(() => {
    return foods.filter((food) => {
      const matchCat = selectedCategory === '전체' || food.category === selectedCategory;
      const matchSearch =
        food.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        food.ingredients.some((ing) => ing.toLowerCase().includes(searchQuery.toLowerCase())) ||
        food.taste.toLowerCase().includes(searchQuery.toLowerCase());
      const matchedAllergies = getMatchedAllergies(food);
      const passAllergy = !excludeAllergyItems || matchedAllergies.length === 0;
      return matchCat && matchSearch && passAllergy;
    });
  }, [foods, selectedCategory, searchQuery, userAllergies, excludeAllergyItems]);

  // Toggle Like
  const toggleLike = (id, e) => {
    if (e) e.stopPropagation();
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  // Open Detail & Increment View Count
  const handleOpenDetail = (food) => {
    setSelectedFood(food);
    setViewCounts((prev) => ({
      ...prev,
      [food.id]: (prev[food.id] || 0) + 1,
    }));
  };

  // Toggle User Allergy
  const toggleUserAllergy = (allergyId) => {
    setUserAllergies((prev) =>
      prev.includes(allergyId) ? prev.filter((a) => a !== allergyId) : [...prev, allergyId]
    );
  };

  // Diet Calorie Calculation (Mifflin-St Jeor)
  const dietStats = useMemo(() => {
    const { gender, age, height, weight, activity } = dietProfile;
    const bmr =
      gender === 'male'
        ? 10 * weight + 6.25 * height - 5 * age + 5
        : 10 * weight + 6.25 * height - 5 * age - 161;
    const tdee = Math.round(bmr * activity);
    const targetDaily = Math.max(1200, Math.round(tdee - 450)); // Safe deficit ~450kcal
    const perMeal = Math.round(targetDaily / 3);
    return {
      bmr: Math.round(bmr),
      tdee,
      targetDaily,
      perMeal,
    };
  }, [dietProfile]);

  // Safe foods pool for recommendations
  const safeFoodsPool = useMemo(() => {
    return foods.filter((f) => {
      if (!excludeAllergyItems) return true;
      return getMatchedAllergies(f).length === 0;
    });
  }, [foods, userAllergies, excludeAllergyItems]);

  // Diet recommended single dishes & 3-meal combo
  const dietRecommendations = useMemo(() => {
    const maxKcal = dietStats.perMeal + 80;
    const suitable = safeFoodsPool
      .filter((f) => f.calories <= maxKcal)
      .sort((a, b) => b.protein / b.calories - a.protein / a.calories);

    const breakfastPool = safeFoodsPool.filter((f) => f.calories <= dietStats.targetDaily * 0.3);
    const lunchPool = safeFoodsPool.filter(
      (f) => f.calories > dietStats.targetDaily * 0.3 && f.calories <= dietStats.targetDaily * 0.42
    );
    const dinnerPool = safeFoodsPool.filter((f) => f.calories <= dietStats.targetDaily * 0.32);

    const pickOne = (arr, fallbackIdx = 0) =>
      arr.length > 0 ? arr[fallbackIdx % arr.length] : safeFoodsPool[fallbackIdx % Math.max(1, safeFoodsPool.length)];

    return {
      suitableDishes: suitable.slice(0, 8),
      mealPlan: {
        breakfast: pickOne(breakfastPool, 0),
        lunch: pickOne(lunchPool, 1),
        dinner: pickOne(dinnerPool, 2),
      },
    };
  }, [safeFoodsPool, dietStats]);

  // Weighted Random Spin
  const handleSpinRoulette = () => {
    let pool = safeFoodsPool.filter((f) => rouletteCategory === '전체' || f.category === rouletteCategory);
    if (dietProfile.isDietMode) {
      const dietFiltered = pool.filter((f) => f.calories <= dietStats.perMeal + 100);
      if (dietFiltered.length > 0) pool = dietFiltered;
    }

    if (pool.length === 0) {
      alert('조건에 맞는 음식이 없습니다. 알레르기 필터나 카테고리를 조정해 주세요.');
      return;
    }

    setIsSpinning(true);
    setRouletteResult(null);

    // Calculate weights: base 1 + (liked ? 3 : 0) + min(views * 0.5, 3)
    const weightedPool = pool.map((food) => {
      const isLiked = likedIds.includes(food.id);
      const views = viewCounts[food.id] || 0;
      const weight = usePreferenceWeight ? 1 + (isLiked ? 3 : 0) + Math.min(views * 0.5, 3) : 1;
      return { food, weight, isLiked, views };
    });

    const totalWeight = weightedPool.reduce((sum, item) => sum + item.weight, 0);

    let ticks = 0;
    const interval = setInterval(() => {
      const randIdx = Math.floor(Math.random() * pool.length);
      setSpinningPreview(pool[randIdx]);
      ticks += 1;

      if (ticks >= 18) {
        clearInterval(interval);
        let r = Math.random() * totalWeight;
        let chosen = weightedPool[0];
        for (const item of weightedPool) {
          r -= item.weight;
          if (r <= 0) {
            chosen = item;
            break;
          }
        }
        const probability = ((chosen.weight / totalWeight) * 100).toFixed(1);
        setRouletteResult({ ...chosen, probability, poolSize: pool.length });
        setIsSpinning(false);
        setSpinningPreview(null);
      }
    }, 80);
  };

  // AI Image Upload & Analysis (Vercel Serverless API)
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setAiError('JPG, PNG, WEBP 형식의 이미지만 업로드할 수 있습니다.');
      e.target.value = '';
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setAiError('이미지 용량은 3MB 이하여야 합니다.');
      e.target.value = '';
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setSelectedImage(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setAiResult(null);
    setIsEditingAiResult(false);
    setAiError('');
  };

  const updateAiResult = (field, value) => {
    setAiResult((prev) => ({ ...prev, [field]: value }));
  };

  const analyzeFoodImage = async () => {
    if (!selectedImage) return;
    const quantity = Number(quantityGrams);
    const serving = Number(servingGrams);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 5000 || !Number.isFinite(serving) || serving < 1 || serving > 2000) {
      setAiError('총중량은 1~5000g, 1인분 기준은 1~2000g 사이로 입력해 주세요.');
      return;
    }

    setIsAnalyzing(true);
    setAiError('');
    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(selectedImage);
      });

      const response = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: selectedImage.type,
          quantityGrams: quantity,
          servingGrams: serving,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || '음식 사진 분석에 실패했습니다.');

      const result = payload.result;
      const numericKeys = ['calories', 'carbs', 'protein', 'fat'];
      const valid = result && typeof result.name === 'string' && result.name.trim()
        && ['한식', '일식', '중식', '양식', '동남아', '기타'].includes(result.category)
        && numericKeys.every((key) => Number.isFinite(result[key]) && result[key] >= 0)
        && Array.isArray(result.ingredients) && Array.isArray(result.allergens);
      if (!valid) throw new Error('분석 결과의 데이터 형식이 올바르지 않습니다. 다시 시도해 주세요.');
      setAiResult({ ...result, ingredients: result.ingredients.join(', '), allergens: result.allergens.join(', ') });
      setIsEditingAiResult(false);
    } catch (err) {
      console.error(err);
      setAiError(err.message || '이미지 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Add Custom Food
  const handleAddCustomFood = (e) => {
    e.preventDefault();
    if (!newFood.name.trim()) return;
    const created = {
      id: `custom-${Date.now()}`,
      name: newFood.name.trim(),
      category: newFood.category,
      calories: Number(newFood.calories) || 450,
      carbs: Number(newFood.carbs) || 50,
      protein: Number(newFood.protein) || 20,
      fat: Number(newFood.fat) || 15,
      taste: newFood.taste || '직접 등록한 맛있는 추천 메뉴입니다.',
      ingredients: newFood.ingredientsText
        ? newFood.ingredientsText.split(',').map((s) => s.trim()).filter(Boolean)
        : ['기본 재료'],
      allergens: newFood.allergens,
      allergyNote:
        newFood.allergyNote ||
        (newFood.allergens.length > 0
          ? `${newFood.allergens.join(', ')} 성분이 포함되어 있으니 주의하세요.`
          : '특별한 알레르기 주의 성분이 등록되지 않았습니다.'),
      image:
        newFood.image.trim() ||
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
      emoji: '🍽️',
    };
    setFoods((prev) => [created, ...prev]);
    setNewFood({
      name: '',
      category: '한식',
      calories: 500,
      carbs: 50,
      protein: 25,
      fat: 15,
      taste: '',
      ingredientsText: '',
      allergens: [],
      allergyNote: '',
      image: '',
    });
    alert(`'${created.name}' 메뉴가 데이터베이스에 추가되었습니다!`);
  };

  // Export JSON
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(foods, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smart-food-database.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON
  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (Array.isArray(imported) && imported.length > 0) {
          setFoods(imported);
          alert(`총 ${imported.length}개의 음식 데이터를 성공적으로 불러왔습니다.`);
        } else {
          alert('올바른 음식 데이터 배열 형식의 JSON 파일이 아닙니다.');
        }
      } catch {
        alert('JSON 파일을 읽는 중 오류가 발생했습니다.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center text-white shadow-md">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
                오늘 뭐 먹지? <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">PRO 50+</span>
              </h1>
              <p className="text-xs text-slate-500">개인화 가중치 · 알레르기 안전 필터 · AI 칼로리 스캔</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Allergy Filter Button */}
            <button
              onClick={() => setShowAllergyModal(true)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                userAllergies.length > 0
                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              <span>내 알레르기</span>
              {userAllergies.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">
                  {userAllergies.length}
                </span>
              )}
            </button>

            {/* Diet Mode Quick Toggle */}
            <button
              onClick={() => setDietProfile((p) => ({ ...p, isDietMode: !p.isDietMode }))}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                dietProfile.isDietMode
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Scale className="w-4 h-4" />
              <span>다이어트 {dietProfile.isDietMode ? 'ON' : 'OFF'}</span>
            </button>

            {/* DB Manager Button */}
            <button
              onClick={() => setShowDataModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white hover:bg-slate-700 transition"
              title="음식 데이터 추가 및 JSON 관리"
            >
              <Database className="w-4 h-4" />
              <span className="hidden sm:inline">DB 관리 ({foods.length})</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-slate-100">
          {[
            { id: 'explore', label: `세계 음식 도감 (${foods.length})`, icon: Utensils },
            { id: 'roulette', label: '취향 가중치 뽑기', icon: Sparkles },
            { id: 'diet', label: '다이어트 맞춤 식단', icon: Scale },
            { id: 'ai-scan', label: 'AI 사진 칼로리 분석', icon: Camera },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Active Allergy Banner */}
      {userAllergies.length > 0 && (
        <div className="bg-rose-50 border-b border-rose-200">
          <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                설정된 알레르기: <strong>{userAllergies.join(', ')}</strong> (
                {excludeAllergyItems ? '해당 음식 자동 제외 중' : '경고 배지 표시 중'})
              </span>
            </div>
            <button
              onClick={() => setExcludeAllergyItems((v) => !v)}
              className="text-rose-700 underline font-semibold hover:text-rose-900"
            >
              {excludeAllergyItems ? '경고 표시 모드로 전환' : '자동 제외 모드로 전환'}
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 pt-6">
        {/* ================= TAB 1: EXPLORE ================= */}
        {activeTab === 'explore' && (
          <div className="space-y-6">
            {/* Search & Category Filter */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="음식명, 재료(예: 연어, 새우, 두부), 맛 키워드 검색..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {CATEGORIES.map((cat) => {
                    const count =
                      cat === '전체'
                        ? foods.length
                        : foods.filter((f) => f.category === cat).length;
                    return (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                          selectedCategory === cat
                            ? 'bg-orange-500 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Food Grid */}
            {filteredFoods.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <p className="text-slate-500 font-medium">조건에 일치하는 음식이 없습니다.</p>
                <button
                  onClick={() => {
                    setSelectedCategory('전체');
                    setSearchQuery('');
                  }}
                  className="mt-3 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-bold"
                >
                  필터 초기화
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredFoods.map((food) => {
                  const isLiked = likedIds.includes(food.id);
                  const views = viewCounts[food.id] || 0;
                  const matchedAllergies = getMatchedAllergies(food);
                  const hasAllergyWarning = matchedAllergies.length > 0;

                  return (
                    <div
                      key={food.id}
                      onClick={() => handleOpenDetail(food)}
                      className={`group bg-white rounded-2xl overflow-hidden border transition cursor-pointer flex flex-col justify-between hover:shadow-lg ${
                        hasAllergyWarning
                          ? 'border-rose-400 ring-2 ring-rose-100'
                          : 'border-slate-200 hover:border-orange-300'
                      }`}
                    >
                      <div>
                        {/* Food Image */}
                        <div className="relative h-44 bg-slate-200 overflow-hidden">
                          <FoodImage
                            food={food}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span className="px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-sm text-white text-xs font-bold">
                              {food.category}
                            </span>
                            {views > 0 && (
                              <span className="px-2 py-1 rounded-lg bg-white/90 text-slate-700 text-[11px] font-semibold">
                                조회 {views}회
                              </span>
                            )}
                          </div>

                          <button
                            onClick={(e) => toggleLike(food.id, e)}
                            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow hover:scale-110 transition"
                            title="자주 먹는 음식 / 선호 표시"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                isLiked ? 'fill-rose-500 text-rose-500' : 'text-slate-400'
                              }`}
                            />
                          </button>

                          {hasAllergyWarning && (
                            <div className="absolute bottom-0 inset-x-0 bg-rose-600/95 text-white px-3 py-1.5 text-xs font-bold flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>알레르기 주의: {matchedAllergies.join(', ')}</span>
                            </div>
                          )}
                        </div>

                        {/* Content */}
                        <div className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-extrabold text-base text-slate-900 group-hover:text-orange-600 transition">
                              {food.emoji} {food.name}
                            </h3>
                            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 text-xs font-extrabold">
                              <Flame className="w-3.5 h-3.5" />
                              {food.calories} kcal
                            </span>
                          </div>

                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            {food.taste}
                          </p>

                          {/* Ingredients preview */}
                          <div className="flex flex-wrap gap-1 pt-1">
                            {food.ingredients.slice(0, 4).map((ing, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]"
                              >
                                {ing}
                              </span>
                            ))}
                            {food.ingredients.length > 4 && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[11px]">
                                +{food.ingredients.length - 4}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Footer Allergen Tags */}
                      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 truncate">
                          알레르기:{' '}
                          <strong className="text-slate-700">
                            {food.allergens.length > 0 ? food.allergens.join(', ') : '없음'}
                          </strong>
                        </span>
                        <span className="text-orange-600 font-bold flex items-center shrink-0">
                          상세보기 <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: WEIGHTED ROULETTE ================= */}
        {activeTab === 'roulette' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm text-center space-y-6">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" /> 개인화 가중치 랜덤 추천
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900">오늘의 운명적인 메뉴 뽑기</h2>
                <p className="text-sm text-slate-500">
                  하트(❤️)를 누른 음식과 자주 살펴본 메뉴의 등장 확률을 높여 추천합니다.
                </p>
              </div>

              {/* Options */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">카테고리 선택</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setRouletteCategory(cat)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                          rouletteCategory === cat
                            ? 'bg-orange-500 text-white'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between pt-2 border-t border-slate-200 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      자주 먹는 음식(❤️) & 관심 조회수 가중치 적용
                    </p>
                    <p className="text-[11px] text-slate-500">
                      좋아요 메뉴는 최대 4배, 자주 본 메뉴는 최대 4배 높은 확률로 추천됩니다.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={usePreferenceWeight}
                    onChange={(e) => setUsePreferenceWeight(e.target.checked)}
                    className="w-5 h-5 accent-orange-500 rounded"
                  />
                </label>
              </div>

              {/* Spinning / Result Display */}
              <div className="min-h-[240px] flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-orange-50 via-amber-50 to-rose-50 border border-orange-200 p-6">
                {isSpinning && spinningPreview ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="text-5xl">{spinningPreview.emoji}</div>
                    <div className="text-xl font-extrabold text-slate-800">{spinningPreview.name}</div>
                    <div className="text-xs text-orange-600 font-bold">
                      {spinningPreview.category} · {spinningPreview.calories} kcal
                    </div>
                  </div>
                ) : rouletteResult ? (
                  <div className="w-full space-y-4 text-left">
                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      <FoodImage
                        food={rouletteResult.food}
                        className="w-full sm:w-40 h-36 object-cover rounded-2xl shadow-md shrink-0"
                      />
                      <div className="flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-xs font-bold">
                            {rouletteResult.food.category}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200 text-xs font-bold">
                            당첨 확률 {rouletteResult.probability}% (후보 {rouletteResult.poolSize}종)
                          </span>
                          {rouletteResult.isLiked && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                              ❤️ 선호 메뉴 가중치 적용
                            </span>
                          )}
                        </div>
                        <h3 className="text-2xl font-extrabold text-slate-900">
                          {rouletteResult.food.emoji} {rouletteResult.food.name}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {rouletteResult.food.taste}
                        </p>
                        <div className="flex items-center gap-3 pt-1">
                          <span className="text-sm font-extrabold text-orange-600">
                            🔥 {rouletteResult.food.calories} kcal
                          </span>
                          <button
                            onClick={() => handleOpenDetail(rouletteResult.food)}
                            className="text-xs font-bold underline text-slate-700 hover:text-orange-600"
                          >
                            재료 및 알레르기 상세보기 →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-slate-400">
                    <Utensils className="w-12 h-12 mx-auto text-orange-300" />
                    <p className="text-sm font-medium text-slate-600">
                      아래 버튼을 눌러 오늘 먹을 음식을 추천받아 보세요!
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={handleSpinRoulette}
                disabled={isSpinning}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-extrabold text-base shadow-lg hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
                {isSpinning ? '최적의 메뉴 고르는 중...' : '무작위 음식 추천 돌리기!'}
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 3: DIET PLANNER ================= */}
        {activeTab === 'diet' && (
          <div className="space-y-6">
            {/* Diet Profile Form */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Scale className="w-5 h-5 text-emerald-600" />
                    다이어트 맞춤 칼로리 & 식단 계산기
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    입력하신 신체 정보는 브라우저에 자동 저장되며, 알레르기 필터와 연동됩니다.
                  </p>
                </div>

                <label className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
                  <span className="text-xs font-extrabold text-emerald-800">다이어트 모드 활성화</span>
                  <input
                    type="checkbox"
                    checked={dietProfile.isDietMode}
                    onChange={(e) =>
                      setDietProfile((p) => ({ ...p, isDietMode: e.target.checked }))
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">성별</label>
                  <select
                    value={dietProfile.gender}
                    onChange={(e) => setDietProfile((p) => ({ ...p, gender: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50"
                  >
                    <option value="female">여성</option>
                    <option value="male">남성</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">나이 (세)</label>
                  <input
                    type="number"
                    value={dietProfile.age}
                    onChange={(e) =>
                      setDietProfile((p) => ({ ...p, age: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">키 (cm)</label>
                  <input
                    type="number"
                    value={dietProfile.height}
                    onChange={(e) =>
                      setDietProfile((p) => ({ ...p, height: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">체중 (kg)</label>
                  <input
                    type="number"
                    value={dietProfile.weight}
                    onChange={(e) =>
                      setDietProfile((p) => ({ ...p, weight: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-600 mb-1">활동량</label>
                  <select
                    value={dietProfile.activity}
                    onChange={(e) =>
                      setDietProfile((p) => ({ ...p, activity: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50"
                  >
                    <option value={1.2}>거의 운동 안함</option>
                    <option value={1.375}>가벼운 활동 (주 1~3회)</option>
                    <option value={1.55}>보통 활동 (주 3~5회)</option>
                    <option value={1.725}>활발한 활동 (주 6~7회)</option>
                  </select>
                </div>
              </div>

              {/* Calculated Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">기초대사량 (BMR)</p>
                  <p className="text-lg font-extrabold text-slate-800 mt-0.5">{dietStats.bmr} kcal</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">유지 칼로리 (TDEE)</p>
                  <p className="text-lg font-extrabold text-slate-800 mt-0.5">{dietStats.tdee} kcal</p>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-[11px] text-emerald-700 font-bold">다이어트 목표 섭취량</p>
                  <p className="text-lg font-extrabold text-emerald-700 mt-0.5">
                    {dietStats.targetDaily} kcal / 일
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200">
                  <p className="text-[11px] text-orange-700 font-bold">한 끼 권장 칼로리</p>
                  <p className="text-lg font-extrabold text-orange-700 mt-0.5">
                    약 {dietStats.perMeal} kcal
                  </p>
                </div>
              </div>
            </div>

            {/* Recommended 3-Meal Plan */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-extrabold text-slate-900">
                🥗 목표 칼로리({dietStats.targetDaily} kcal) 맞춤 하루 3끼 추천 식단
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: '아침 식사', item: dietRecommendations.mealPlan.breakfast },
                  { label: '점심 식사', item: dietRecommendations.mealPlan.lunch },
                  { label: '저녁 식사', item: dietRecommendations.mealPlan.dinner },
                ].map(
                  ({ label, item }, idx) =>
                    item && (
                      <div
                        key={idx}
                        onClick={() => handleOpenDetail(item)}
                        className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 cursor-pointer transition flex gap-3.5 items-center bg-slate-50/50"
                      >
                        <FoodImage
                          food={item}
                          compact
                          className="w-20 h-20 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold text-emerald-600">{label}</span>
                          <h4 className="font-extrabold text-sm text-slate-900 truncate">
                            {item.name}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.calories} kcal · 단백질 {item.protein}g
                          </p>
                          <span className="inline-block mt-1 text-[11px] font-semibold text-orange-600">
                            상세 영양/알레르기 보기 →
                          </span>
                        </div>
                      </div>
                    )
                )}
              </div>
            </div>

            {/* High Protein / Low Calorie Single Dishes */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-extrabold text-slate-900">
                💪 한 끼 예산({dietStats.perMeal + 80} kcal 이하) 내 고단백 추천 메뉴
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {dietRecommendations.suitableDishes.map((food) => (
                  <div
                    key={food.id}
                    onClick={() => handleOpenDetail(food)}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-emerald-400 cursor-pointer transition space-y-2"
                  >
                    <FoodImage
                      food={food}
                      className="w-full h-32 object-cover rounded-xl"
                    />
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-500">{food.category}</span>
                      <span className="text-emerald-600">단백질 {food.protein}g</span>
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-900 truncate">{food.name}</h4>
                    <p className="text-xs font-bold text-orange-600">{food.calories} kcal</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: AI PHOTO SCAN ================= */}
        {activeTab === 'ai-scan' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold">
                  <Camera className="w-3.5 h-3.5" /> Gemini Vision AI 영양 분석
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900">음식 사진으로 칼로리 & 알레르기 분석</h2>
                <p className="text-sm text-slate-500">
                  먹고 있는 음식 사진을 올리면 맛, 재료, 알레르기 주의사항과 칼로리를 분석해 드립니다.
                </p>
              </div>

              {/* Upload Box */}
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-indigo-400 transition bg-slate-50">
                {imagePreviewUrl ? (
                  <div className="space-y-4">
                    <img
                      src={imagePreviewUrl}
                      alt="업로드된 음식"
                      className="max-h-64 mx-auto rounded-xl shadow-md object-contain"
                    />
                    <div className="grid grid-cols-2 gap-3 text-left max-w-md mx-auto">
                      <label className="text-xs font-bold text-slate-700">음식 총중량 (g)
                        <input type="number" min="1" max="5000" value={quantityGrams} onChange={(e) => setQuantityGrams(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs font-bold text-slate-700">1인분 기준 중량 (g)
                        <input type="number" min="1" max="2000" value={servingGrams} onChange={(e) => setServingGrams(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-500">입력한 총중량을 기준으로 전체 음식의 영양 정보를 추정합니다. 사진만으로 실제 중량을 확인할 수는 없습니다.</p>
                    <div className="flex justify-center gap-3">
                      <label className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-100">
                        다른 사진 선택
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        onClick={analyzeFoodImage}
                        disabled={isAnalyzing}
                        className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold shadow hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {isAnalyzing ? 'AI가 음식을 분석 중입니다...' : 'AI 영양·알레르기 분석 시작'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="cursor-pointer block py-8 space-y-3">
                    <Camera className="w-12 h-12 mx-auto text-indigo-400" />
                    <div className="text-sm font-bold text-slate-700">
                      클릭하여 음식 사진을 업로드하거나 촬영하세요
                    </div>
                    <p className="text-xs text-slate-400">JPG, PNG, WEBP 지원 · 최대 3MB</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {aiError && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {aiError}
                </div>
              )}

              {/* AI Analysis Result Card */}
              {aiResult && (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-3">
                    <div>
                      {isEditingAiResult ? (
                        <select value={aiResult.category} onChange={(e) => updateAiResult('category', e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold">
                          {['한식', '일식', '중식', '양식', '동남아', '기타'].map((category) => <option key={category} value={category}>{category}</option>)}
                        </select>
                      ) : <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-bold">{aiResult.category}</span>}
                      {isEditingAiResult ? (
                        <input value={aiResult.name} onChange={(e) => updateAiResult('name', e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 font-bold" aria-label="음식 이름 수정" />
                      ) : <h3 className="text-xl font-extrabold text-slate-900 mt-1">{aiResult.name}</h3>}
                      <p className="text-[11px] text-amber-700 font-bold mt-1">AI 추정치 · 실제 측정값이나 영양 표시가 아닙니다.</p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-extrabold text-orange-600">{aiResult.calories} kcal</span>
                      <p className="text-[11px] text-slate-500">탄 {aiResult.carbs}g · 단 {aiResult.protein}g · 지 {aiResult.fat}g</p>
                      <p className="text-[10px] text-slate-500">입력 중량 {aiResult.quantityGrams}g 기준</p>
                    </div>
                  </div>

                  {isEditingAiResult && (
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ['calories', '열량 (kcal)'], ['carbs', '탄수화물 (g)'],
                        ['protein', '단백질 (g)'], ['fat', '지방 (g)'],
                      ].map(([field, label]) => (
                        <label key={field} className="text-xs font-bold text-slate-700">{label}
                          <input type="number" min="0" step="0.1" value={aiResult[field]} onChange={(e) => updateAiResult(field, e.target.value === '' ? '' : Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
                        </label>
                      ))}
                    </div>
                  )}

                  <div>
                    <h4 className="text-xs font-extrabold text-slate-700 mb-1">맛 & 특징 설명</h4>
                    {isEditingAiResult ? <textarea value={aiResult.taste} onChange={(e) => updateAiResult('taste', e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" rows="3" /> : <p className="text-sm text-slate-700 leading-relaxed">{aiResult.taste}</p>}
                  </div>

                  <div>
                    <h4 className="text-xs font-extrabold text-slate-700 mb-1.5">추정 주요 재료</h4>
                    {isEditingAiResult ? <textarea value={aiResult.ingredients} onChange={(e) => updateAiResult('ingredients', e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" rows="2" placeholder="재료를 쉼표로 구분해 입력" /> : <div className="flex flex-wrap gap-1.5">{aiResult.ingredients.split(',').filter(Boolean).map((ing, idx) => <span key={idx} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700">{ing.trim()}</span>)}</div>}
                  </div>

                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                    <h4 className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-rose-600" />알레르기 정보 · 반드시 별도 확인</h4>
                    <p className="text-[11px] text-rose-700">사진 분석만으로 알레르기 유발 성분의 포함 여부를 확정할 수 없습니다. 아래 내용은 참고용이며 안전을 보증하지 않습니다.</p>
                    {isEditingAiResult ? <textarea value={aiResult.allergens} onChange={(e) => updateAiResult('allergens', e.target.value)} className="w-full rounded-lg border border-rose-200 p-3 text-sm" rows="2" placeholder="의심 성분을 쉼표로 구분해 입력" /> : <p className="text-xs font-bold text-rose-800">AI가 추정한 성분: {aiResult.allergens || '확인된 항목 없음 (알레르기 성분이 없다는 뜻이 아닙니다)'}</p>}
                    {isEditingAiResult ? <textarea value={aiResult.allergyNote} onChange={(e) => updateAiResult('allergyNote', e.target.value)} className="w-full rounded-lg border border-rose-200 p-3 text-sm" rows="2" /> : <p className="text-xs text-rose-700 leading-relaxed">{aiResult.allergyNote}</p>}
                    <p className="text-xs text-rose-800 font-semibold">식품 포장지의 원재료명·알레르기 표시 또는 식당의 공식 정보를 반드시 확인하세요. 심한 알레르기가 있다면 사진 분석 결과에 의존하지 마세요.</p>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <h4 className="text-xs font-extrabold text-amber-900 mb-1">분석의 한계 및 추정 근거</h4>
                    {isEditingAiResult ? <textarea value={aiResult.uncertaintyNote} onChange={(e) => updateAiResult('uncertaintyNote', e.target.value)} className="w-full rounded-lg border border-amber-200 p-3 text-sm" rows="3" /> : <p className="text-xs text-amber-900 leading-relaxed">{aiResult.uncertaintyNote}</p>}
                    <p className="text-[11px] text-amber-800 mt-2">조리법, 기름·소스 사용량, 사진에 보이지 않는 재료에 따라 실제 영양 정보는 달라질 수 있습니다.</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setIsEditingAiResult((value) => !value)} className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold hover:bg-indigo-700">{isEditingAiResult ? '편집 닫기' : '분석 결과 직접 수정'}</button>
                    {isEditingAiResult && <button onClick={() => setIsEditingAiResult(false)} className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700">수정 내용 유지</button>}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ================= MODAL 1: FOOD DETAIL ================= */}
      {selectedFood && (
        <div
          onClick={() => setSelectedFood(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="relative h-56 bg-slate-200">
              <FoodImage
                food={selectedFood}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setSelectedFood(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-orange-500 text-white text-xs font-extrabold shadow">
                {selectedFood.category}
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-extrabold text-slate-900">
                    {selectedFood.emoji} {selectedFood.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    누적 관심 조회수: {viewCounts[selectedFood.id] || 1}회
                  </p>
                </div>
                <button
                  onClick={() => toggleLike(selectedFood.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition ${
                    likedIds.includes(selectedFood.id)
                      ? 'bg-rose-50 border-rose-300 text-rose-600'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      likedIds.includes(selectedFood.id) ? 'fill-rose-500 text-rose-500' : ''
                    }`}
                  />
                  {likedIds.includes(selectedFood.id) ? '선호 메뉴' : '찜하기'}
                </button>
              </div>

              {/* Nutrition Bar */}
              <div className="grid grid-cols-4 gap-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">칼로리</p>
                  <p className="text-sm font-extrabold text-orange-600">{selectedFood.calories} kcal</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">탄수화물</p>
                  <p className="text-sm font-extrabold text-slate-800">{selectedFood.carbs}g</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">단백질</p>
                  <p className="text-sm font-extrabold text-emerald-600">{selectedFood.protein}g</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">지방</p>
                  <p className="text-sm font-extrabold text-slate-800">{selectedFood.fat}g</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-extrabold text-slate-500 uppercase mb-1">맛 & 식감 설명</h4>
                <p className="text-sm text-slate-800 leading-relaxed">{selectedFood.taste}</p>
              </div>

              <div>
                <h4 className="text-xs font-extrabold text-slate-500 uppercase mb-2">들어가는 주요 재료</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFood.ingredients.map((ing, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    알레르기 주의사항
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {selectedFood.allergens.map((a) => (
                      <span
                        key={a}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          userAllergies.includes(a)
                            ? 'bg-rose-600 text-white'
                            : 'bg-rose-200/70 text-rose-800'
                        }`}
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-rose-700 leading-relaxed">{selectedFood.allergyNote}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: ALLERGY SETTINGS ================= */}
      {showAllergyModal && (
        <div
          onClick={() => setShowAllergyModal(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-500" />
                내 알레르기 프로필 설정
              </h3>
              <button onClick={() => setShowAllergyModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              본인에게 해당하는 알레르기 항목을 선택해 두면, 브라우저에 자동 저장되어 추천 및 랜덤 뽑기에서 안전하게 필터링됩니다.
            </p>

            <div className="grid grid-cols-2 gap-2">
              {ALLERGY_OPTIONS.map((opt) => {
                const active = userAllergies.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    onClick={() => toggleUserAllergy(opt.id)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold transition text-left ${
                      active
                        ? 'bg-rose-50 border-rose-500 text-rose-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{opt.icon}</span>
                    <span className="flex-1">{opt.label}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <div>
                <p className="text-xs font-bold text-slate-800">해당 음식 목록·추천에서 자동 제외</p>
                <p className="text-[11px] text-slate-500">해제 시 목록에 유지하되 빨간 경고 배지로 표시</p>
              </div>
              <input
                type="checkbox"
                checked={excludeAllergyItems}
                onChange={(e) => setExcludeAllergyItems(e.target.checked)}
                className="w-4 h-4 accent-rose-600"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setUserAllergies([])}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100"
              >
                전체 해제
              </button>
              <button
                onClick={() => setShowAllergyModal(false)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                설정 완료
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: DATABASE & JSON MANAGER ================= */}
      {showDataModal && (
        <div
          onClick={() => setShowDataModal(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Database className="w-5 h-5 text-orange-500" />
                음식 데이터 확장 및 JSON 관리 (현재 {foods.length}종)
              </h3>
              <button onClick={() => setShowDataModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* JSON Export / Import / Reset */}
            <div className="flex flex-wrap gap-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <button
                onClick={handleExportJson}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" /> JSON 내보내기
              </button>
              <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> JSON 불러오기
                <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
              </label>
              <button
                onClick={() => {
                  if (confirm('기본 50종 음식 데이터로 초기화하시겠습니까?')) {
                    setFoods(INITIAL_FOOD_DATABASE);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" /> 기본 50종 초기화
              </button>
            </div>

            {/* Add New Food Form */}
            <form onSubmit={handleAddCustomFood} className="space-y-3">
              <h4 className="text-xs font-extrabold text-slate-700">➕ 새 음식 메뉴 직접 등록하기</h4>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="음식 이름 (예: 매콤 낙지볶음)"
                  value={newFood.name}
                  onChange={(e) => setNewFood((p) => ({ ...p, name: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={newFood.category}
                  onChange={(e) => setNewFood((p) => ({ ...p, category: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  {CATEGORIES.filter((c) => c !== '전체').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500">칼로리(kcal)</label>
                  <input
                    type="number"
                    value={newFood.calories}
                    onChange={(e) => setNewFood((p) => ({ ...p, calories: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500">탄수화물(g)</label>
                  <input
                    type="number"
                    value={newFood.carbs}
                    onChange={(e) => setNewFood((p) => ({ ...p, carbs: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500">단백질(g)</label>
                  <input
                    type="number"
                    value={newFood.protein}
                    onChange={(e) => setNewFood((p) => ({ ...p, protein: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500">지방(g)</label>
                  <input
                    type="number"
                    value={newFood.fat}
                    onChange={(e) => setNewFood((p) => ({ ...p, fat: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <input
                type="text"
                placeholder="맛과 식감 설명"
                value={newFood.taste}
                onChange={(e) => setNewFood((p) => ({ ...p, taste: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />

              <input
                type="text"
                placeholder="재료 목록 (쉼표로 구분: 예: 낙지, 양파, 고춧가루, 대파)"
                value={newFood.ingredientsText}
                onChange={(e) => setNewFood((p) => ({ ...p, ingredientsText: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />

              <input
                type="url"
                placeholder="고화질 음식 이미지 URL (비워두면 기본 이미지 자동 적용)"
                value={newFood.image}
                onChange={(e) => setNewFood((p) => ({ ...p, image: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />

              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5">알레르기 유발 성분 선택</p>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGY_OPTIONS.map((opt) => {
                    const checked = newFood.allergens.includes(opt.id);
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() =>
                          setNewFood((p) => ({
                            ...p,
                            allergens: checked
                              ? p.allergens.filter((a) => a !== opt.id)
                              : [...p.allergens, opt.id],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          checked
                            ? 'bg-rose-500 text-white border-rose-500'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {opt.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-orange-500 text-white text-xs font-extrabold hover:bg-orange-600 flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> 음식 데이터베이스에 추가하기
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
