import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { foodText, moveText, kcalIn, kcalOut, xp } = await req.json();

    const apiKey = process.env.FITMATE_VISION_API_KEY;
    const baseUrl = process.env.FITMATE_VISION_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4';
    const model = process.env.FITMATE_VISION_MODEL || 'glm-4v';

    if (!apiKey) return NextResponse.json({ error: '未配置 API Key' }, { status: 500 });

    const prompt = `你是一个专业的健身教练和营养师。请根据用户的今日数据，写一段简短的今日健康总结。
数据如下：
- 摄入：${kcalIn} 千卡 (${foodText})
- 运动消耗：${kcalOut} 千卡 (${moveText})
- 获得经验值：${xp} XP

要求：
1. 语气要像一只可爱的兔子“糯米”，亲切、鼓励。
2. 第一句给出总评（比如：完美的一天、有待改进等）。
3. 第二句指出饮食或运动中的一个亮点。
4. 第三句给出一条明天的小建议。
5. 字数控制在 80 字左右，直接返回一段纯文本，不要带 JSON 格式。`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      })
    });

    const data = await response.json();
    return NextResponse.json({ report: data.choices[0].message.content });
  } catch (error: any) {
    return NextResponse.json({ error: '生成报告失败' }, { status: 500 });
  }
}