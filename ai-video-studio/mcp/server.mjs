
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import fs from 'node:fs';
import path from 'node:path';
import { searchKnowledge } from '../rag/retriever.mjs';
import 'dotenv/config';

// 创建 MCP Server
function createServer() {
  const server = new McpServer({
    name: 'ai-video-studio',
    version: '1.0.0'
  });

  // 注册项目查询工具
  server.registerTool(
    'get_project_info',
    {
      description: '获取 AI Video Studio 项目的基本信息',
      inputSchema: z.object({})
    },
    async () => {
      const projectInfo = {
        name: 'AI Video Studio',
        type: 'AI 视频创作平台',
        features: [
          'AI 视频脚本生成',
          'AI 视频分镜生成',
          '多轮 AI 对话',
          'Function Calling',
          'RAG 知识库检索',
          'Agent Loop'
        ],
        status: '开发中'
      };

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(projectInfo, null, 2)
          }
        ]
      };
    }
  );
  // 注册知识库统计工具
  server.registerTool(
    'get_knowledge_stats',
    {
      description: '获取 RAG 知识库的向量记录数量',
      inputSchema: z.object({})
    },
    async () => {
      const vectorFilePath = path.resolve(
        process.cwd(),
        'data/knowledge/vectors.json'
      );

      if (!fs.existsSync(vectorFilePath)) {
        throw new Error('知识库向量文件不存在');
      }

      const vectors = JSON.parse(
        fs.readFileSync(vectorFilePath, 'utf-8')
      );

      if (!Array.isArray(vectors)) {
        throw new Error('知识库向量文件格式错误');
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              total: vectors.length,
              status: '正常'
            })
          }
        ]
      };
    }
  );
  // 注册知识库检索工具
  server.registerTool(
    'search_knowledge',
    {
      description: '根据用户问题检索 RAG 知识库中的相关内容',
      inputSchema: z.object({
        query: z.string().min(1).describe('需要检索的知识问题')
      })
    },
    async ({ query }) => {
      const results = await searchKnowledge(query, 3, 0.5);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              query,
              total: results.length,
              results
            }, null, 2)
          }
        ]
      };
    }
  );
  return server;
}

// 使用 stdio 启动 MCP Server
void serveStdio(createServer);

console.error('AI Video Studio MCP Server running');
