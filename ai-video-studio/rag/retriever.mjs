
import { createEmbedding } from './embedding.mjs';
import { loadVectors } from './vectorStore.mjs';

// 计算余弦相似度
export function cosineSimilarity(vectorA, vectorB) {
  if (
    !Array.isArray(vectorA) ||
    !Array.isArray(vectorB) ||
    vectorA.length === 0 ||
    vectorA.length !== vectorB.length
  ) {
    throw new Error('向量格式不正确或维度不一致');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    normA += vectorA[i] ** 2;
    normB += vectorB[i] ** 2;
  }

  if (normA === 0 || normB === 0) {
    throw new Error('零向量无法计算余弦相似度');
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// 根据用户问题检索相关知识
export async function searchKnowledge(
  query,
  topK = 3,
  minScore = 0.5
) {
  if (typeof minScore !== 'number' || minScore < -1 || minScore > 1) {
    throw new Error('minScore 必须是 -1 到 1 之间的数字');
  }
  if (typeof query !== 'string' || !query.trim()) {
    throw new Error('检索问题不能为空');
  }

  if (!Number.isInteger(topK) || topK <= 0) {
    throw new Error('topK 必须是正整数');
  }

  // 1. 将用户问题转换成向量
  const queryEmbedding = await createEmbedding(query);

  // 2. 读取已有向量数据
  const records = await loadVectors();

  if (records.length === 0) {
    return [];
  }

  // 3. 计算每条记录的相似度
  const results = records.map(record => ({
    id: record.id,
    text: record.text,
    score: cosineSimilarity(
      queryEmbedding,
      record.embedding
    )
  }));

  // 4. 按相似度从高到低排序
  results.sort((a, b) => b.score - a.score);

  // 5. 返回过滤后的相似度内容
  return results
  .filter(item => item.score >= minScore)
  .slice(0, topK);
}
