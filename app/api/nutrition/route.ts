import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { name, weight } = await req.json();

    if (!name || !weight) {
      return NextResponse.json({ error: '请提供食物名称和重量' }, { status: 400 });
    }

    const apiKey = process.env.FITMATE_VISION_API_KEY;
    const baseUrl = process.env.FITMATE_VISION_BASE_URL || 'https://api.openai.com/v1';
    const model = process.env.FITMATE_VISION_MODEL || 'gpt-3.5-turbo';

    if (!apiKey) {
      return NextResponse.json({ error: '未配置 API Key，请在 .env.local 中配置' }, { status: 500 });
    }

    const prompt = `你是一个专业的营养师。请估算 ${weight}克 的「${name}」大概有多少千卡（kcal）热量。
请严格只返回一个纯数字，不要包含任何汉字、单位或标点符号。例如，如果热量是 350 千卡，你只需返回 350。`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model, 
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1, 
      })
    });

    if (!response.ok) {
   const errText = await response.text();
   console.error('大模型接口报错:', errText); // 这句保留，打印在终端
   return NextResponse.json({ error: `大模型拒接: ${errText}` }, { status: 500 });
}

    const data = await response.json();
    let resultText = data.choices[0].message.content.trim();
    
    const kcalMatch = resultText.match(/\d+/);
    const kcal = kcalMatch ? Number(kcalMatch[0]) : 0;

    return NextResponse.json({ kcal });

  } catch (error) {
    console.error('AI 计算失败:', error);
    return NextResponse.json({ error: '计算失败，请检查网络或 API Key' }, { status: 500 });
  }
}