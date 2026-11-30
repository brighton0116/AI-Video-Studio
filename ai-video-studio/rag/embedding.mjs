
const API_URL = 'https://api.siliconflow.cn/v1/embeddings';

export async function createEmbedding(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Embedding 输入文本不能为空');
  }

  const apiKey = process.env.SILICONFLOW_API_KEY;
  const model = process.env.EMBEDDING_MODEL || 'BAAI/bge-m3';

  if (!apiKey) {
    throw new Error('缺少 SILICONFLOW_API_KEY 环境变量');
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      input: text.trim(),
      encoding_format: 'float'
    })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      `Embedding API 请求失败（${response.status}）：${JSON.stringify(result)}`
    );
  }

  const embedding = result.data?.[0]?.embedding;

  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error('Embedding API 返回的向量格式不正确');
  }

  return embedding;
}
