import { callGeminiSmart, generateImageWithGemini, safeParseAIJson } from './gemini-engine';
import type { PosterArchId } from '../core/types';

export interface ArtConcept {
  title: string;
  metaphor: string;
  recommendedLayout: PosterArchId;
  imagePrompt: string;
}

export async function suggestArtDirections(topic: string, subject: string, ratio: string): Promise<ArtConcept[]> {
  const prompt =
    'You are an award-winning Cannes & Behance 3D Art Director for an elite Arabic academy.\n' +
    'For the lesson topic: "' + topic + '" (Subject: ' + (subject || 'Education') + '), propose 3 distinct, museum-grade 3D cinematic visual background concepts.\n' +
    'Every imagePrompt MUST strictly specify: ZERO text, ZERO letters, ZERO numbers, ZERO human faces/statues, dramatic studio lighting, clean negative space for Arabic typography.\n' +
    'Return valid JSON ONLY:\n' +
    '{"concepts":[{"title":"عنوان عربي قصير للفكرة","metaphor":"شرح بصري بالعربية في سطر واحد","recommendedLayout":"keynote_3d|swiss_editorial|visual_explainer|arabic_editorial|heritage_gold|visual_roadmap","imagePrompt":"Detailed 50-word English 3D render prompt..."}]}';

  try {
    const res = await callGeminiSmart([{ text: prompt }], { isJson: true, maxTokens: 4096, timeoutMs: 40000 });
    const parsed = safeParseAIJson<{ concepts?: ArtConcept[] }>(res.text);
    if (parsed && Array.isArray(parsed.concepts) && parsed.concepts.length) {
      return parsed.concepts.slice(0, 3);
    }
  } catch (_) {}

  return [
    {
      title: 'المنشور الكريستالي المضيء 3D',
      metaphor: 'مشهد استوديو كحلي سينمائي تتوسطه بلورة ذهبية وزرقاء ثلاثية الأبعاد بإضاءة علوية درامية.',
      recommendedLayout: 'keynote_3d',
      imagePrompt: buildDefault3DPrompt(topic, ratio)
    },
    {
      title: 'القاعة التراثية المذهّبة',
      metaphor: 'قوس معماري أندلسي منحوت بإضاءة دافئة وخطوط ذهبية ناعمة تمنح هيبة للنصوص الشرعية والأدبية.',
      recommendedLayout: 'heritage_gold',
      imagePrompt: 'Luxury dark obsidian and brushed 24k gold Islamic geometric arch interior in dramatic volumetric candlelight, architectural depth of field, wide clean dark negative space for Arabic calligraphy, ZERO text, ZERO letters, ZERO people.'
    },
    {
      title: 'مسار الأفق الزمردي 3D',
      metaphor: 'تضاريس زجاجية زمردية مضيئة بحواف نيون ناعمة مثالية للخطوات المتسلسلة والمسارات.',
      recommendedLayout: 'visual_roadmap',
      imagePrompt: 'Sleek futuristic 3D emerald glass sculptural ribbons floating in dark studio lighting, glowing cyan and gold rim reflections, ultra clean minimalist composition, ZERO text, ZERO letters, ZERO numbers.'
    }
  ];
}

export function buildDefault3DPrompt(topic: string, ratio: string): string {
  return (
    'Ultra-modern museum-grade 3D editorial studio artwork inspired by "' + (topic || 'knowledge and wisdom') + '", ' +
    'deep midnight-cobalt atmosphere, dramatic overhead volumetric spotlight, floating sculpted 24k gold and sapphire crystal geometric centerpiece, soft cinema bokeh, ultra-clean dark negative space, ' +
    'ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO human faces, 8k octane render, aspect ratio ' + (ratio || '4:5')
  );
}

export async function generateCinematicBackdrop(
  promptText: string,
  ratio = '4:5',
  onProgress?: (m: string) => void
): Promise<{ dataUrl: string; provider: string }> {
  return await generateImageWithGemini(promptText, onProgress, ratio);
}
