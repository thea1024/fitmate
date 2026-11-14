import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { image } = await req.json(); // 接收前端传来的 base64 图片

    if (!image) {
      return NextResponse.json({ error: '未提供图片' }, { status: 400 });
    }

    const apiKey = process.env.FITMATE_VISION_API_KEY;
    const baseUrl = process.env.FITMATE_VISION_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4';
    const model = process.env.FITMATE_VISION_MODEL || 'glm-4v';

    if (!apiKey) {
      return NextResponse.json({ error: '未配置 API Key' }, { status: 500 });
    }

    // 专门针对“健身器械”设计的 Prompt
    const prompt = `你是一个专业的健身教练。请识别图片中的健身器械。
请严格以 JSON 格式返回，不要输出任何多余的文字：
{
  "name": "器械名称(如：坐姿推胸机)",
  "target": "主要锻炼的肌肉部位(如：胸大肌)",
  "usage": "简单的使用方法(不超过30个字)",
  "tips": "一条安全提示(不超过15个字)"
}
如果图片不是健身器械，请返回 {"error": "未识别到健身器械"}。`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: image } }
            ]
          }
        ],
        temperature: 0.1,
      })
    });

    const data = await response.json();
    let resultText = data.choices[0].message.content.trim();
    
    // 清洗可能存在的 Markdown 标记
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    const resultJson = JSON.parse(resultText);

    return NextResponse.json(resultJson);
  } catch (error) {
    console.error('器械识别失败:', error);
    return NextResponse.json({ error: '识别失败，请检查网络或 API' }, { status: 500 });
  }
}