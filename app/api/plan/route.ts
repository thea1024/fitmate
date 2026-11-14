import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { image, need } = await req.json();

    const apiKey = process.env.FITMATE_VISION_API_KEY;
    const baseUrl = process.env.FITMATE_VISION_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4';
    const model = process.env.FITMATE_VISION_MODEL || 'glm-4v';

    if (!apiKey) return NextResponse.json({ error: '未配置 API Key' }, { status: 500 });

    const systemPrompt = `你是一个极其专业的日程规划师和健身教练。
用户会提供一张课表图片，以及他个人的需求。
请你仔细查看图片中的课表，找出每周哪些天的哪些时段是空闲的。然后结合用户的需求，为他制定一份切实可行的一周计划。

要求：
1. 先简述你从课表中分析出的空闲时段（例如：周一早上没课，周三下午空闲）。
2. 给出周一到周日的详细计划安排（要排开上课时间），包括运动安排（如跑步30分钟、健身房练胸）和饮食建议。
3. 排版要清晰，使用换行，不要输出 Markdown 格式的加粗或列表符号，就用纯文本数字序号排列。
4. 语气要像一位鼓励人的专业教练。`;

    const userContent: any[] = [{ type: 'text', text: `我的需求是：${need || '我想在空闲时间减脂和增强体质。'}` }];
    if (image) {
      userContent.push({ type: 'image_url', image_url: { url: image } });
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent }
        ],
        temperature: 0.7,
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || 'API 请求失败');

    return NextResponse.json({ plan: data.choices[0].message.content });
  } catch (error: any) {
    console.error('生成计划失败:', error);
    return NextResponse.json({ error: '生成计划失败，请检查网络或稍后再试' }, { status: 500 });
  }
}