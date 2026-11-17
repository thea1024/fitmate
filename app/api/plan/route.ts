import {aiConfig, aiError, aiStatus, completeAi, readObject, wrongOrigin, type AiMessage} from '@/lib/server/ai';
import {validPhotoDataUrl} from '@/lib/server/photo';

export const GET = aiStatus;

export async function POST(request: Request) {
  if (wrongOrigin(request)) return Response.json({error:'请求来源与小屋地址不一致。'}, {status:403});
  const config = aiConfig();
  if (!config.ok) return aiError(config);

  const body = await readObject(request);
  const need = typeof body?.need === 'string' ? body.need.trim() : '';
  const image = body?.image;
  if (image && !validPhotoDataUrl(image)) {
    return Response.json({error:'课表截图须为不超过 5 MB 的 JPG、PNG 或 WebP 图片。'}, {status:400});
  }
  if ((!need && !image) || need.length > 2000) {
    return Response.json({error:'请上传课表或填写 2,000 字以内的需求。'}, {status:400});
  }

  const prompt = `结合用户的需求和已知空闲时间，制定一份可调整的一周运动和饮食安排。使用纯文本、换行和数字序号。
${image ? '先简述课表能确认的空闲时段。看不清的时间请指出并请用户确认，避免占用已知上课时段。' : '没有课表时，请按用户给出的空闲时段安排。若时间未知，给出可调整的建议，不要虚构课表。'}`;
  const text = `我的需求是：${need || '请根据课表给出适合开始执行的运动与饮食安排。'}`;
  const messages: AiMessage[] = [
    { role: 'system', content: prompt },
    { role: 'user', content: typeof image === 'string' && image
      ? [{ type:'text', text }, { type:'image_url', image_url:{url:image} }]
      : text },
  ];
  const reply = await completeAi(config.value, messages, {signal:request.signal, maxTokens:2000, temperature:.7});
  return reply.ok ? Response.json({plan:reply.value}) : aiError(reply);
}
