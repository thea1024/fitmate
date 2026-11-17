import {aiConfig, aiError, completeAi, readObject, wrongOrigin} from '@/lib/server/ai';

export async function POST(request: Request) {
  if (wrongOrigin(request)) return Response.json({error:'请求来源与小屋地址不一致。'}, {status:403});
  const config = aiConfig();
  if (!config.ok) return aiError(config);
  const body = await readObject(request);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const weight = typeof body?.weight === 'string' || typeof body?.weight === 'number' ? Number(body.weight) : NaN;
  if (!name || name.length > 80 || !Number.isFinite(weight) || weight <= 0) {
    return Response.json({error:'请提供有效的食物名称和重量。'}, {status:400});
  }

  const prompt = `估算 ${weight} 克的「${name}」大约有多少千卡。只输出四舍五入后的非负整数，不加单位或说明。`;
  const reply = await completeAi(config.value, [{role:'user',content:prompt}], {
    signal:request.signal, maxTokens:40, temperature:.1,
  });
  if (!reply.ok) return aiError(reply);
  const kcal = /^\d+$/.test(reply.value) ? Number(reply.value) : NaN;
  if (!Number.isSafeInteger(kcal) || kcal > 20000) {
    return Response.json({error:'未得到可用的热量估算，可以手动填写。'}, {status:422});
  }
  return Response.json({kcal});
}
