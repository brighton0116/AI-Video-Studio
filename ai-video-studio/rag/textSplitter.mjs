
/**
 * 将长文本切分成多个 Chunk
 * @param {string} text 原始文本
 * @param {number} chunkSize 每个 Chunk 的最大字符数
 * @param {number} chunkOverlap 相邻 Chunk 的重叠字符数
 */
export function splitIntoChunks(
  text,
  chunkSize = 500,
  chunkOverlap = 50
) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('待切分文本不能为空');
  }

  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new Error('chunkSize 必须是正整数');
  }

  if (
    !Number.isInteger(chunkOverlap) ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize
  ) {
    throw new Error('chunkOverlap 必须大于等于0且小于 chunkSize');
  }

  const content = text.trim();
  const chunks = [];

  let start = 0;

  while (start < content.length) {
    const end = Math.min(start + chunkSize, content.length);

    const chunk = content.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end === content.length) {
      break;
    }

    start = end - chunkOverlap;
  }

  return chunks;
}
