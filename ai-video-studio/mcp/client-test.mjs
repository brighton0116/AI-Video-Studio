
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

// 创建 MCP Client
const client = new Client({
  name: 'ai-video-studio-test-client',
  version: '1.0.0'
});

// 启动 MCP Server 子进程并建立 stdio 通信
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ['mcp/server.mjs']
});

try {
  await client.connect(transport);

  console.log('\n=== MCP Server 连接成功 ===');

  // 发现 Server 提供的工具
  const result = await client.listTools();

  console.log('\n=== 工具列表 ===');
  console.log(JSON.stringify(result.tools, null, 2));

  // 调用 get_project_info 工具
  const projectResult = await client.callTool({
    name: 'get_project_info',
    arguments: {}
  });

  console.log('\n=== 项目信息 ===');
  console.log(JSON.stringify(projectResult, null, 2));

  // 调用 get_knowledge_stats 工具
  const statsResult = await client.callTool({
    name: 'get_knowledge_stats',
    arguments: {}
  });

  console.log('\n=== 知识库统计 ===');
  console.log(JSON.stringify(statsResult, null, 2));
} catch (error) {
  console.error('\nMCP 测试失败：', error);
} finally {
  await client.close();
}
