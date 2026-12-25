import type { AiSettings, OpenCodeGoModel, OpenCodeGoUsage } from '../types/exercise';

export interface ChatContentPart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
}

function getOpenCodeGoBase(settings: AiSettings): string {
  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  if (settings.opencodeGoUseProxy && isLocalhost) {
    return '/api/opencode-go';
  }
  return (settings.opencodeGoBaseUrl || 'https://opencode.ai/inference/go').replace(/\/+$/, '');
}

function buildGoHeaders(settings: AiSettings): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-opencode-session': settings.opencodeGoSessionId || 'vkt-tutor-session',
  };
  if (settings.opencodeGoApiKey.trim()) {
    headers.Authorization = `Bearer ${settings.opencodeGoApiKey.trim()}`;
  }
  return headers;
}

function mapHttpError(status: number, provider: string, detail?: string): string {
  if (status === 401) return `${provider}: Khóa API không hợp lệ hoặc đã hết hạn (HTTP 401).`;
  if (status === 403)
    return `${provider}: Không có quyền truy cập hoặc chưa kích hoạt gói OpenCode Go (HTTP 403). ${detail ?? ''}`;
  if (status === 429) return `${provider}: Đã vượt hạn mức yêu cầu (HTTP 429). Vui lòng thử lại sau ít phút.`;
  return `${provider}: Lỗi HTTP ${status}${detail ? ` — ${detail}` : ''}`;
}

export async function fetchOpenCodeGoModels(settings: AiSettings): Promise<OpenCodeGoModel[]> {
  const base = getOpenCodeGoBase(settings);
  const res = await fetch(`${base}/v1/models`, {
    headers: buildGoHeaders(settings),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(mapHttpError(res.status, 'OpenCode Go', txt.slice(0, 180)));
  }
  const data = (await res.json()) as {
    data?: Array<{
      id: string;
      name?: string;
      family?: string;
      modalities?: { input?: string[] };
    }>;
  };
  const items = Array.isArray(data.data) ? data.data : [];
  return items
    .filter((m) => m.id && !m.id.includes('embedding') && !m.id.includes('transcribe') && !m.id.includes('tts'))
    .map((m) => ({
      id: m.id,
      name: m.name || m.id,
      family: m.family,
      supportsVision: Boolean(m.modalities?.input?.includes('image')),
    }));
}

export async function fetchOpenCodeGoUsage(settings: AiSettings): Promise<OpenCodeGoUsage | null> {
  if (!settings.opencodeGoApiKey.trim()) return null;
  const base = getOpenCodeGoBase(settings);
  const res = await fetch(`${base}/v1/usage`, {
    headers: buildGoHeaders(settings),
  });
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as { usage?: OpenCodeGoUsage };
  return data.usage ?? null;
}

export async function callOpenCodeGoChat(
  settings: AiSettings,
  messages: ChatMessage[],
  options?: { temperature?: number; maxTokens?: number; modelOverride?: string },
): Promise<string> {
  if (!settings.opencodeGoApiKey.trim()) {
    throw new Error('Bạn chưa nhập khóa API OpenCode Go. Hãy mở "Cài đặt AI (BYOK)" trên thanh tiêu đề.');
  }
  const base = getOpenCodeGoBase(settings);
  const model = options?.modelOverride || settings.opencodeGoModel || 'kimi-k3';

  let res: Response;
  try {
    res = await fetch(`${base}/openai/v1/chat/completions`, {
      method: 'POST',
      headers: buildGoHeaders(settings),
      body: JSON.stringify({
        model,
        messages,
        temperature: options?.temperature ?? 0.4,
        max_tokens: options?.maxTokens ?? 2600,
      }),
    });
  } catch {
    throw new Error(
      'Không kết nối được OpenCode Go (có thể do CORS trình duyệt). Hãy bật "Dùng Proxy nội bộ Vite (/api/opencode-go)" khi chạy cục bộ hoặc kiểm tra mạng.',
    );
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(mapHttpError(res.status, 'OpenCode Go', errText.slice(0, 220)));
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };
  const content = json.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((p) => p.text ?? '').join('\n');
  }
  throw new Error('OpenCode Go trả về nội dung rỗng.');
}

export async function callGeminiGenerate(
  settings: AiSettings,
  prompt: string,
  inlineMedia?: { mimeType: string; base64Data: string }[],
  options?: { temperature?: number },
): Promise<string> {
  const key = settings.geminiApiKey.trim();
  if (!key) {
    throw new Error('Bạn chưa nhập Gemini API Key. Hãy mở "Cài đặt AI (BYOK)" trên thanh tiêu đề.');
  }
  const model = settings.geminiModel || 'gemini-2.5-flash';
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (inlineMedia) {
    for (const m of inlineMedia) {
      parts.push({
        inline_data: {
          mime_type: m.mimeType,
          data: m.base64Data,
        },
      });
    }
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: options?.temperature ?? 0.35,
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(mapHttpError(res.status, 'Gemini API', errText.slice(0, 220)));
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n') ?? '';
  if (!text) throw new Error('Gemini API trả về nội dung rỗng.');
  return text;
}

/** Robust JSON block extractor from LLM text output */
export function extractJsonFromLlm<T>(raw: string): T {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as T;
    }
    throw new Error('AI không trả về đúng định dạng JSON yêu cầu. Hãy thử lại hoặc đổi model.');
  }
}

export function fileToBase64(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const comma = dataUrl.indexOf(',');
      const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
      resolve({ dataUrl, base64, mimeType: file.type || 'image/png' });
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh/PDF.'));
    reader.readAsDataURL(file);
  });
}
