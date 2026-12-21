import {
  callGeminiSmart,
  generateImageCandidates,
  generateImageWithGemini,
  safeParseAIJson,
  type GeneratedCandidate,
  type GenerateImageOptions
} from './gemini-engine';
import type {
  CreativeDirectorMode,
  PosterArchId,
  PosterCardMaterial,
  PosterLightingFx,
  PosterTextFx
} from '../core/types';

export interface ArtConcept {
  title: string;
  metaphor: string;
  recommendedLayout: PosterArchId;
  imagePrompt: string;
}

export interface CreativeArtStyle {
  id: string;
  name: string;
  tag: string;
  layout: PosterArchId;
  primary: string;
  accent: string;
  textFx: PosterTextFx;
  lightingFx: PosterLightingFx;
  cardMaterial: PosterCardMaterial;
  promptCore: string;
}

export const VALID_LAYOUTS: PosterArchId[] = [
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

export const CREATIVE_ART_STYLES: CreativeArtStyle[] = [
  {
    id: 'glass_arch', name: 'زجاج أبل المعماري', tag: 'Glass 3D', layout: 'keynote_3d',
    primary: '#38BDF8', accent: '#F5C451', textFx: 'gold3d', lightingFx: 'rim', cardMaterial: 'glass',
    promptCore: 'Ultra-modern Apple Keynote frosted glassmorphism and anodized translucent geometric planes floating with luminous cyan and gold rim lighting, deep sapphire studio depth'
  },
  {
    id: 'gold_3d_callig', name: 'الذهب الملكي ثلاثي الأبعاد', tag: 'Gold 3D', layout: 'heritage_gold',
    primary: '#F5C451', accent: '#F97316', textFx: 'gold3d', lightingFx: 'gold_dust', cardMaterial: 'metal',
    promptCore: 'Luxury 3D brushed gold and warm amber sculptural abstract ribbons floating in dramatic dark obsidian studio lighting with golden dust particles and rich specular reflections'
  },
  {
    id: 'street_mural', name: 'الجدارية الفنية المعاصرة', tag: 'Mural', layout: 'bold_typo',
    primary: '#F59E0B', accent: '#EF4444', textFx: 'mural', lightingFx: 'godrays', cardMaterial: 'paper',
    promptCore: 'Vibrant contemporary fine-art sunlit architectural street mural wall painted in luminous gold, crimson, and turquoise brushstrokes, warm diagonal sunlight shadows, artistic depth'
  },
  {
    id: 'papercut_diorama', name: 'الديوراما الورقية المضيئة', tag: 'Paper 3D', layout: 'disney_story',
    primary: '#FB923C', accent: '#FDE047', textFx: 'extrude', lightingFx: 'godrays', cardMaterial: 'paper',
    promptCore: 'Intricate multi-layered 3D paper-cut lightbox diorama art, glowing warm backlit paper arches, rolling hills and lanterns with crisp soft shadows, vibrant warm gold and coral palette'
  },
  {
    id: 'pixar_3d', name: 'عالم الحكاية الدافئ 3D', tag: 'Story 3D', layout: 'disney_story',
    primary: '#FBBF24', accent: '#F43F5E', textFx: 'gold3d', lightingFx: 'bokeh', cardMaterial: 'clay',
    promptCore: 'Enchanting Pixar and Disney inspired warm 3D cinematic miniature world, soft volumetric golden hour sunlight, lush storybook charm, rich bright amber and turquoise atmosphere'
  },
  {
    id: 'andalusian_gold', name: 'الزخرفة الأندلسية المذهّبة', tag: 'Heritage', layout: 'heritage_gold',
    primary: '#D4A037', accent: '#10B981', textFx: 'gold3d', lightingFx: 'gold_dust', cardMaterial: 'metal',
    promptCore: 'Contemporary Andalusian geometric arabesque relief carved in matte ivory stone and inlaid with luminous 24k gold filigree, warm sunlit courtyard atmosphere, royal emerald accents'
  },
  {
    id: 'clay_3d', name: 'النحت الطيني الناعم 3D', tag: 'Clay 3D', layout: 'bento_modern',
    primary: '#F97316', accent: '#FACC15', textFx: 'extrude', lightingFx: 'rim', cardMaterial: 'clay',
    promptCore: 'Playful modern 3D claymorphism studio objects with soft matte tactile finish, bright cheerful orange, sunshine yellow and teal accents, clean studio softbox lighting'
  },
  {
    id: 'editorial_mag', name: 'المجلة السويسرية الفاخرة', tag: 'Editorial', layout: 'swiss_editorial',
    primary: '#DC2626', accent: '#D97706', textFx: 'none', lightingFx: 'godrays', cardMaterial: 'paper',
    promptCore: 'High-fashion Pentagram Swiss editorial studio photography, warm alabaster paper surface with crisp architectural window sunlight shadows and one refined crimson-gold sculptural accent'
  },
  {
    id: 'watercolor_art', name: 'الألوان المائية المشرقة', tag: 'Watercolor', layout: 'minimal_pastel',
    primary: '#0EA5E9', accent: '#F59E0B', textFx: 'none', lightingFx: 'grain', cardMaterial: 'paper',
    promptCore: 'Luminous fine-art botanical watercolor wash on cold-press cotton paper, radiant gold, sky blue and warm apricot ink blooms bleeding organically along the lower border'
  },
  {
    id: 'kintsugi_gold', name: 'البورسلان والذهب (كينتسوغي)', tag: 'Kintsugi', layout: 'arabic_editorial',
    primary: '#EAB308', accent: '#F97316', textFx: 'gold3d', lightingFx: 'rim', cardMaterial: 'metal',
    promptCore: 'Artistic Japanese Kintsugi dark slate porcelain pottery seams mended with glowing molten gold veins, dramatic overhead studio spotlight, museum-grade macro minimalism'
  },
  {
    id: 'stained_glass', name: 'الزجاج المعشّق والضوء', tag: 'Prism', layout: 'visual_explainer',
    primary: '#F59E0B', accent: '#E11D48', textFx: 'glass', lightingFx: 'bokeh', cardMaterial: 'glass',
    promptCore: 'Radiant stained-glass light caustics and golden amber prism refractions dancing across a sleek architectural interior, rich crimson, sapphire and gold light beams'
  },
  {
    id: 'liquid_adobe', name: 'الموجة السائلة الإبداعية', tag: 'Fluid 3D', layout: 'adobe_fluid',
    primary: '#EC4899', accent: '#F59E0B', textFx: 'chrome', lightingFx: 'aurora', cardMaterial: 'glass',
    promptCore: 'Adobe Creative Cloud style iridescent 3D liquid silk waves flowing in bright crimson, molten gold, and electric orange gradients, glossy studio depth and luminous energy'
  },
  {
    id: 'isometric_mini', name: 'العالم المصغّر المتساوي', tag: 'Isometric', layout: 'visual_roadmap',
    primary: '#38BDF8', accent: '#F5C451', textFx: 'extrude', lightingFx: 'rim', cardMaterial: 'clay',
    promptCore: 'Ultra-crisp 3D isometric floating diorama platform with clean stylized architectural details, miniature glowing study desk or nature island, bright warm studio lighting'
  },
  {
    id: 'marble_relief', name: 'النحت البارز على الرخام', tag: 'Sculpture', layout: 'arabic_editorial',
    primary: '#D4A037', accent: '#B91C1C', textFx: 'chrome', lightingFx: 'godrays', cardMaterial: 'paper',
    promptCore: 'Museum-grade fine art bas-relief carved into creamy Calacatta marble with subtle warm gold leaf edges and soft directional gallery spotlight, timeless sculptural elegance'
  },
  {
    id: 'solarpunk_arch', name: 'العمارة المستقبلية المشرقة', tag: 'Solarpunk', layout: 'visual_explainer',
    primary: '#10B981', accent: '#FBBF24', textFx: 'gold3d', lightingFx: 'godrays', cardMaterial: 'glass',
    promptCore: 'Bright optimistic Solarpunk sunlit glass greenhouse arches intertwined with lush green botanical vines and glowing golden sunlight beams, pure inspiring sky clarity'
  },
  {
    id: 'ink_gold_wash', name: 'الحبر الشرقي والذهب', tag: 'Ink & Gold', layout: 'heritage_gold',
    primary: '#F59E0B', accent: '#DC2626', textFx: 'gold3d', lightingFx: 'grain', cardMaterial: 'paper',
    promptCore: 'Expressive sumi-e ink brush strokes accented with shimmering 24k gold leaf flakes and a single crimson seal dot on textured handmade cream paper, poetic negative space'
  },
  {
    id: 'damascene_tile', name: 'القيشاني الدمشقي المضيء', tag: 'Damascene', layout: 'arabic_editorial',
    primary: '#0284C7', accent: '#F59E0B', textFx: 'gold3d', lightingFx: 'bokeh', cardMaterial: 'glass',
    promptCore: 'Exquisite handcrafted Damascene turquoise, cobalt and saffron glazed ceramic floral tile border framing a clean calm luminous center, warm Levantine courtyard sunlight'
  },
  {
    id: 'cinema_rim', name: 'إضاءة الاستوديو السينمائي', tag: 'Cinema', layout: 'dark_neon_pro',
    primary: '#F97316', accent: '#FACC15', textFx: 'neon', lightingFx: 'rim', cardMaterial: 'glass',
    promptCore: 'Dramatic movie poster atmosphere with glowing orange-gold and electric cyan volumetric rim lights cutting through gentle dark studio mist, sharp optical bokeh'
  },
  {
    id: 'crimson_gold', name: 'القرمزي والذهب المشرق', tag: 'Crimson', layout: 'bold_typo',
    primary: '#DC2626', accent: '#F5C451', textFx: 'gold3d', lightingFx: 'gold_dust', cardMaterial: 'metal',
    promptCore: 'Bold luxury crimson red velvet and glowing molten gold geometric energy waves, luminous amber highlights, high-impact vibrant social poster composition'
  },
  {
    id: 'chalk_academy', name: 'السبورة الفنية المضاءة', tag: 'Chalk Art', layout: 'chalkboard_pro',
    primary: '#FDE047', accent: '#38BDF8', textFx: 'outline', lightingFx: 'grain', cardMaterial: 'outline',
    promptCore: 'Rich deep matte forest-slate blackboard texture with subtle artistic hand-drawn chalk geometric sparkles and warm golden classroom spotlight along the top edge'
  }
];

function sanitizeLayout(layout: unknown, fallback: PosterArchId = 'keynote_3d'): PosterArchId {
  const val = String(layout || '').trim() as PosterArchId;
  return VALID_LAYOUTS.includes(val) ? val : fallback;
}

function buildModeGuardrails(mode: CreativeDirectorMode): string {
  if (mode === 'story_modest') {
    return (
      '- Warm, respectful storybook illustration style suitable for Arab Muslim families and schools.\n' +
      '- If any female figure appears, MUST wear full modest Islamic hijab and loose modest attire; prefer distant silhouettes, back views, or artistic soft-focus faces.\n' +
      '- ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO third-party logos.\n'
    );
  }
  if (mode === 'mural_3d') {
    return (
      '- Dramatic 3D architectural street mural or bas-relief sculpture aesthetic with golden sunlight rim shadows and vivid crimson, amber, and gold highlights.\n' +
      '- ZERO text, ZERO letters, ZERO Arabic gibberish, ZERO watermarks, ZERO logos.\n'
    );
  }
  if (mode === 'quote_editorial') {
    return (
      '- Poetic high-impact visual metaphor tailored for an Arabic aphorism or literary quote poster; bright luminous gold, orange, yellow, or crimson accents.\n' +
      '- Reserve at least 60% clean unobstructed negative space for crisp Arabic calligraphy.\n' +
      '- ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos.\n'
    );
  }
  return (
    '- Contemporary clean design language: frosted glassmorphism, soft aurora mesh gradients, sleek minimalist 3D studio objects, architectural daylight shadows.\n' +
    '- ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos, ZERO human faces.\n' +
    '- Reserve at least 55% clean unobstructed negative space for crisp Arabic typography.\n'
  );
}

export function buildStylePrompt(
  topic: string,
  styleId: string,
  ratio = '4:5',
  mode: CreativeDirectorMode = 'abstract'
): { prompt: string; style: CreativeArtStyle } {
  const style = CREATIVE_ART_STYLES.find((s) => s.id === styleId) || CREATIVE_ART_STYLES[0];
  const cleanTopic = String(topic || 'المعرفة والإبداع').trim();
  const modeNote =
    mode === 'story_modest'
      ? 'respectful family-safe storybook scene (any woman must wear full modest hijab)'
      : mode === 'mural_3d'
        ? '3D artistic mural perspective with rich sunlight and depth'
        : mode === 'quote_editorial'
          ? 'poetic visual metaphor for an inspiring quote poster with 60% clean negative space'
          : 'sleek uncluttered studio composition with 58% clean negative space for Arabic typography';

  const prompt =
    style.promptCore +
    ', visually inspired by the theme "' +
    cleanTopic +
    '", ' +
    modeNote +
    ', ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos, ultra sharp 8k masterwork, aspect ratio ' +
    ratio;
  return { prompt, style };
}

export async function enhanceArabicScenePrompt(
  arabicIdea: string,
  styleId: string,
  mode: CreativeDirectorMode,
  ratio = '4:5'
): Promise<string> {
  const { prompt: fallbackPrompt, style } = buildStylePrompt(arabicIdea, styleId, ratio, mode);
  const cleanIdea = String(arabicIdea || '').trim();
  if (!cleanIdea) return fallbackPrompt;

  const sysPrompt =
    'You are an elite Visual Art Director. Convert this Arabic poster idea into a single vivid 65-word English image generation prompt.\n' +
    'Arabic Idea: "' + cleanIdea + '"\n' +
    'Requested Visual Style: ' + style.name + ' (' + style.promptCore + ')\n' +
    'Aspect Ratio: ' + ratio + '\n' +
    'STRICT RULES:\n' +
    buildModeGuardrails(mode) +
    'Output ONLY the raw English prompt string with no JSON, no quotes, and no explanations.';

  try {
    const out = await callGeminiSmart([{ text: sysPrompt }], {
      isJson: false,
      maxTokens: 256,
      temperature: 0.45,
      timeoutMs: 22000
    });
    const cleaned = String(out.text || '').trim().replace(/^["']|["']$/g, '');
    if (cleaned.length > 35) {
      return cleaned + ', ZERO text, ZERO letters, ZERO watermarks, aspect ratio ' + ratio;
    }
  } catch (_) {}
  return fallbackPrompt;
}

export async function suggestArtDirections(
  topic: string,
  subject: string,
  ratio: string,
  mode: CreativeDirectorMode = 'abstract'
): Promise<ArtConcept[]> {
  const cleanTopic = String(topic || 'المعرفة والتعلم الحديث').trim();
  const cleanSubject = String(subject || 'تعليمي').trim();
  const cleanRatio = String(ratio || '4:5').trim();
  const layoutsPipe = VALID_LAYOUTS.join('|');

  const prompt =
    'You are a Principal Creative Director at an award-winning visual studio (Apple Keynote, Pentagram, Behance Editorial, Pixar/Disney Story).\n' +
    'For the topic: "' + cleanTopic + '" (Context: ' + cleanSubject + '), propose 4 DISTINCT, breathtaking visual poster concepts from 4 different artistic movements (e.g., 3D Frosted Glass, Paper-Cut Diorama, Golden Andalusian/Sculptural, Sunlit Mural or Fluid Editorial).\n' +
    'CRITICAL RULES for every imagePrompt:\n' +
    buildModeGuardrails(mode) +
    '- Aspect ratio: ' + cleanRatio + '.\n' +
    'Return valid JSON ONLY:\n' +
    '{"concepts":[{"title":"عنوان عربي فني قصير","metaphor":"وصف بصري إبداعي في سطر واحد بالعربية","recommendedLayout":"' +
    layoutsPipe +
    '","imagePrompt":"Detailed 60-word English master prompt for an 8k studio visual..."}]}';

  try {
    const res = await callGeminiSmart([{ text: prompt }], {
      isJson: true,
      maxTokens: 4096,
      temperature: 0.55,
      timeoutMs: 40000
    });
    const parsed = safeParseAIJson<{ concepts?: Partial<ArtConcept>[] }>(res.text);
    if (parsed && Array.isArray(parsed.concepts) && parsed.concepts.length) {
      return parsed.concepts.slice(0, 4).map((c, idx) => ({
        title: String(c.title || 'توجه فني إبداعي ' + (idx + 1)).trim(),
        metaphor: String(c.metaphor || 'تكوين بصري مبهر بمساحة نظيفة تبرز العنوان العربي.').trim(),
        recommendedLayout: sanitizeLayout(c.recommendedLayout, VALID_LAYOUTS[idx % VALID_LAYOUTS.length]),
        imagePrompt:
          String(c.imagePrompt || '').trim() || buildDefault3DPrompt(cleanTopic, cleanRatio)
      }));
    }
  } catch (_) {}

  return [
    {
      title: 'زجاج أبل المعماري (Modern Glass)',
      metaphor: 'ألواح زجاجية مصنفرة عائمة مع إضاءة ذهبية وسماوية ومساحة نظيفة للعنوان الجريء.',
      recommendedLayout: 'keynote_3d',
      imagePrompt: buildStylePrompt(cleanTopic, 'glass_arch', cleanRatio, mode).prompt
    },
    {
      title: 'الذهب الملكي ثلاثي الأبعاد (Gold 3D)',
      metaphor: 'شرائط ذهبية منحوتة بإضاءة حواف سينمائية وغبار ذهبي متوهج تمنح البوستر فخامة استثنائية.',
      recommendedLayout: 'heritage_gold',
      imagePrompt: buildStylePrompt(cleanTopic, 'gold_3d_callig', cleanRatio, mode).prompt
    },
    {
      title: 'الديوراما الورقية المضيئة (Paper-Cut)',
      metaphor: 'طبقات ورقية ثلاثية الأبعاد مضاءة من الخلف بألوان دافئة مشرقة وظلال ناعمة ساحرة.',
      recommendedLayout: 'disney_story',
      imagePrompt: buildStylePrompt(cleanTopic, 'papercut_diorama', cleanRatio, mode).prompt
    },
    {
      title: 'الموجة الإبداعية السائلة (Adobe Fluid)',
      metaphor: 'موجات حريرية ثلاثية الأبعاد بالذهبي والقرمزي والبرتقالي المشرق تعطي طاقة بصرية خاطفة.',
      recommendedLayout: 'adobe_fluid',
      imagePrompt: buildStylePrompt(cleanTopic, 'liquid_adobe', cleanRatio, mode).prompt
    }
  ];
}

export function buildDefault3DPrompt(topic: string, ratio: string): string {
  return buildStylePrompt(topic, 'glass_arch', ratio, 'abstract').prompt;
}

export async function generateCinematicBackdrop(
  promptText: string,
  ratio = '4:5',
  onProgress?: (m: string) => void,
  opts: GenerateImageOptions = {}
): Promise<{ dataUrl: string; provider: string; seed: number }> {
  return await generateImageWithGemini(promptText, onProgress, ratio, opts);
}

export async function generateBackdropQuadGrid(
  promptText: string,
  ratio = '4:5',
  baseSeed?: number,
  onProgress?: (m: string) => void
): Promise<GeneratedCandidate[]> {
  return await generateImageCandidates(promptText, ratio, 4, baseSeed, onProgress);
}
