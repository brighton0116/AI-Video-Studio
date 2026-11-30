
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

// 解析 TXT 和 Markdown 文档
export async function parseDocument(filePath) {
  const extension = extname(filePath).toLowerCase();

  // 检查文件格式
  if (!['.txt', '.md', '.markdown'].includes(extension)) {
    throw new Error('暂不支持该文件格式，仅支持 TXT 和 Markdown');
  }

  // 读取文件内容
  const content = await readFile(filePath, 'utf8');

  // 去除首尾空白
  const text = content.trim();

  // 检查文档是否为空
  if (!text) {
    throw new Error('文档内容为空');
  }

  return text;
}
