import {aiConfig, aiError, completeAi, readObject, wrongOrigin, type AiMessage} from '@/lib/server/ai';

function chatHistory(value: unknown): AiMessage[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-12).flatMap(message => {
    if ((message?.role === 'user' || message?.role === 'assistant') && typeof message.content === 'string') {
      return [{role:message.role, content:message.content.slice(0, 2000)} as AiMessage];
    }
    return [];
  });
}

function approximateLocation(value: unknown) {
  if (!value || typeof value !== 'object') return '';
  const {latitude, longitude} = value as Record<string, unknown>;
  if (typeof latitude !== 'number' || !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      typeof longitude !== 'number' || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return '';
  return `\n用户授权的大致位置：纬度 ${latitude.toFixed(2)}，经度 ${longitude.toFixed(2)}。`;
}

export async function POST(request: Request) {
  if (wrongOrigin(request)) return Response.json({error:'请求来源与小屋地址不一致。'}, {status:403});
  const config = aiConfig();
  if (!config.ok) return aiError(config);
  const body = await readObject(request);
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 2000) return Response.json({error:'请输入 2,000 字以内的消息。'}, {status:400});

  const context = body?.context as Record<string, unknown> | undefined;
  const prompt = `你是 FitMate 的宠物健身搭子。用温和、鼓励的中文回答，不评价用户吃得好坏。用简短的要点回答。
用户今天的饮食记录：${String(context?.foodText ?? '暂无记录').slice(0, 2000)}
运动记录：${String(context?.moveText ?? '暂无记录').slice(0, 2000)}
估计摄入：${context?.kcalIn ?? 0} 千卡。估计运动消耗：${context?.kcalOut ?? 0} 千卡。
用户问外卖时，推荐 3 种可在外卖平台搜索的餐品类别和点单搭配。你没有实时门店或配送数据，请勿声称查到了附近商家、价格或配送情况。`;
  const messages: AiMessage[] = [
    {role:'system',content:prompt},
    ...chatHistory(body?.history),
    {role:'user',content:message + approximateLocation(body?.location)},
  ];
  const reply = await completeAi(config.value, messages, {signal:request.signal, maxTokens:450, temperature:.7});
  return reply.ok ? Response.json({reply:reply.value}) : aiError(reply);
}
