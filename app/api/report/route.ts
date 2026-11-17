import {aiConfig, aiError, completeAi, readObject, wrongOrigin} from '@/lib/server/ai';

export async function POST(request: Request) {
  if (wrongOrigin(request)) return Response.json({error:'请求来源与小屋地址不一致。'}, {status:403});
  const config = aiConfig();
  if (!config.ok) return aiError(config);
  const data = await readObject(request);
  if (!data) return Response.json({error:'请求格式错误。'}, {status:400});
  const {foodText, moveText, kcalIn, kcalOut, xp} = data;
  const prompt = `根据用户的记录写一段约 80 字的中文健康总结。像宠物搭子一样鼓励用户，指出一个亮点并给出明天的一条小建议。
摄入：${kcalIn ?? 0} 千卡（${foodText ?? '暂无记录'}）
运动消耗：${kcalOut ?? 0} 千卡（${moveText ?? '暂无记录'}）
获得经验：${xp ?? 0} XP`;
  const reply = await completeAi(config.value, [{role:'user',content:prompt}], {
    signal:request.signal, maxTokens:300, temperature:.7,
  });
  return reply.ok ? Response.json({report:reply.value}) : aiError(reply);
}
