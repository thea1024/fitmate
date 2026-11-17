type AiService = { url: URL; model: string; key: string };
type Success<T> = { ok: true; value: T };
type Failure = { ok: false; status: number; error: string };
type Result<T> = Success<T> | Failure;

type Part = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };
export type AiMessage = { role: 'system' | 'user' | 'assistant'; content: string | Part[] };

const failure = (status: number, error: string): Failure => ({ ok: false, status, error });
export const aiError = ({ error, status }: Failure) => Response.json({ error }, { status });

export function aiConfig(): Result<AiService> {
  const base = process.env.FITMATE_VISION_BASE_URL?.trim();
  const model = process.env.FITMATE_VISION_MODEL?.trim();
  const key = process.env.FITMATE_VISION_API_KEY?.trim() ?? '';
  if (!base || !model) return failure(503, '本机未配置 AI 服务。请在 .env.local 中填写接口地址、模型名及所需的 API Key。');
  let url: URL;
  try { url = new URL(base); }
  catch { return failure(503, 'AI 接口地址格式错误，请检查 .env.local。'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!(url.protocol === 'https:' || (local && url.protocol === 'http:')) ||
      url.username || url.password || url.search || url.hash) {
    return failure(503, '请在 .env.local 中填写有效的 HTTPS 接口地址。本机模型可使用环回 HTTP 地址。');
  }
  if (!local && !key) return failure(503, '本机缺少 API Key。请填写 .env.local 中的 FITMATE_VISION_API_KEY，再重启 FitMate。');
  const basePath = url.pathname.replace(/\/+$/, '');
  url.pathname = basePath.endsWith('/chat/completions') ? basePath : basePath + '/chat/completions';
  return { ok: true, value: { url, model, key } };
}

export function aiStatus() {
  const config = aiConfig();
  return Response.json(config.ok ? { enabled: true } : { enabled: false, error: config.error },
    { headers: { 'Cache-Control': 'no-store' } });
}

export function wrongOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const target = new URL(request.url);
  if (origin === target.origin) return false;
  // Next can normalize the request URL to localhost while the browser uses 127.0.0.1.
  const host = request.headers.get('host')?.toLowerCase();
  return !host || origin !== `${target.protocol}//${host}`;
}

export async function readObject(request: Request): Promise<Record<string, unknown> | undefined> {
  try {
    const data: unknown = await request.json();
    if (data && typeof data === 'object' && !Array.isArray(data)) return data as Record<string, unknown>;
  } catch {}
}

export async function completeAi(service: AiService, messages: AiMessage[], options: {
  signal: AbortSignal;
  maxTokens: number;
  temperature?: number;
}): Promise<Result<string>> {
  try {
    const response = await fetch(service.url, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        ...(service.key ? { Authorization: 'Bearer ' + service.key } : {}),
      },
      signal: AbortSignal.any([options.signal, AbortSignal.timeout(50_000)]),
      body: JSON.stringify({
        model: service.model,
        messages,
        max_tokens: options.maxTokens,
        ...(options.temperature === undefined ? {} : { temperature: options.temperature }),
      }),
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      switch (response.status) {
        case 401:
        case 403: return failure(502, 'AI 服务鉴权失败，请检查 API Key 及该密钥的模型权限。');
        case 402: return failure(502, 'AI 服务返回额度不足，请在平台控制台检查所用模型和额度。');
        case 429: return failure(429, 'AI 服务达到频率或额度上限，请稍后再试。');
        case 400:
        case 404: return failure(502, 'AI 服务拒绝了请求，请核对模型名、接口地址和图像输入支持。');
        default: return failure(502, 'AI 服务暂时不可用，请稍后再试。');
      }
    }
    const data: { choices?: { message?: { content?: unknown } }[] } | null = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) return failure(502, 'AI 服务未返回可用内容，请稍后重试。');
    return { ok: true, value: content.trim() };
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return failure(504, 'AI 服务响应超时，请稍后再试。');
    return failure(502, '无法连接 AI 服务，请检查本机网络和接口地址。');
  }
}
