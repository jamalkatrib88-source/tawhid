import { callGeminiSmart, generateImageWithGemini, safeParseAIJson } from './gemini-engine';

export interface ArtConcept {
  title: string;
  metaphor: string;
  recommendedLayout: string;
  imagePrompt: string;
}

export async function suggestArtDirections(topic: string, subject: string, ratio: string): Promise<ArtConcept[]> {
  const prompt =
    'You are an award-winning Cannes & Behance 3D Art Director for an elite Arabic academy.\n' +
    'For the lesson topic: "' + topic + '" (Subject: ' + (subject || 'Education') + '), propose 3 distinct, museum-grade 3D cinematic visual background concepts.\n' +
    'Every imagePrompt MUST strictly specify: ZERO text, ZERO letters, ZERO numbers, ZERO human faces/statues, deep atmospheric studio lighting, clean negative space for Arabic typography, aspect ratio ' + ratio + '.\n' +
    'Return valid JSON ONLY:\n' +
    '{"concepts":[{"title":"عنوان عربي قصير للفكرة","metaphor":"شرح بصري بالعربية في سطر واحد","recommendedLayout":"cobalt_2027|editorial_bento|mindmap_radial|pyramid_hierarchy|prism_pillars|harvard_folio","imagePrompt":"Detailed 60-word English 3D render prompt..."}]}';

  const res = await callGeminiSmart([{ text: prompt }], { isJson: true, maxTokens: 4096, timeoutMs: 40000 });
  const parsed = safeParseAIJson<{ concepts?: ArtConcept[] }>(res.text);
  if (parsed && Array.isArray(parsed.concepts) && parsed.concepts.length) {
    return parsed.concepts.slice(0, 3);
  }
  return [
    {
      title: 'المنشور الكريستالي الكوبالت',
      metaphor: 'منشور زجاجي ثلاثي الأبعاد يحلّل الضوء إلى حزم لونية متوهجة فوق خلفية كحلية سينمائية.',
      recommendedLayout: 'prism_pillars',
      imagePrompt: buildDefault3DPrompt(topic, ratio)
    }
  ];
}

export function buildDefault3DPrompt(topic: string, ratio: string): string {
  return (
    'Ultra-modern, museum-grade 3D conceptual studio backdrop artwork inspired by "' + (topic || 'academic excellence') + '". ' +
    'Deep midnight-cobalt and obsidian architectural atmosphere, dramatic overhead volumetric spotlight, subtle floating brushed-gold and sapphire crystal geometric sculpture in the lower-background depth with soft depth-of-field bokeh, razor-thin electric magenta-cyan horizon glow at the bottom, subtle 35mm film grain. ' +
    'STRICTLY ZERO text, ZERO letters, ZERO numbers, ZERO logos, ZERO watermarks, ZERO human faces or statues. Wide clean low-contrast negative space across upper and middle regions for bold Arabic editorial typography. Aspect ratio ' + (ratio || '4:5') + '.'
  );
}

export async function generateCinematicBackdrop(promptText: string, onProgress?: (m: string) => void): Promise<string> {
  return await generateImageWithGemini(promptText, onProgress);
}
