
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.resolve('data/knowledge');
const STORE_FILE = path.join(DATA_DIR, 'vectors.json');

// 读取向量数据
export async function loadVectors() {
  try {
    const content = await readFile(STORE_FILE, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

// 保存向量数据
export async function saveVectors(records) {
  if (!Array.isArray(records)) {
    throw new Error('保存的数据必须是数组');
  }

  await mkdir(DATA_DIR, { recursive: true });

  await writeFile(
    STORE_FILE,
    JSON.stringify(records, null, 2),
    'utf8'
  );
}

// 添加一条向量记录
export async function addVector(record) {
  if (
    !record ||
    typeof record.text !== 'string' ||
    !Array.isArray(record.embedding)
  ) {
    throw new Error('向量记录格式不正确');
  }

  const records = await loadVectors();

  records.push(record);

  await saveVectors(records);

  return records.length;
}
