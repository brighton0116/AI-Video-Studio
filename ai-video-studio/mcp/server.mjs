
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';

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

  return server;
}

// 使用 stdio 启动 MCP Server
void serveStdio(createServer);

console.error('AI Video Studio MCP Server running');
