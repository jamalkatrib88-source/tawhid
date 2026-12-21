import { callGeminiSmart, generateImageWithGemini, safeParseAIJson } from './gemini-engine';
import type { PosterArchId } from '../core/types';

export interface ArtConcept {
  title: string;
  metaphor: string;
  recommendedLayout: PosterArchId;
  imagePrompt: string;
}

const VALID_LAYOUTS: PosterArchId[] = [
  'keynote_3d',
  'swiss_editorial',
  'visual_explainer',
  'arabic_editorial',
  'heritage_gold',
  'visual_roadmap',
  'bento_modern',
  'minimal_pastel',
  'bold_typo',
  'dark_neon_pro',
  'infographic_ribbon',
  'chalkboard_pro',
  'disney_story',
  'adobe_fluid'
];

function sanitizeLayout(layout: unknown, fallback: PosterArchId = 'keynote_3d'): PosterArchId {
  const val = String(layout || '').trim() as PosterArchId;
  return VALID_LAYOUTS.includes(val) ? val : fallback;
}

export async function suggestArtDirections(
  topic: string,
  subject: string,
  ratio: string
): Promise<ArtConcept[]> {
  const cleanTopic = String(topic || 'المعرفة والتعلم الحديث').trim();
  const cleanSubject = String(subject || 'تعليمي').trim();
  const cleanRatio = String(ratio || '4:5').trim();

  const prompt =
    'You are a Principal Creative Director at a world-class modern design agency (Apple Keynote, Pentagram, Behance Editorial style).\n' +
    'For the educational topic: "' + cleanTopic + '" (Subject: ' + cleanSubject + '), propose 3 distinct, ultra-modern, clean visual backdrop concepts.\n' +
    'Avoid outdated cliches, cluttered scenes, or dark medieval aesthetics. Favor contemporary design languages: frosted glassmorphism, soft aurora mesh gradients, sleek minimalist 3D studio objects, architectural daylight shadows, and high-fashion editorial simplicity.\n' +
    'CRITICAL RULES for every imagePrompt:\n' +
    '- ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos.\n' +
    '- ZERO human faces, ZERO people, ZERO statues, ZERO sculptures.\n' +
    '- Reserve at least 55% clean, unobstructed negative space for crisp Arabic typography.\n' +
    '- Aspect ratio: ' + cleanRatio + '.\n' +
    'Return valid JSON ONLY:\n' +
    '{"concepts":[{"title":"عنوان عربي عصري قصير","metaphor":"وصف بصري حديث في سطر واحد بالعربية","recommendedLayout":"keynote_3d|swiss_editorial|visual_explainer|arabic_editorial|heritage_gold|visual_roadmap|bento_modern|minimal_pastel|bold_typo|dark_neon_pro","imagePrompt":"Detailed 55-word English prompt for ultra-clean modern studio render..."}]}';

  try {
    const res = await callGeminiSmart([{ text: prompt }], {
      isJson: true,
      maxTokens: 4096,
      temperature: 0.45,
      timeoutMs: 40000
    });
    const parsed = safeParseAIJson<{ concepts?: Partial<ArtConcept>[] }>(res.text);
    if (parsed && Array.isArray(parsed.concepts) && parsed.concepts.length) {
      return parsed.concepts.slice(0, 3).map((c, idx) => ({
        title: String(c.title || 'توجه بصري حديث ' + (idx + 1)).trim(),
        metaphor: String(c.metaphor || 'تكوين بصري عصري بمساحة نظيفة تبرز المحتوى التعليمي.').trim(),
        recommendedLayout: sanitizeLayout(c.recommendedLayout, VALID_LAYOUTS[idx % VALID_LAYOUTS.length]),
        imagePrompt:
          String(c.imagePrompt || '').trim() || buildDefault3DPrompt(cleanTopic, cleanRatio)
      }));
    }
  } catch (_) {}

  return [
    {
      title: 'زجاج أبل المعماري (Modern Glass)',
      metaphor: 'ألواح زجاجية مصنفرة عائمة مع إضاءة ناعمة متدرجة ومساحة واسعة نظيفة للعناوين الجريئة.',
      recommendedLayout: 'keynote_3d',
      imagePrompt: buildDefault3DPrompt(cleanTopic, cleanRatio)
    },
    {
      title: 'المجلة السويسرية الحديثة (Editorial)',
      metaphor: 'خلفية ورقية فاخرة بظلال شمس معمارية ناعمة وأشكال هندسية بسيطة تمنح التصميم فخامة هادئة.',
      recommendedLayout: 'swiss_editorial',
      imagePrompt:
        'Ultra-clean Swiss editorial graphic design studio backdrop inspired by "' +
        cleanTopic +
        '", warm alabaster matte surface, soft natural window sunlight shadows, one minimalist brushed-metal geometric accent on the side, 65% clean uncluttered negative space for Arabic typography, contemporary museum aesthetic, ZERO text, ZERO letters, ZERO numbers, ZERO people, ZERO statues, 8k studio photography, aspect ratio ' +
        cleanRatio
    },
    {
      title: 'التدرج الضوئي الشبكي (Aurora Mesh)',
      metaphor: 'موجات ضوئية زمردية ونيون هادئ مع عمق بصري ناعم يناسب المسارات التعليمية والخطوات.',
      recommendedLayout: 'visual_roadmap',
      imagePrompt:
        'Contemporary 2026 abstract aurora mesh gradient backdrop inspired by "' +
        cleanTopic +
        '", smooth deep teal, electric cyan and soft gold light ribbons flowing across a sleek dark slate canvas, subtle fine film grain texture, minimalist futuristic depth, wide clean negative space for typography, ZERO text, ZERO letters, ZERO numbers, ZERO people, ZERO statues, 8k render, aspect ratio ' +
        cleanRatio
    }
  ];
}

export function buildDefault3DPrompt(topic: string, ratio: string): string {
  const cleanTopic = String(topic || 'modern knowledge and clarity').trim();
  const cleanRatio = String(ratio || '4:5').trim();
  return (
    'Ultra-modern Apple Keynote style minimalist 3D studio backdrop inspired by "' +
    cleanTopic +
    '", sleek frosted glass and anodized matte geometric forms floating gently at the lower corner, soft diffused studio rim lighting, smooth midnight-indigo to slate gradient atmosphere, subtle optical bokeh, 60% clean unobstructed negative space for Arabic typography, ' +
    'ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO human faces, ZERO statues, 8k octane render, aspect ratio ' +
    cleanRatio
  );
}

export async function generateCinematicBackdrop(
  promptText: string,
  ratio = '4:5',
  onProgress?: (m: string) => void
): Promise<{ dataUrl: string; provider: string }> {
  return await generateImageWithGemini(promptText, onProgress, ratio);
}
