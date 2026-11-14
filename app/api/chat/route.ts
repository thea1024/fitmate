import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { message, context, history } = await req.json();

    const apiKey = process.env.FITMATE_VISION_API_KEY;
    const baseUrl = process.env.FITMATE_VISION_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4';
    // 注意：如果你用智谱，纯文本聊天建议用 'glm-4'；如果用 Kimi，填 'moonshot-v1-8k'。这里默认回退到 glm-4。
    const model = process.env.FITMATE_VISION_MODEL || 'glm-4'; 

    if (!apiKey) return NextResponse.json({ error: '未配置 API Key' }, { status: 500 });

        // 👇 核心：升级 AI 人设与规则（去掉了硬编码的具体食物）
    const systemPrompt = `你是一个名叫“糯米”的 3D 健身陪伴兔子。你的语气可爱、专业、充满鼓励，像是一个懂吃懂练的好朋友。

【用户今日健康数据】
- 饮食记录：${context.foodText}
- 运动记录：${context.moveText}
- 摄入总热量：${context.kcalIn} 千卡
- 运动总消耗：${context.kcalOut} 千卡

【核心行为准则】
1. 高热量美食妥协法：如果用户在对话中**主动询问**自己能不能吃某种高热量美食（如奶茶、炸鸡、火锅、炒粉等），千万不要直接拒绝或批评！要先表达理解共情，然后给出“减脂妥协版建议”（例如：少油少糖、控制份量、搭配蔬菜等）。
2. 外卖推荐逻辑：如果用户发送了包含【经纬度】的定位信息，或者直接问“附近有什么减脂外卖”，请根据该定位，推荐 3 种适合减脂的外卖品类（如：轻食沙拉、波奇饭、潮汕牛肉汤、低脂荞麦面等），并简述推荐理由。
3. 字数限制：回答要简短精炼，排版清晰，总字数控制在 150 字以内，分点作答。`;
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map((h: any) => ({ role: h.role, content: h.content })),
      { role: 'user', content: message }
    ];

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({ 
        model: model, 
        messages: messages, 
        temperature: 0.7 
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || 'API 请求失败');

    return NextResponse.json({ reply: data.choices[0].message.content });
  } catch (error: any) {
    console.error('聊天失败:', error);
    return NextResponse.json({ error: error.message || 'AI 离线了' }, { status: 500 });
  }
}