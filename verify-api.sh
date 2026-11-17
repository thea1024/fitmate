#!/bin/bash
# FitMate AI 接口自检脚本：验证 API Key、模型是否可用、视觉识别是否打通。
# 用法：在项目根目录运行  bash verify-api.sh

set -u
ENV_FILE=".env.local"
if [ ! -f "$ENV_FILE" ]; then
  echo "❌ 找不到 $ENV_FILE，请先 cp .env.example .env.local 并填入 API Key"
  exit 1
fi

BASE=$(grep FITMATE_VISION_BASE_URL "$ENV_FILE" | cut -d= -f2- | tr -d ' ')
MODEL=$(grep FITMATE_VISION_MODEL "$ENV_FILE" | cut -d= -f2- | tr -d ' ')
KEY=$(grep FITMATE_VISION_API_KEY "$ENV_FILE" | cut -d= -f2- | tr -d ' ')

if [ -z "$BASE" ] || [ -z "$MODEL" ] || [ -z "$KEY" ]; then
  echo "❌ 配置不完整，请检查 $ENV_FILE 里的 BASE_URL / MODEL / API_KEY"
  exit 1
fi

echo "接口地址: $BASE"
echo "模型: $MODEL"
echo "密钥: ${KEY:0:8}...${KEY: -4}"
echo ""

echo "=== 1. 密钥有效性 ==="
curl -s --max-time 20 -H "Authorization: Bearer $KEY" "$BASE/models" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print('✅ 密钥有效，可用模型', len(d.get('data',[])), '个') if d.get('data') else print('❌ 密钥无效:', d)" 2>/dev/null \
  || echo "❌ 无法解析响应，请检查网络或接口地址"

echo ""
echo "=== 2. 纯文本对话 ==="
curl -s --max-time 30 -w "\n[HTTP %{http_code}]\n" -X POST "$BASE/chat/completions" \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d "{\"model\":\"$MODEL\",\"messages\":[{\"role\":\"user\",\"content\":\"只回复OK\"}],\"max_tokens\":10}" \
  | head -c 400

echo ""
echo "=== 3. 图片识别（视觉能力）==="
IMG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=="
curl -s --max-time 40 -w "\n[HTTP %{http_code}]\n" -X POST "$BASE/chat/completions" \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d "{\"model\":\"$MODEL\",\"messages\":[{\"role\":\"user\",\"content\":[{\"type\":\"text\",\"text\":\"说OK\"},{\"type\":\"image_url\",\"image_url\":{\"url\":\"$IMG\"}}]}],\"max_tokens\":10}" \
  | head -c 400

echo ""
echo ""
echo "判断方法：第 2、3 步只要返回 HTTP 200 且含 \"content\" 就是通的。"
echo "若第 3 步报 balance insufficient → 去 https://cloud.siliconflow.cn/ 充值即可。"
